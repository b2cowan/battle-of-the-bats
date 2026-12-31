import { cache } from 'react';
import { sharedRead } from './batch-shared-reads';
import { seasonDuesBand, type DuesCreditKind } from './coach-dues-actual';
import { goalDatePatchAfterReviewEdit } from './development-goal-review-dates';
import { LIVE_SEASON_STATUSES, liveSeasonOf, publicTryoutSeasonOf } from './season-live';
import { countsOnRoster, rosterCountOf, seasonRecordOf } from './team-season-figures';
import { playedAsName, stampedTeamName } from './season-team-name';
import { supabase } from './supabase';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { foldAttendanceReliability, type AttendanceReliabilityEntry, type AttendanceStatRow } from './attendance-stat-fold';
import { copySetupRows, takeBackSetupRows, PopulateFailed, type SetupAreas, type SetupCopied, type SetupLedger } from './tournament-setup-copy';
import type { MeasurableTypeCreateFields } from './development-input';
import { accountedCellKeys, scopeCompleteness } from './development-session-view';
import { getEffectiveTournamentLimit, getEffectiveTeamLimit, PLAN_CONFIG } from './plan-config';
import { createClient as createBrowserSupabaseClient } from './supabase-browser';
import { getActiveTeamEntitledRepTeamIds } from './team-workspace-entitlements';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { applyEntitlementGrants, effectiveStatuses } from './entitlement-grants';
import { isReservedOrgSlug } from './reserved-slugs';
import { moneyInEntryDescription } from './coach-money-in';
import { resolveAwardTypeMergeCollisions, awardOccasionLabel, describeDatedAwardOccasion } from './rep-award-occasion';
import { dropLegacyLineupProfileKeys } from './lineup-profile';
import { formatPlayerFirstLast } from './player-name';
import { analyzeLineup, deriveLineupBadge, inningsNeedingDecision, type LineupBadge } from './lineup-analysis';
import {
  DERIVED_INCOME_LINE_KINDS, LINE_KIND_ACTUAL_SOURCE, normalizeBudgetLineKind,
} from './coach-budget-totals';
import type { DerivedClaim } from './coach-money-derived';
import { isRealisedRecord } from './coach-fundraising';
import { planInstallmentWrites, paymentRestatements, legacyEntryDescriptionsForPayment, type PlanPiece } from './payable-plan';
import { whyPlanStrandsPaidMoney } from './payable-scope-edit';
import { CLUB_OWNED_BOOK_KINDS } from './club-money-figures';
import { toCents, toDollars } from './coach-register';
import { maskOf, maskProp, sectionsOf, type FieldSections } from './field-parts';
import { registrationOwes } from './league-price';
import { checklistLeft, seasonChecklist } from './house-league-season';
import { cleanSiteList } from './public-site-patch';
import { keptNameFor, recordPersonName, shownEmail } from './kept-names';
import { Tournament, TournamentStatus, Venue, VenueFacility, OrgVenue, OrgVenueFacility, FacilityType, Division, Pool, PoolSlot, Team, Game, Announcement, PlayoffConfig, RuleSection, Resource, Organization, OrganizationMember, OrgPlan, OrgRole, TournamentArchive, OrgPublicSiteContent, ClubNotice, AccountingLedger, AccountingEntry, LedgerSummary, AccountingEntryStatus, AccountingEntryType, LeagueSeason, LeagueDivision, LeagueTeam, LeagueRegistration, LeagueGame, LeagueSeasonSummary, LeagueRegistrationStatus, LeagueSeasonStatus, LeaguePractice, LeaguePracticeStatus, RepTeam, RepProgramYear, RepProgramYearStatus, RepTeamCoach, RepTryoutRegistration, RepTryoutRegistrationStatus, RepTryout, RepTryoutSession, RepTryoutRubric, RepTryoutRubricCategory, RepTryoutEvaluatorSession, RepTryoutScore, RepRosterPlayer, RepRosterStatus, RepTeamEvent, PracticePlanSendAudience, RepEventType, RepTeamEventAttendance, RepAttendanceStatus, RepLineupMode, RepTeamLineup, RepTeamLineupEntry, RepTeamCallUpAppearance, RepCallUpPoolEntry, RepTeamLineupTemplate, RepTeamLineupTemplateEntry, RepTeamTag, RepTagKind, RepTeamAwardType, RepPlayerAward, RepTeamMeasurableType, RepTeamDrill, RepTeamPlanTemplate, RepTeamCircuit, RepTeamPlace, RepPlayerMeasurable, RepPlayerDevelopmentGoal, RepDevelopmentGoalStatus, RepDevelopmentGoalOrigin, RepDevelopmentGoalReview, RepDevelopmentGoalReviewShown, RepPlayerObservation, RepPlayerNote, RepEvaluationNotAssessed, RepPlayerTryoutBaseline, RepTryoutBaselineSnapshot, RepTeamEvaluationSession, RepPlayerContinuityLink, RepContinuityStatus, RepDocumentTemplate, RepDocumentType, RepPlayerDocument, RepAllocationSplit, RepAllocationInstallment, RepPlayerDuesSchedule, RepPlayerDuesInstallment, RepTeamExpense, RepTeamMoneyIn, MoneyInKind, MoneyInSource, OrgPayee, TournamentRegistrationField, TournamentRegistrationFieldAnswer, TournamentRegistrationFieldType } from './types';
import { parsePracticePlan, planHasContent, type PracticePlan, type PracticePlanBlock } from './rep-practice-plan';
import { planToTemplateShape } from './rep-plan-templates';
import { blockToCircuitShape } from './rep-circuits';
import { computeTournamentStandings, type DivisionStandingRow } from './tie-breakers';
import { parseStandingsSlot, resolvePlayoffWinner, samePoolName } from './playoff-bracket';
import { feedWrites, hasPoolResult, isPlayedStatus, isSettledPoolGame, undoWrites, type PlayedNextAnswer } from './playoff-feeds';
import { DEFAULT_SPORT } from './sports';
import { SELF_TOKEN_HASH_PREFIX } from './tryout-evaluator-token';
import { resolveCoachCapabilities, type CoachCapabilities, type AssistantCapabilityGrants } from './coach-capabilities';
import { normalizeGuardianEmail, normalizeGuardianEmailRequired } from './guardian-email';
import { tournamentToday, addCalendarDays, wallClockStringToUtc, orgDayKey, zonedWallClockToUtc, formatStoredDate, orgTimeZone } from './timezone';
import { WRAPPED_RECORD_EVENT_TYPES } from './season-wrapped';
import { readStoredEventKind, scrimmageFlagFor } from './coach-schedule-vocab';
import { storedCutoffs } from './born-years';
import { sanitizeCoachNamesPolicy } from './coach-names-policy';
import { sanitizeTournamentLookPolicy } from './tournament-look';
import { rankStandings, type LeagueStandings } from './league-standings';
import { commitmentStanding, effectivePayerId, type PayableInstallment, type PayablePayment, type CommitmentStanding } from './payable-standing';
// Re-export so existing import sites (e.g. '@/lib/db') keep working.
export { computeTournamentStandings } from './tie-breakers';
export type { DivisionStandingRow } from './tie-breakers';

// Use the SSR browser client (cookie-based session) for writes that need auth;
// falls back to anon client on the server where there is no window.
function authClient() {
  return typeof window !== 'undefined' ? createBrowserSupabaseClient() : supabase;
}

type ReadOptions = {
  admin?: boolean;
};

function readClient(options: ReadOptions = {}) {
  return options.admin || typeof window === 'undefined' ? supabaseAdmin : supabase;
}

// --- Tournaments ---
export async function getTournaments(): Promise<Tournament[]> {
  const { data, error } = await readClient().from('tournaments').select('*').order('year', { ascending: false });
  if (error || !data) {
    if (error) console.error('getTournaments error', error);
    return [];
  }
  return data.map(mapTournament);
}

export async function getTournament(id: string): Promise<Tournament | null> {
  const { data, error } = await readClient().from('tournaments').select('*').eq('id', id).single();
  if (error || !data) {
    if (error) console.error('getTournament error', error);
    return null;
  }
  return mapTournament(data);
}

export async function saveTournament(t: Omit<Tournament, 'id'>): Promise<Tournament | null> {
  if (t.isActive && t.organizationId) {
    await authClient().from('tournaments')
      .update({ is_active: false, status: 'completed' })
      .eq('org_id', t.organizationId);
  }

  const { data, error } = await authClient()
    .from('tournaments')
    .insert({
      year: t.year,
      name: t.name,
      slug: t.slug,
      sport: t.sport ?? DEFAULT_SPORT,
      status: t.status ?? (t.isActive ? 'active' : 'draft'),
      is_active: t.isActive,
      start_date: t.startDate,
      end_date: t.endDate,
    })
    .select()
    .single();

  if (error) {
    console.error('saveTournament error', error);
    return null;
  }

  return mapTournament(data);
}

export async function initializeDivisions(targetTid: string, selectedDivisions: { name: string, capacity: number, poolCount: number, poolNames?: string, requiresPoolSelection: boolean }[]): Promise<void> {
  if (selectedDivisions.length === 0) return;

  const defaults: Record<string, { min: number, max: number, order: number }> = {
    'U11': { min: 9, max: 11, order: 1 },
    'U13': { min: 11, max: 13, order: 2 },
    'U15': { min: 13, max: 15, order: 3 },
    'U17': { min: 15, max: 17, order: 4 },
    'U19': { min: 17, max: 19, order: 5 },
  };

  const rows = selectedDivisions.map(div => {
    const config = defaults[div.name] || { min: 0, max: 99, order: 10 };
    return {
      tournament_id: targetTid,
      name: div.name,
      min_age: config.min,
      max_age: config.max,
      display_order: config.order,
      is_closed: false,
      capacity: div.capacity,
      pool_count: div.poolCount,
      pool_names: div.poolNames,
      requires_pool_selection: div.requiresPoolSelection
    };
  });

  const { data: groups, error } = await authClient().from('divisions').insert(rows).select();
  if (error) {
    console.error('initializeDivisions error:', error);
    throw error;
  }

  // 3. Create real pool records for each group (Batch)
  if (groups && groups.length > 0) {
    const poolRows: any[] = [];
    for (const g of groups) {
      const pCount = g.pool_count || 1;
      const names = (g.pool_names || '').split(',').map((n: string) => n.trim()).filter(Boolean);
      for (let i = 0; i < pCount; i++) {
        const name = names[i] || String.fromCharCode(65 + i);
        poolRows.push({
          division_id: g.id,
          name: name.startsWith('Pool ') ? name.replace('Pool ', '') : name, // Normalize: store 'A' instead of 'Pool A'
          display_order: i
        });
      }
    }

    if (poolRows.length > 0) {
      const { error: poolError } = await authClient().from('pools').insert(poolRows);
      if (poolError) {
        console.error('Pool initialization error:', poolError);
        throw poolError;
      }
    }
  }
}

export type CloneTournamentOptions = {
  name: string;
  slug: string;
  year: number;
  startDate?: string | null;
  endDate?: string | null;
  includeDivisions?: boolean;
  includePools?: boolean;
  includeSlots?: boolean;
  includeVenues?: boolean;
  includeBranding?: boolean;
  includePublicPages?: boolean;
  includeWelcome?: boolean;
  includeRulesResources?: boolean;
  includeRegistrationFields?: boolean;
  includeFeeSchedule?: boolean;
  /**
   * A theme preset chosen in the setup wizard. Applied AFTER the branding copy and wins
   * over it — an explicit pick is the organizer's latest word. It also clears any custom
   * hex carried over from the source, which would otherwise out-rank the preset when the
   * public page resolves its colours.
   */
  themePreset?: string | null;
};

export type CloneTournamentResult = {
  tournament: Tournament;
  copied: SetupCopied;
};

/**
 * Coerce a tournament `settings` JSONB value into a plain object before copying it.
 * The column defaults to '{}' and the write path enforces object shape, but a malformed
 * value (array/scalar from a direct DB write or legacy row) must not propagate through a
 * clone/populate — fall back to an empty object. Mirrors the defensive read pattern used
 * elsewhere (e.g. tournament-dashboard route).
 */
function toSettingsObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {};
}

export async function cloneTournament(
  sourceTournamentId: string,
  orgId: string,
  options: CloneTournamentOptions,
): Promise<CloneTournamentResult> {
  let targetTournamentId: string | null = null;

  try {
    const { data: source, error: sourceError } = await supabaseAdmin
      .from('tournaments')
      .select('*')
      .eq('id', sourceTournamentId)
      .eq('org_id', orgId)
      .maybeSingle();

    if (sourceError) throw sourceError;
    if (!source) throw new Error('Source tournament not found.');

    // Carry the event's configuration DNA (tie-breakers, game timing, roster rules,
    // coach-email toggles, format) so a clone reproduces last year's setup. Respect the
    // granular include flags: when the organizer opts out of fees or rules/resources,
    // don't silently carry those domains' settings keys either. settings holds only
    // enums/booleans/strings (no entity ids), so the copy is reference-safe.
    const clonedSettings = toSettingsObject(source.settings);
    if (!options.includeFeeSchedule) {
      delete clonedSettings.fee_scope;
      delete clonedSettings.show_fees_on_register;
      delete clonedSettings.payment_instructions;
      delete clonedSettings.payment_instructions_on_form;
    }
    // The retired Rules & resources Layout menus' keys (Public tournament pages Stage 8 Part 4a) have no reader: a copy
    // never carries them, whatever the rules flag says (Part 4b). The source keeps its stored values.
    delete clonedSettings.rulesLayout;
    delete clonedSettings.resourcesLayout;

    const tournamentInsert: Record<string, unknown> = {
      org_id: orgId,
      year: options.year,
      name: options.name,
      slug: options.slug,
      // Carry the source event's sport (multi-sport, Phase 1). Defaults to softball for
      // pre-migration sources; the column default covers brand-new tournaments.
      sport: source.sport ?? DEFAULT_SPORT,
      status: 'draft',
      is_active: false,
      start_date: options.startDate ?? null,
      end_date: options.endDate ?? null,
      contact_email: source.contact_email ?? null,
      // Inherit the source event's public contact so the cloned draft is never contactless.
      default_contact_member_id: source.default_contact_member_id ?? null,
      // Inherit per-audience contact visibility (mig 120) so a clone can't silently re-expose
      // a contact the organizer had hidden on the source event.
      contact_show_to_coaches: source.contact_show_to_coaches ?? true,
      contact_show_on_public: source.contact_show_on_public ?? true,
      require_score_finalization: source.require_score_finalization ?? null,
      settings: clonedSettings,
    };

    if (options.includeFeeSchedule) {
      tournamentInsert.fee_schedule_mode = source.fee_schedule_mode ?? 'tournament';
      tournamentInsert.deposit_amount = source.deposit_amount ?? null;
      tournamentInsert.deposit_due_date = source.deposit_due_date ?? null;
      tournamentInsert.total_fee_amount = source.total_fee_amount ?? null;
      tournamentInsert.total_fee_due_date = source.total_fee_due_date ?? null;
    }

    if (options.includeBranding) {
      // What the public pages read: the logo, the colours and the type look (theme_font, mig 426). The dead columns —
      // the hero banner, Dark/Light, card style and the App icon's three — are not carried (Public tournament pages
      // Stage 8 Parts 1 and 4b; the columns stay until a later /db pass, ask C).
      tournamentInsert.logo_url = source.logo_url ?? null;
      // The logo's stored shape travels with it (mig 460): the admin sidebar's tile reads it on the first paint.
      tournamentInsert.logo_aspect = source.logo_aspect ?? null;
      tournamentInsert.theme_preset = source.theme_preset ?? null;
      tournamentInsert.theme_primary = source.theme_primary ?? null;
      tournamentInsert.theme_accent = source.theme_accent ?? null;
      tournamentInsert.theme_font = source.theme_font ?? null;
    }

    if (options.themePreset) {
      tournamentInsert.theme_preset = options.themePreset;
      tournamentInsert.theme_primary = null;
      tournamentInsert.theme_accent = null;
    }

    if (options.includePublicPages) {
      tournamentInsert.public_hidden_pages = Array.isArray(source.public_hidden_pages)
        ? source.public_hidden_pages
        : [];
      // Carry the coach-name visibility choice with the rest of the public-site config (mig 150).
      tournamentInsert.coach_names_show_on_public = source.coach_names_show_on_public === true;
    }

    const { data: target, error: targetError } = await supabaseAdmin
      .from('tournaments')
      .insert(tournamentInsert)
      .select()
      .single();

    if (targetError) throw targetError;
    targetTournamentId = target.id;

    // Every row of the chosen setup, through the one copier the draft's "Start from a past tournament" uses too
    // (lib/tournament-setup-copy, Stage 5). A failure below deletes the new draft, and everything in it cascades.
    const copied = await copySetupRows({
      sourceId: sourceTournamentId,
      targetId: targetTournamentId!,
      orgId,
      include: {
        divisions: Boolean(options.includeDivisions),
        pools: Boolean(options.includeDivisions && options.includePools),
        slots: Boolean(options.includeDivisions && options.includePools && options.includeSlots),
        venues: Boolean(options.includeVenues),
        rulesResources: Boolean(options.includeRulesResources),
        welcome: Boolean(options.includeWelcome),
        registrationFields: Boolean(options.includeRegistrationFields),
        divisionFees: Boolean(options.includeFeeSchedule),
      },
      ledger: [],
    });

    return {
      tournament: mapTournament(target),
      copied,
    };
  } catch (error) {
    if (targetTournamentId) {
      await supabaseAdmin.from('tournaments').delete().eq('id', targetTournamentId).eq('org_id', orgId);
    }
    throw error;
  }
}

// --- Populate Tournament From Source ---
export type PopulateTournamentResult = {
  copied: SetupCopied;
};

/**
 * Fills an existing DRAFT from a past event of the same org — the draft board's "Start from a past tournament", Stage 4's
 * reuse step in its "into this draft" mode (Tournament admin redesign Stage 5, F33 and F80). The draft keeps its name,
 * link and dates. In each area ticked (`areas`):
 *
 *   - NOTHING IS REPLACED UNASKED: what the draft already holds stays, and the source's is added beside it (rows: a
 *     same-named one is not added twice — lib/tournament-setup-copy; the event's own fields: only those the draft
 *     hasn't set are filled — its fees, its branding, its contact, its settings);
 *   - ONE STEP THAT FINISHES OR LEAVES THE DRAFT AS IT WAS: on any failure every row it wrote is taken back and the
 *     draft's own fields are put back as they were (`PopulateFailed.tookBack` says whether that worked).
 *
 * Before Stage 5 this deleted the draft's venues, rules, resources, questions and welcome first, copied everything with
 * no choice of areas, and a failure halfway left half a draft.
 */
export async function populateTournamentFrom(
  destinationTournamentId: string,
  sourceTournamentId: string,
  orgId: string,
  areas: SetupAreas = { structure: true, venues: true, registration: true, publicPresence: true, content: true },
): Promise<PopulateTournamentResult> {
  if (destinationTournamentId === sourceTournamentId) {
    throw new Error('Source and destination must be different tournaments.');
  }

  const [{ data: destination, error: destError }, { data: source, error: sourceError }] = await Promise.all([
    supabaseAdmin.from('tournaments').select('*').eq('id', destinationTournamentId).eq('org_id', orgId).maybeSingle(),
    supabaseAdmin.from('tournaments').select('*').eq('id', sourceTournamentId).eq('org_id', orgId).maybeSingle(),
  ]);
  // Nothing is written before the patch below, so a refusal here leaves the draft as it was (`tookBack`).
  if (destError) throw new PopulateFailed(true, destError);
  if (sourceError) throw new PopulateFailed(true, sourceError);
  if (!destination) throw new PopulateFailed(true, new Error('Destination tournament not found.'));
  if (!source) throw new PopulateFailed(true, new Error('Source tournament not found.'));
  if (destination.status !== 'draft') throw new PopulateFailed(true, new Error('Can only populate a draft tournament.'));

  // A division's own fee is part of the draft's fee approach too (/review 2026-10-10: a draft in division-fee mode with
  // no tournament-level fee read as "no fees", and the source's approach was laid over it).
  const { count: draftDivisionFees, error: divisionFeesError } = await supabaseAdmin
    .from('divisions').select('id', { count: 'exact', head: true })
    .eq('tournament_id', destinationTournamentId)
    .or('total_fee_amount.not.is.null,deposit_amount.not.is.null');
  if (divisionFeesError) throw new PopulateFailed(true, divisionFeesError);

  // ── The event's own fields: fill only what the draft hasn't set ──────────────────────────────────────────────
  const unset = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
  const destSettings = toSettingsObject(destination.settings);
  const sourceSettings = toSettingsObject(source.settings);
  const FEE_KEYS = ['fee_scope', 'show_fees_on_register', 'payment_instructions', 'payment_instructions_on_form'];
  // The retired Rules & resources Layout keys (Stage 8 Part 4a) have no reader: never copied (Part 4b).
  const RETIRED_KEYS = ['rulesLayout', 'resourcesLayout'];
  // The draft's own fee approach (any of it) is kept whole: half of one approach and half of another is no approach.
  const draftHasFees = !unset(destSettings.fee_scope) || destination.total_fee_amount != null || destination.deposit_amount != null
    || (draftDivisionFees ?? 0) > 0;
  const takeFees = areas.registration && !draftHasFees;

  const patch: Record<string, unknown> = {};
  const fill = (column: string) => {
    if (unset(destination[column]) && !unset(source[column])) patch[column] = source[column];
  };

  // Settings, key by key: the event's configuration (game timing, tie-breakers, roster rules, coach-email toggles)
  // with its structure, the fee keys with its fees. The draft's own keys win.
  const mergedSettings = { ...destSettings };
  let settingsChanged = false;
  for (const [key, value] of Object.entries(sourceSettings)) {
    const allowed = RETIRED_KEYS.includes(key) ? false : FEE_KEYS.includes(key) ? takeFees : areas.structure;
    if (!allowed || !unset(mergedSettings[key]) || unset(value)) continue;
    mergedSettings[key] = value;
    settingsChanged = true;
  }
  if (settingsChanged) patch.settings = mergedSettings;

  // The contact travels as one: a draft with none takes the source's (and its per-audience visibility, mig 120).
  if (unset(destination.contact_email) && unset(destination.default_contact_member_id)
    && (!unset(source.contact_email) || !unset(source.default_contact_member_id))) {
    patch.contact_email = source.contact_email ?? null;
    patch.default_contact_member_id = source.default_contact_member_id ?? null;
    patch.contact_show_to_coaches = source.contact_show_to_coaches ?? true;
    patch.contact_show_on_public = source.contact_show_on_public ?? true;
  }
  if (areas.structure) fill('require_score_finalization');
  if (takeFees) {
    patch.fee_schedule_mode = source.fee_schedule_mode ?? 'tournament';
    for (const column of ['deposit_amount', 'deposit_due_date', 'total_fee_amount', 'total_fee_due_date']) fill(column);
  }
  if (areas.publicPresence) {
    // What the public pages read (as cloneTournament): the dead banner, Dark/Light, card style and App icon columns stay
    // behind (Stage 8 Parts 1 and 4b).
    for (const column of ['logo_url', 'theme_preset', 'theme_primary', 'theme_accent', 'theme_font']) fill(column);
    // The logo's stored shape (mig 460) moves only WITH the logo — never onto a draft's own logo, whose shape is its own.
    if ('logo_url' in patch) patch.logo_aspect = source.logo_aspect ?? null;
    const draftHidden = Array.isArray(destination.public_hidden_pages) ? destination.public_hidden_pages : [];
    if (draftHidden.length === 0 && Array.isArray(source.public_hidden_pages) && source.public_hidden_pages.length > 0) {
      patch.public_hidden_pages = source.public_hidden_pages;
    }
    // Coach names on the public site are off unless an organizer turned them on (mig 150): the source's choice comes too.
    if (destination.coach_names_show_on_public !== true && source.coach_names_show_on_public === true) {
      patch.coach_names_show_on_public = true;
    }
  }

  // What the draft held in those fields, to put back if the copy fails.
  const before: Record<string, unknown> = {};
  for (const column of Object.keys(patch)) before[column] = destination[column] ?? null;
  if (patch.settings) before.settings = destination.settings ?? {};

  if (Object.keys(patch).length) {
    const { error: updateError } = await supabaseAdmin
      .from('tournaments').update(patch).eq('id', destinationTournamentId).eq('org_id', orgId);
    if (updateError) throw new PopulateFailed(true, updateError);
  }

  const ledger: SetupLedger = [];
  try {
    const copied = await copySetupRows({
      sourceId: sourceTournamentId,
      targetId: destinationTournamentId,
      orgId,
      include: {
        divisions: areas.structure,
        pools: areas.structure,
        slots: areas.structure,
        venues: areas.venues,
        rulesResources: areas.content,
        welcome: areas.content,
        registrationFields: areas.registration,
        // A copied division's own fee comes only with the source's fee approach.
        divisionFees: takeFees,
      },
      keep: true,
      ledger,
    });
    return { copied };
  } catch (error) {
    let tookBack = await takeBackSetupRows(destinationTournamentId, ledger);
    if (Object.keys(before).length) {
      const { error: restoreError } = await supabaseAdmin
        .from('tournaments').update(before).eq('id', destinationTournamentId).eq('org_id', orgId);
      if (restoreError) {
        tookBack = false;
        console.error('[populateTournamentFrom] could not put the draft\'s fields back', restoreError);
      }
    }
    throw new PopulateFailed(tookBack, error);
  }
}

// --- Venues (tournament-scoped) ---

function mapVenueRow(d: any, facilities?: VenueFacility[]): Venue {
  return {
    id:               d.id,
    tournamentId:     d.tournament_id,
    name:             d.name,
    address:          d.address ?? undefined,
    notes:            d.notes   ?? undefined,
    sourceOrgVenueId: d.source_org_venue_id ?? undefined,
    ...(facilities !== undefined ? { facilities } : {}),
  };
}

function mapFacilityRow(f: any): VenueFacility {
  return {
    id:                   f.id,
    venueId:              f.venue_id,
    tournamentId:         f.tournament_id,
    name:                 f.name,
    facilityType:         f.facility_type as FacilityType,
    displayOrder:         f.display_order,
    notes:                f.notes ?? undefined,
    sourceOrgFacilityId:  f.source_org_facility_id ?? undefined,
  };
}

/**
 * Returns tournament venues. Pass `includeFacilities: true` to get nested
 * facilities[] on each venue — used by schedule builder and game editing.
 */
export async function getVenues(
  tournamentId?: string,
  options: ReadOptions & { includeFacilities?: boolean } = {},
): Promise<Venue[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  let query = client.from('diamonds').select('*').order('name', { ascending: true });
  if (tournamentId) query = query.eq('tournament_id', tournamentId);
  const { data, error } = await query;
  if (error || !data) {
    if (error) console.error('getVenues error', error);
    return [];
  }

  if (!options.includeFacilities) {
    return data.map((d: any) => mapVenueRow(d));
  }

  // Fetch facilities for all returned venue IDs in one query
  const venueIds = data.map((d: any) => d.id);
  if (venueIds.length === 0) return [];

  const { data: facData, error: facError } = await client
    .from('venue_facilities')
    .select('*')
    .in('venue_id', venueIds)
    .order('display_order', { ascending: true });

  if (facError) console.error('getVenues facilities error', facError);

  const facilityByVenue = new Map<string, VenueFacility[]>();
  for (const f of facData ?? []) {
    const mapped = mapFacilityRow(f);
    const arr = facilityByVenue.get(mapped.venueId) ?? [];
    arr.push(mapped);
    facilityByVenue.set(mapped.venueId, arr);
  }

  return data.map((d: any) => mapVenueRow(d, facilityByVenue.get(d.id) ?? []));
}

// --- Venue Facilities ---

export async function getVenueFacilities(venueId: string, options: ReadOptions = {}): Promise<VenueFacility[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  const { data, error } = await client
    .from('venue_facilities')
    .select('*')
    .eq('venue_id', venueId)
    .order('display_order', { ascending: true });
  if (error) { console.error('getVenueFacilities error', error); return []; }
  return (data ?? []).map(mapFacilityRow);
}

// --- Org Venue Library ---

function mapOrgVenueRow(v: any, facilities?: OrgVenueFacility[]): OrgVenue {
  return {
    id:       v.id,
    orgId:    v.org_id,
    name:     v.name,
    address:  v.address  ?? undefined,
    notes:    v.notes    ?? undefined,
    isActive: v.is_active,
    ...(facilities !== undefined ? { facilities } : {}),
  };
}

function mapOrgFacilityRow(f: any): OrgVenueFacility {
  return {
    id:           f.id,
    orgVenueId:   f.org_venue_id,
    orgId:        f.org_id,
    name:         f.name,
    facilityType: f.facility_type as FacilityType,
    displayOrder: f.display_order,
    notes:        f.notes ?? undefined,
  };
}

export async function getOrgVenues(orgId: string): Promise<OrgVenue[]> {
  const { data, error } = await supabaseAdmin
    .from('org_venues')
    .select('*')
    .eq('org_id', orgId)
    .eq('is_active', true)
    .order('name', { ascending: true });
  if (error) { console.error('getOrgVenues error', error); return []; }

  const venueIds = (data ?? []).map((v: any) => v.id);
  if (venueIds.length === 0) return [];

  const { data: facData, error: facError } = await supabaseAdmin
    .from('org_venue_facilities')
    .select('*')
    .in('org_venue_id', venueIds)
    .order('display_order', { ascending: true });
  if (facError) console.error('getOrgVenues facilities error', facError);

  const facilityByVenue = new Map<string, OrgVenueFacility[]>();
  for (const f of facData ?? []) {
    const mapped = mapOrgFacilityRow(f);
    const arr = facilityByVenue.get(mapped.orgVenueId) ?? [];
    arr.push(mapped);
    facilityByVenue.set(mapped.orgVenueId, arr);
  }

  return (data ?? []).map((v: any) => mapOrgVenueRow(v, facilityByVenue.get(v.id) ?? []));
}

// --- Divisions ---
/** `strict`: a failed read THROWS instead of reading as "no divisions" — for a reader that FILTERS by division (the
 *  printable rules: with no divisions every tag reads as stale and a held-back division's section would print). */
export async function getDivisions(tournamentId?: string, options: ReadOptions & { strict?: boolean } = {}): Promise<Division[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  let query = client.from('divisions').select('*, pools(*)').order('display_order', { ascending: true });
  if (tournamentId) query = query.eq('tournament_id', tournamentId);
  const { data, error } = await query;
  if (options.strict && (error || !data)) throw error ?? new Error('divisions');
  if (error || !data) {
    if (error) console.error('getDivisions error', error);
    return [];
  }
  return data.map((g: any) => ({
    id: g.id,
    tournamentId: g.tournament_id,
    name: g.name,
    minAge: g.min_age,
    maxAge: g.max_age,
    order: g.display_order,
    isClosed: g.is_closed,
    capacity: g.capacity,
    poolCount: g.pool_count,
    poolNames: g.pool_names,
    requiresPoolSelection: g.requires_pool_selection,
    playoffConfig: g.playoff_config,
    scheduleVisibility: g.schedule_visibility,
    playoffsAnnouncedAt: g.playoffs_announced_at ?? null,
    depositAmount: g.deposit_amount != null ? Number(g.deposit_amount) : null,
    depositDueDate: g.deposit_due_date ?? null,
    totalFeeAmount: g.total_fee_amount != null ? Number(g.total_fee_amount) : null,
    totalFeeDueDate: g.total_fee_due_date ?? null,
    pools: (g.pools || []).map((p: any) => ({
      id: p.id,
      divisionId: p.division_id,
      name: p.name,
      order: p.display_order
    })).sort((a: any, b: any) => a.order - b.order)
  }));
}

export async function saveDivision(g: Omit<Division, 'id'>): Promise<void> {
  await authClient().from('divisions').insert({
    tournament_id: g.tournamentId,
    name: g.name,
    min_age: g.minAge,
    max_age: g.maxAge,
    display_order: g.order,
    is_closed: g.isClosed || false,
    capacity: g.capacity,
    pool_count: g.poolCount || 1,
    pool_names: g.poolNames,
    // No silent plan (Stage 3 addendum, A63): the Playoff generator writes a division's plan with its bracket.
    playoff_config: g.playoffConfig ?? null,
    schedule_visibility: g.scheduleVisibility ?? 'unpublished'
  });
}

// --- Teams ---
/** `strict`: a failed read THROWS instead of reading as none (an all-or-nothing reader: the club home's games read). */
export async function getTeams(tournamentId?: string, options: ReadOptions & { strict?: boolean } = {}): Promise<Team[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  let query = client.from('teams').select('*').order('name', { ascending: true });
  if (tournamentId) query = query.eq('tournament_id', tournamentId);
  const { data, error } = await query;
  if (options.strict && (error || !data)) throw error ?? new Error('teams');
  if (error || !data) {
    if (error) console.error('getTeams error', error);
    return [];
  }
  return data.map((t: any) => ({
    id: t.id,
    tournamentId: t.tournament_id,
    divisionId: t.division_id,
    name: t.name,
    coach: t.coach,
    email: t.email,
    players: t.players || [],
    status: t.status || 'accepted',
    paymentStatus: t.payment_status || 'paid',
    registered_at: t.registered_at, // Map to registeredAt if needed
    registeredAt: t.registered_at,
    adminNotes: t.admin_notes,
    poolId: t.pool_id,
    waitlistPosition: t.waitlist_position ?? null,
    slotId: t.slot_id ?? null,
    seed: t.seed ?? null,
  }));
}

// --- Tournament Registration Fields ---
export type TournamentRegistrationFieldInput = {
  label: string;
  fieldType: TournamentRegistrationFieldType;
  options?: string[];
  required?: boolean;
  sortOrder?: number;
};

function normalizeRegistrationFieldOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(item => typeof item === 'string' ? item.trim() : '')
    .filter(Boolean);
}

function mapTournamentRegistrationField(row: any): TournamentRegistrationField {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    orgId: row.org_id,
    label: row.label,
    fieldType: row.field_type,
    options: normalizeRegistrationFieldOptions(row.options),
    required: row.required ?? false,
    sortOrder: row.sort_order ?? 0,
    isArchived: row.is_archived ?? false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTournamentRegistrationFieldAnswer(row: any): TournamentRegistrationFieldAnswer {
  return {
    id: row.id,
    registrationId: row.registration_id,
    fieldId: row.field_id,
    valueText: row.value_text ?? null,
    valueJson: row.value_json ?? null,
    fileUrl: row.file_url ?? null,
    createdAt: row.created_at,
  };
}

export async function getTournamentRegistrationFields(
  tournamentId: string,
  options: { includeArchived?: boolean } = {},
): Promise<TournamentRegistrationField[]> {
  let query = supabaseAdmin
    .from('tournament_registration_fields')
    .select('*')
    .eq('tournament_id', tournamentId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (!options.includeArchived) query = query.eq('is_archived', false);

  const { data, error } = await query;
  if (error) {
    console.error('getTournamentRegistrationFields error', error);
    return [];
  }
  return (data ?? []).map(mapTournamentRegistrationField);
}

export async function createTournamentRegistrationField(
  tournamentId: string,
  orgId: string,
  input: TournamentRegistrationFieldInput,
): Promise<TournamentRegistrationField> {
  const { data, error } = await supabaseAdmin
    .from('tournament_registration_fields')
    .insert({
      tournament_id: tournamentId,
      org_id: orgId,
      label: input.label.trim(),
      field_type: input.fieldType,
      options: input.fieldType === 'dropdown' ? normalizeRegistrationFieldOptions(input.options) : [],
      required: input.required ?? false,
      sort_order: input.sortOrder ?? 0,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapTournamentRegistrationField(data);
}

export async function updateTournamentRegistrationField(
  fieldId: string,
  input: Partial<TournamentRegistrationFieldInput> & { isArchived?: boolean },
): Promise<TournamentRegistrationField> {
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.label !== undefined) updates.label = input.label.trim();
  if (input.fieldType !== undefined) updates.field_type = input.fieldType;
  if (input.options !== undefined) updates.options = normalizeRegistrationFieldOptions(input.options);
  if (input.required !== undefined) updates.required = input.required;
  if (input.sortOrder !== undefined) updates.sort_order = input.sortOrder;
  if (input.isArchived !== undefined) updates.is_archived = input.isArchived;

  const { data, error } = await supabaseAdmin
    .from('tournament_registration_fields')
    .update(updates)
    .eq('id', fieldId)
    .select('*')
    .single();

  if (error) throw error;
  return mapTournamentRegistrationField(data);
}

export async function archiveTournamentRegistrationField(fieldId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('tournament_registration_fields')
    .update({ is_archived: true, updated_at: new Date().toISOString() })
    .eq('id', fieldId);
  if (error) throw error;
}

export async function reorderTournamentRegistrationFields(
  fields: Array<{ id: string; sortOrder: number }>,
): Promise<void> {
  for (const field of fields) {
    const { error } = await supabaseAdmin
      .from('tournament_registration_fields')
      .update({ sort_order: field.sortOrder, updated_at: new Date().toISOString() })
      .eq('id', field.id);
    if (error) throw error;
  }
}

export async function saveTournamentRegistrationFieldAnswers(
  registrationId: string,
  answers: Array<{
    fieldId: string;
    valueText?: string | null;
    valueJson?: unknown;
    fileUrl?: string | null;
  }>,
): Promise<void> {
  if (answers.length === 0) return;
  const rows = answers.map(answer => ({
    registration_id: registrationId,
    field_id: answer.fieldId,
    value_text: answer.valueText ?? null,
    value_json: answer.valueJson ?? null,
    file_url: answer.fileUrl ?? null,
  }));
  const { error } = await supabaseAdmin
    .from('tournament_registration_field_answers')
    .upsert(rows, { onConflict: 'registration_id,field_id' });
  if (error) throw error;
}

export async function getTournamentRegistrationFieldAnswersForRegistrations(
  registrationIds: string[],
): Promise<TournamentRegistrationFieldAnswer[]> {
  if (registrationIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('tournament_registration_field_answers')
    .select('*')
    .in('registration_id', registrationIds);
  if (error) {
    console.error('getTournamentRegistrationFieldAnswersForRegistrations error', error);
    return [];
  }
  return (data ?? []).map(mapTournamentRegistrationFieldAnswer);
}

// --- Games ---
// A PUBLIC read of a tournament's games goes through lib/public-games.ts (the publish gate, D1), never straight here.
/** `strict`: a failed read THROWS instead of reading as none (an all-or-nothing reader: the club home's games read). */
export async function getGames(tournamentId?: string, options: ReadOptions & { strict?: boolean } = {}): Promise<Game[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  let query = client.from('games').select('*').order('game_date', { ascending: true }).order('game_time', { ascending: true });
  if (tournamentId) query = query.eq('tournament_id', tournamentId);
  const { data, error } = await query;
  if (options.strict && (error || !data)) throw error ?? new Error('games');
  if (error || !data) {
    if (error) console.error('getGames error', error);
    return [];
  }
  return data.map(mapGameRow);
}

/** One game by id, the same client and shape as `getGames`. The save path reads the game it just wrote this way: a read
 *  of every game on the platform is capped at 1,000 rows, oldest first, so past that the newest games drop out and a
 *  bracket advance would be silently skipped (Club Website Stage 6, S11). */
export async function getGameById(id: string, options: ReadOptions = {}): Promise<Game | null> {
  const client = options.admin ? supabaseAdmin : supabase;
  const { data, error } = await client.from('games').select('*').eq('id', id).maybeSingle();
  if (error) console.error('getGameById error', error);
  return data ? mapGameRow(data) : null;
}

function mapGameRow(g: any): Game {
  return {
    id: g.id,
    tournamentId: g.tournament_id,
    divisionId: g.division_id,
    homeTeamId: g.home_team_id,
    awayTeamId: g.away_team_id,
    date: g.game_date,
    time: g.game_time,
    durationMinutes: g.duration_minutes ?? null,
    location: g.location,
    venueId: g.diamond_id,
    venueFacilityId: g.venue_facility_id,
    scheduleFacilityLaneId: g.schedule_facility_lane_id ?? null,
    homeScore: g.home_score,
    awayScore: g.away_score,
    status: g.status,
    isPlayoff: g.is_playoff,
    generatorLocked: g.generator_locked ?? false,
    bracketId: g.bracket_id,
    bracketCode: g.bracket_code,
    bracketLabel: g.bracket_label ?? null,
    roundLabel: g.round_label ?? null,
    homePlaceholder: g.home_placeholder,
    awayPlaceholder: g.away_placeholder,
    homeSlotId: g.home_slot_id,
    awaySlotId: g.away_slot_id,
    notes: g.notes
  };
}

export async function saveGame(g: Omit<Game, 'id'>): Promise<void> {
  const row: Record<string, unknown> = {
    tournament_id: g.tournamentId,
    division_id: g.divisionId,
    home_team_id: g.homeTeamId,
    away_team_id: g.awayTeamId,
    game_date: g.date,
    game_time: g.time,
    duration_minutes: g.durationMinutes ?? null,
    location: g.location,
    diamond_id: g.venueId,
    venue_facility_id: g.venueFacilityId ?? null,
    home_score: g.homeScore,
    away_score: g.awayScore,
    status: g.status || 'scheduled',
    is_playoff: g.isPlayoff || false,
    bracket_id: g.bracketId,
    bracket_code: g.bracketCode,
    bracket_label: g.bracketLabel ?? null,
    round_label: g.roundLabel ?? null,
    home_placeholder: g.homePlaceholder,
    away_placeholder: g.awayPlaceholder,
    home_slot_id: g.homeSlotId,
    away_slot_id: g.awaySlotId,
    notes: g.notes
  };
  if (g.scheduleFacilityLaneId !== undefined) row.schedule_facility_lane_id = g.scheduleFacilityLaneId ?? null;
  if (g.generatorLocked !== undefined) row.generator_locked = Boolean(g.generatorLocked);
  // Surface failures (incl. RLS WITH CHECK violations) instead of silently
  // swallowing them — a non-member operator would otherwise see "nothing happened".
  const { error } = await authClient().from('games').insert(row);
  if (error) throw error;
}

/** A game write, with the organizer's answer for a result that reaches a played game (A1, `lib/playoff-feeds.ts`).
 *  `advanced` is the advancer's own: the games already advanced from in this one save, so a malformed bracket that
 *  feeds itself never recurses for ever. */
type GameWriteOptions = ReadOptions & { playedNext?: PlayedNextAnswer; advanced?: Set<string> };

/** What a person was looking at when they entered a score. */
export type SeenGame = Pick<Game, 'status'> & {
  homeScore: number | null; awayScore: number | null; homeTeamId: string | null; awayTeamId: string | null;
};
/** `onlyIf` did not hold: the game changed since it was seen, and nothing was written. */
export class GameMovedError extends Error {
  constructor() { super('The game changed since it was opened.'); this.name = 'GameMovedError'; }
}

/** `onlyIf` (One app C7-A): write only while the game is still as it was seen, checked in the SAME statement so two saves at
 *  once leave one winner; otherwise throws `GameMovedError`. It is about THIS game: it never travels to the games it feeds. */
export async function updateGame(id: string, g: Partial<Game>, { onlyIf, ...options }: GameWriteOptions & { onlyIf?: SeenGame } = {}): Promise<void> {
  const updates: any = {};
  if (g.tournamentId !== undefined) updates.tournament_id = g.tournamentId;
  if (g.divisionId !== undefined) updates.division_id = g.divisionId;
  if (g.homeTeamId !== undefined) updates.home_team_id = g.homeTeamId;
  if (g.awayTeamId !== undefined) updates.away_team_id = g.awayTeamId;
  if (g.date !== undefined) updates.game_date = g.date;
  if (g.time !== undefined) updates.game_time = g.time;
  if (g.durationMinutes !== undefined) updates.duration_minutes = g.durationMinutes ?? null;
  if (g.location !== undefined) updates.location = g.location;
  if (g.venueId          !== undefined) updates.diamond_id        = g.venueId;
  if (g.venueFacilityId !== undefined) updates.venue_facility_id = g.venueFacilityId ?? null;
  if (g.scheduleFacilityLaneId !== undefined) updates.schedule_facility_lane_id = g.scheduleFacilityLaneId ?? null;
  if (g.homeScore !== undefined) updates.home_score = g.homeScore;
  if (g.awayScore !== undefined) updates.away_score = g.awayScore;
  if (g.status !== undefined) updates.status = g.status;
  if (g.isPlayoff !== undefined) updates.is_playoff = g.isPlayoff;
  if (g.generatorLocked !== undefined) updates.generator_locked = Boolean(g.generatorLocked);
  if (g.bracketId !== undefined) updates.bracket_id = g.bracketId;
  if (g.bracketCode !== undefined) updates.bracket_code = g.bracketCode;
  if (g.bracketLabel !== undefined) updates.bracket_label = g.bracketLabel ?? null;
  if (g.homePlaceholder !== undefined) updates.home_placeholder = g.homePlaceholder;
  if (g.awayPlaceholder !== undefined) updates.away_placeholder = g.awayPlaceholder;
  if (g.homeSlotId !== undefined) updates.home_slot_id = g.homeSlotId;
  if (g.awaySlotId !== undefined) updates.away_slot_id = g.awaySlotId;
  if (g.notes !== undefined) updates.notes = g.notes;
  if (g.scoreSubmittedByUserId !== undefined) updates.score_submitted_by_user_id = g.scoreSubmittedByUserId;
  if (g.scoreSubmittedByEmail !== undefined) updates.score_submitted_by_email = g.scoreSubmittedByEmail;
  if (g.scoreSubmittedAt !== undefined) updates.score_submitted_at = g.scoreSubmittedAt;
  if (g.scoreSubmissionSource !== undefined) updates.score_submission_source = g.scoreSubmissionSource;

  const writeClient = options.admin ? supabaseAdmin : authClient();
  let write = writeClient.from('games').update(updates).eq('id', id);
  if (onlyIf) {
    write = write.eq('status', onlyIf.status);
    for (const [column, value] of [
      ['home_score', onlyIf.homeScore], ['away_score', onlyIf.awayScore],
      ['home_team_id', onlyIf.homeTeamId], ['away_team_id', onlyIf.awayTeamId],
    ] as const) write = value === null ? write.is(column, null) : write.eq(column, value);
  }
  const { data: updated, error } = await write.select('id');
  if (error) throw error;
  if (onlyIf && !updated?.length) throw new GameMovedError();
  // RLS-denied updates return 0 rows with no error. Surface that to the browser
  // operator (server/admin paths keep their existing silent behavior).
  if (typeof window !== 'undefined' && !options.admin && (!updated || updated.length === 0)) {
    throw new Error("Couldn't update the game — you may not have permission to modify this tournament.");
  }

  // Trigger advancement. A forfeit is terminal like 'completed', so it must also
  // advance the bracket / re-resolve seeds — otherwise marking a forfeit would
  // leave the downstream slot stuck on a placeholder (J1-091).
  if (g.status === 'completed' || g.status === 'forfeit'
    || (g.homeScore !== undefined && g.awayScore !== undefined)) {
    const fullGame = await getGameById(id, options);
    if (fullGame?.status === 'completed' || fullGame?.status === 'forfeit') {
      await advancePlayoffs(fullGame, options);
    }
  }
}

/** Async wrapper: fetch this tournament's teams+games, then rank one division.
 *
 *  `tournamentId` is REQUIRED and must be the tournament that OWNS `divisionId`.
 *  It used to be absent, so both reads pulled every game and every team on the
 *  platform and narrowed in memory — cost that grew with every tournament ever
 *  created, on a page-load path. An optional filter would silently reintroduce
 *  that the first time a caller forgot it, so it sits first and mandatory.
 *
 *  Narrowing the input set cannot change a result: computeTournamentStandings
 *  reads teams/games only through its own `divisionId` filters (including the
 *  h2h breaker, which reads the already division-scoped set), and division ids
 *  are globally unique — so rows from other tournaments were never eligible. */
export async function getStandings(tournamentId: string, divisionId: string, config?: PlayoffConfig, options: ReadOptions = {}, tournamentSettings?: import('./types').TournamentSettings): Promise<DivisionStandingRow[]> {
  const [games, teams] = await Promise.all([
    getGames(tournamentId, options),
    getTeams(tournamentId, options),
  ]);
  return computeTournamentStandings(divisionId, teams, games, config, tournamentSettings);
}

/**
 * One organizer-side game row's identity: which tournament owns it and its two sides.
 * The tournament-intel route's entry point from a mirrored event's `source_tournament_game_id`
 * (Scouting book P3) — identity only, so the full games read stays scoped to ONE tournament.
 */
export async function getTournamentGameSides(gameId: string): Promise<{
  tournamentId: string;
  homeTeamId: string | null;
  awayTeamId: string | null;
} | null> {
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('id, tournament_id, home_team_id, away_team_id')
    .eq('id', gameId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    tournamentId: data.tournament_id as string,
    homeTeamId: (data.home_team_id as string | null) ?? null,
    awayTeamId: (data.away_team_id as string | null) ?? null,
  };
}

// --- Announcements ---
export async function getAnnouncements(tournamentId?: string, options: ReadOptions = {}): Promise<Announcement[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  let query = client.from('announcements').select('*')
    // Only return records that are posted to the site.
    // Email-only communications (channel_site=false) are admin-internal and must not appear publicly.
    // The column defaults to true, so existing rows are unaffected.
    .eq('channel_site', true)
    // Exclude soft-deleted posts. Rows pre-migration-098 have deleted_at = null → unaffected.
    .is('deleted_at', null)
    .order('pinned', { ascending: false })
    .order('published_at', { ascending: false });
  if (tournamentId) query = query.eq('tournament_id', tournamentId);
  const { data, error } = await query;
  if (error || !data) {
    if (error) console.error('getAnnouncements error', error);
    return [];
  }
  return data.map((a: any) => ({
    id: a.id,
    tournamentId: a.tournament_id,
    title: a.title,
    body: a.body,
    date: a.published_at,
    pinned: a.pinned,
    divisionIds: a.division_ids ?? null,
  }));
}

export async function advancePlayoffs(game: Game, options: GameWriteOptions = {}) {
  // A forfeit is terminal too — it advances the present (winning) team just like
  // a completed game. Anything else (scheduled/submitted/cancelled) does not advance.
  if (game.status !== 'completed' && game.status !== 'forfeit') return;

  const games = await getGames(game.tournamentId, options);
  const playoffGames = games.filter(g => g.isPlayoff && g.divisionId === game.divisionId);

  if (playoffGames.length === 0) return;

  // 1. Advance winners/losers within the bracket
  if (game.isPlayoff && game.bracketCode) {
    // An elimination game CANNOT end in a tie — a tied score has no winner, so
    // advancing either side would silently (and arbitrarily) crown a team (J1-083).
    // On a tie, do NOT advance: leave the downstream "Winner/Loser <code>"
    // placeholders intact so the bracket visibly stalls until the organizer
    // resolves it (re-score, extra inning, or forfeit). Forfeits always carry a
    // decisive nominal margin, so resolvePlayoffWinner never reads them as a tie.
    const outcome = resolvePlayoffWinner(game);
    if (outcome.tie) return;
    const winnerId = outcome.winner;
    const loserId = outcome.loser;

    // Every side this result moves into, read the game-order rule's way (A4) and scoped to the same division and
    // bracket — split-pool brackets reuse codes (SF1, WB1-1), so one pool's result never leaks into another's slot.
    // A PLAYED game (pending, final or forfeit) holding a different team keeps it — its teams are who took the field —
    // unless the organizer answered that it was entered under the wrong team ("move", A1, owner 2026-12-01).
    const advanced = options.advanced ?? new Set<string>();
    advanced.add(game.id);
    for (const w of feedWrites(game, playoffGames, winnerId, loserId, options.playedNext)) {
      const updates: Partial<Game> = {};
      if (w.homeTeamId) updates.homeTeamId = w.homeTeamId;
      if (w.awayTeamId) updates.awayTeamId = w.awayTeamId;
      if (Object.keys(updates).length === 0) continue;
      await updateGame(w.game.id, updates, options);
      // A played game that changed hands sends ITS result on too, so the change carries through every later played
      // game the team reached (a Quarterfinal fix never leaves the Final on the old team) — the same games the
      // organizer was shown (`playedFeedConflicts`). A team-only write does not advance inside updateGame, so it is
      // run here, once per game.
      if (w.played && !advanced.has(w.game.id)) {
        const moved = (await getGames(game.tournamentId, options)).find(x => x.id === w.game.id);
        if (moved) await advancePlayoffs(moved, { ...options, advanced });
      }
    }

    // Double-elimination grand final: the "if necessary" reset (bracketCode GF2)
    // is only played when the losers-bracket team wins the first grand final.
    // The generator always sets GF.home = winners-bracket champion and
    // GF.away = losers-bracket champion, so if the home side wins, the reset is
    // unnecessary (cancel it); otherwise keep it scheduled. Re-runs on re-scoring.
    if (game.bracketCode === 'GF') {
      const winnersBracketWon = winnerId === game.homeTeamId;
      const nextStatus = winnersBracketWon ? 'cancelled' : 'scheduled';
      for (const pg of playoffGames) {
        if (pg.bracketCode !== 'GF2') continue;
        if (game.bracketId && pg.bracketId && pg.bracketId !== game.bracketId) continue;
        // A second game already played (pending, final or forfeit) stands as played (A1 · A5's forfeit half).
        if (isPlayedStatus(pg.status)) continue;
        if (pg.status !== nextStatus) {
          await updateGame(pg.id, { status: nextStatus }, options);
        }
      }
    }
  }

  // 2. Once pool play is decided, (re-)fill the seed/pool-rank placeholders.
  await resolveAndFillPlayoffSeeds(game.tournamentId, game.divisionId, options);
}

/** Send a FINAL game's result on again (One app C7-A). The score is written before the bracket moves, so a failure between the
 *  two leaves a saved score and a stuck bracket; the same score entered again finishes it. Safe to repeat: `feedWrites`
 *  writes only a side that is wrong. */
export async function finishAdvancing(gameId: string): Promise<void> {
  const game = await getGameById(gameId, { admin: true });
  if (!game) throw new Error('The game could not be read to finish its bracket.');
  await advancePlayoffs(game, { admin: true });
}

/**
 * Undo a game's result and take back what it sent on (Hosting dropped-sends Phase 4, owner ruling 2026-12-13, A).
 * Empties every UNPLAYED side the result had filled (`undoWrites`, lib/playoff-feeds), THEN runs `writeUndo` (the
 * caller's reset of the score). A played game keeps the teams who took the field (A1, 2026-12-01). Before this, an
 * undone Semifinal left its winner in the Final (seen on staging 2026-12-12).
 *
 * Order is the recovery: the sides go first, read from the result as it still stands, so if any write fails the result
 * is still there and pressing Undo again finishes the job (resetting first would leave a retry nothing to read). The read
 * is strict, so a failed read stops the undo before anything changes. Each side is emptied only while it still holds the
 * team this result sent and its game is still unplayed: a re-score or a scorekeeper racing the undo is never wiped.
 * A second Grand Final the first one called off stays as it is: re-scoring the Grand Final decides it again (the
 * advancer's GF → GF2 step), and reinstating it here would skip the schedule's own reinstate check.
 */
export async function undoGameResult(id: string, writeUndo: () => Promise<void>, options: GameWriteOptions = {}): Promise<void> {
  const client = options.admin ? supabaseAdmin : authClient();
  const { data: row, error: rowError } = await client.from('games').select('tournament_id').eq('id', id).maybeSingle();
  if (rowError) throw rowError;
  if (row) {
    const games = await getGames(row.tournament_id as string, { ...options, strict: true });
    const before = games.find(g => g.id === id);
    if (before?.isPlayoff && before.bracketCode) {
      const playoffGames = games.filter(g => g.isPlayoff && g.divisionId === before.divisionId);
      for (const c of undoWrites(before, playoffGames)) {
        for (const [col, team] of [['home_team_id', c.home], ['away_team_id', c.away]] as const) {
          if (!team) continue;
          // Emptied straight on the row (Game's team fields take no null; Delete game empties fed sides the same way),
          // and only while it still holds this team, unplayed. A team-only write never advances anything.
          const { error } = await client.from('games').update({ [col]: null })
            .eq('id', c.game.id).eq(col, team).not('status', 'in', '(submitted,completed,forfeit)');
          if (error) throw error;
        }
      }
    }
  }
  await writeUndo();
}

/**
 * Resolve standings-based playoff placeholders ("Seed #N", "Nth Pool X") into
 * real team ids once pool play is decided, and write them onto the bracket's
 * first-round games. Safe to re-run: a first-round game that has ALREADY started
 * (submitted / completed / forfeit) is skipped, so re-seeding never retroactively
 * swaps the participants of a game that was already played — the placeholder
 * string (e.g. 'Seed #1') is a descriptor that is never cleared, so without this
 * guard a re-run would clobber live results.
 *
 * Extracted from advancePlayoffs so the coin-toss record action can re-run seed
 * resolution after an organizer breaks an unresolved tie — otherwise the toss
 * persists but the bracket, already filled in arbitrary tied order, never updates
 * (J1-084). A pool game is decided when final, forfeited or CANCELLED (`isSettledPoolGame`, Tournament follow-up A2,
 * owner 2026-12-01): a rained-out game no longer holds the seeds forever. A pending score still waits for approval.
 */
export async function resolveAndFillPlayoffSeeds(
  tournamentId: string,
  divisionId: string,
  options: ReadOptions = {},
) {
  const games = await getGames(tournamentId, options);
  const playoffGames = games.filter(g => g.isPlayoff && g.divisionId === divisionId);
  if (playoffGames.length === 0) return;

  const poolGames = games.filter(g => g.divisionId === divisionId && !g.isPlayoff);
  const allPoolDone = poolGames.every(g => isSettledPoolGame(g.status));
  // …and at least one was PLAYED: a round robin rained out whole decided nothing, so its all-zero table seeds no one.
  if (!allPoolDone || !poolGames.some(g => hasPoolResult(g.status))) return;

  const division = (await getDivisions(tournamentId, options)).find(g => g.id === divisionId);
  // Pass tournament settings so the tournament-level tie-breaker order + run-diff cap
  // apply to playoff SEEDING (not just the public standings view). Division-level
  // playoffConfig still takes priority inside getStandings.
  const tournament = await getTournament(tournamentId);
  const standings = await getStandings(tournamentId, divisionId, division?.playoffConfig, options, tournament?.settings);
  const pools = division?.pools || [];

  for (const pg of playoffGames) {
    // Never re-point a game that has already started/finished — a re-seed (e.g.
    // after a coin toss) must not retroactively swap the participants of a played
    // game. Only fill slots that are still waiting (scheduled / cancelled).
    if (pg.status === 'submitted' || pg.status === 'completed' || pg.status === 'forfeit') continue;

    const updates: Partial<Game> = {};

    // The slot grammar is parseStandingsSlot's — the coin toss's waiting games read the same one.
    const resolvePlaceholder = (ph?: string) => {
      const slot = parseStandingsSlot(ph);
      if (!slot) return null;
      if (slot.kind === 'seed') return standings[slot.place - 1]?.teamId;
      const pool = pools.find(p => samePoolName(p.name, slot.pool));
      return standings.filter(s => s.poolId === pool?.id)[slot.place - 1]?.teamId;
    };

    const hId = resolvePlaceholder(pg.homePlaceholder);
    const aId = resolvePlaceholder(pg.awayPlaceholder);

    if (hId) updates.homeTeamId = hId;
    if (aId) updates.awayTeamId = aId;

    if (Object.keys(updates).length > 0) {
      await updateGame(pg.id, updates, options);
    }
  }
}

// --- Rules ---
/** `strict`: a failed read THROWS instead of reading as "no rules" (the admin's Rules screen, Stage 5 E6 — an empty
 *  list there would unmount an open record and say "No rules yet" over rules that exist). Public readers keep []. */
export async function getRules(tournamentId: string, options: ReadOptions & { strict?: boolean } = {}): Promise<RuleSection[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  const { data, error } = await client
    .from('rules')
    .select('*, rule_items(*)')
    .eq('tournament_id', tournamentId)
    .order('display_order', { ascending: true });

  if (options.strict && (error || !data)) throw error ?? new Error('rules');
  if (error || !data) return [];

  return data.map((r: any) => ({
    id: r.id,
    tournamentId: r.tournament_id,
    title: r.title,
    icon: r.icon,
    order: r.display_order,
    items: (r.rule_items || []).map((i: any) => ({
      id: i.id,
      ruleId: i.rule_id,
      content: i.content,
      order: i.display_order
    })).sort((a: any, b: any) => a.order - b.order),
    divisionIds: r.division_ids ?? null,
  }));
}

/*
 * A RULE SECTION'S WRITES (Tournament admin redesign Stage 5, E6). The section is a record that saves itself, so every
 * write here THROWS on failure — the record's pill says it (the old per-point writes swallowed errors and eight alert()
 * boxes reported the rest). Points are written with their section: added in ONE insert, so a retry can't add one twice.
 */
export type RuleSectionDraft = {
  title: string;
  icon: string;
  divisionIds: string[] | null;
  /** In order; `id` null for a point not saved yet, `key` the client's row key (new points' ids come back by it). */
  items: Array<{ id: string | null; key: string; content: string }>;
};

/**
 * A section's writes go to the SERVER (`/api/admin/rules`: the club and `post_rules` are checked there; the browser no longer
 * holds write access to `rules` or `rule_items`). Each throws on a non-2xx answer; `signal` aborts the request when the
 * record's save is abandoned (its timeout), as it did the browser calls.
 */
async function ruleRequest(orgSlug: string | undefined, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(`/api/admin/rules?orgSlug=${encodeURIComponent(orgSlug ?? '')}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  // 404 on a delete = already gone (deleted in another tab): the screen's goal is met.
  if (!res.ok && !(method === 'DELETE' && res.status === 404)) throw new Error(`rules ${method} ${res.status}`);
  return res;
}

export async function createRuleSection(tournamentId: string, order: number, s: Omit<RuleSectionDraft, 'items'> & { items: string[] }, orgSlug: string | undefined): Promise<string> {
  const res = await ruleRequest(orgSlug, 'POST', {
    tournamentId, order, title: s.title, icon: s.icon, divisionIds: s.divisionIds?.length ? s.divisionIds : null, items: s.items,
  });
  const data = await res.json().catch(() => null) as { id?: string } | null;
  if (!data?.id) throw new Error('insert');
  return data.id;
}

/**
 * The section and its points in one save (mig 500's `rule_section_save`, one transaction): each point is upserted by its
 * id — the Rules screen makes a new point's id before its first save — and every other point of the section is deleted.
 * A point whose id is gone (deleted in another tab, or emptied and dropped by an earlier save) is written again under that
 * id, so nothing typed vanishes. Every point's id comes back by its client key. `signal` abandons the request when the
 * record's save times out.
 */
export async function saveRuleSectionWhole(id: string, s: RuleSectionDraft, orgSlug: string | undefined, signal?: AbortSignal): Promise<Record<string, string>> {
  const res = await ruleRequest(orgSlug, 'PUT', {
    id, title: s.title, icon: s.icon, divisionIds: s.divisionIds?.length ? s.divisionIds : null, items: s.items,
  }, signal);
  const data = await res.json().catch(() => null) as { created?: Record<string, string> } | null;
  return data?.created ?? {};
}

/** The sections' order (Reorder, or a drag at a desk). Callers run one at a time, so the last order is the one kept. */
export async function saveRuleOrder(ids: string[], orgSlug: string | undefined): Promise<void> {
  await ruleRequest(orgSlug, 'PATCH', { ids });
}

export async function deleteRuleSection(id: string, orgSlug: string | undefined): Promise<void> {
  await ruleRequest(orgSlug, 'DELETE', { id });
}

// ── Public Site Module ────────────────────────────────────────────────────────

export async function getOrgPublicSiteContent(orgId: string): Promise<OrgPublicSiteContent | null> {
  const { data } = await readClient()
    .from('org_public_site_content')
    .select('*')
    .eq('org_id', orgId)
    .maybeSingle();
  if (!data) return null;
  return {
    id:                       data.id,
    orgId:                    data.org_id,
    tagline:                  data.tagline             ?? null,
    description:              data.description         ?? null,
    contactEmail:             data.contact_email       ?? null,
    mailingAddress:           data.mailing_address     ?? null,
    socialInstagram:          data.social_instagram    ?? null,
    socialFacebook:           data.social_facebook     ?? null,
    socialX:                  data.social_x            ?? null,
    socialWebsite:            data.social_website      ?? null,
    homeSectionOrder:         data.home_section_order   ?? [],
    homeSectionsHidden:       data.home_sections_hidden ?? [],
    // Only well-formed rows reach a page — a row written outside the route (SQL, a script) is dropped, not rendered.
    contacts:                 cleanSiteList('contacts', data.contacts) as OrgPublicSiteContent['contacts'],
    documents:                cleanSiteList('documents', data.documents) as OrgPublicSiteContent['documents'],
    questions:                cleanSiteList('questions', data.questions) as OrgPublicSiteContent['questions'],
    createdAt:                data.created_at,
    updatedAt:                data.updated_at,
  };
}

/** Each editable field → its column. */
const PUBLIC_SITE_COLUMN = {
  tagline:            'tagline',
  description:        'description',
  contactEmail:       'contact_email',
  mailingAddress:     'mailing_address',
  socialInstagram:    'social_instagram',
  socialFacebook:     'social_facebook',
  socialX:            'social_x',
  socialWebsite:      'social_website',
  homeSectionOrder:   'home_section_order',
  homeSectionsHidden: 'home_sections_hidden',
  contacts:           'contacts',
  documents:          'documents',
  questions:          'questions',
} as const;

export type OrgPublicSiteContentPatch = Partial<Pick<OrgPublicSiteContent, keyof typeof PUBLIC_SITE_COLUMN>>;

/**
 * Writes ONLY the fields given (Stage 4c-1: each editor card saves itself). It used to be a full-row upsert that nulled
 * every field it was not handed (dictionary gotcha 4); a new row takes the column defaults. Throws on a failed write
 * (a CHECK cap, say) so the editor never says "Saved" over a write that did not land.
 */
export async function upsertOrgPublicSiteContent(orgId: string, patch: OrgPublicSiteContentPatch): Promise<void> {
  const row: Record<string, unknown> = { org_id: orgId, updated_at: new Date().toISOString() };
  for (const [field, column] of Object.entries(PUBLIC_SITE_COLUMN)) {
    const v = patch[field as keyof OrgPublicSiteContentPatch];
    if (v !== undefined) row[column] = v;
  }
  // The two deprecated switches MIRROR the new list until a later migration drops them (mig 343): the code still on
  // production before the promote, a rollback to it, and a re-run of 343's carry-over all read them.
  if (patch.homeSectionsHidden) {
    row.show_upcoming_tournaments = !patch.homeSectionsHidden.includes('tournaments');
    row.show_archives_link = !patch.homeSectionsHidden.includes('archives');
  }
  const { error } = await supabaseAdmin.from('org_public_site_content').upsert(row, { onConflict: 'org_id' });
  if (error) throw error;
}

// ── The club notice (Stage 4c-1, mig 343) ─────────────────────────────────────────────────────

function mapClubNotice(r: any): ClubNotice {
  return {
    id: r.id, orgId: r.org_id, notice: r.notice, detail: r.detail ?? null,
    postedAt: r.posted_at, endsAt: r.ends_at, endedAt: r.ended_at ?? null,
  };
}

/**
 * The club's showing notice, or null. Server only (service role; the table has no public policy). The newest row not
 * ended whose end is still ahead (`noticeIsShowing`'s rule, in the query; one at a time is a read rule — mig 343).
 * A failed read is no notice, never a broken page.
 */
/** `strict`: a failed read throws instead of reading as "no notice" (the re-check route must never tell a page its notice ended on a database blip). */
export async function getLiveClubNotice(orgId: string, nowIso: string = new Date().toISOString(), strict = false): Promise<ClubNotice | null> {
  const { data, error } = await supabaseAdmin
    .from('org_site_notices')
    .select('id, org_id, notice, detail, posted_at, ends_at, ended_at')
    .eq('org_id', orgId)
    .is('ended_at', null)
    .gt('ends_at', nowIso)
    .order('posted_at', { ascending: false })
    .limit(1);
  if (error) { console.error('getLiveClubNotice error', error); if (strict) throw error; return null; }
  return data && data[0] ? mapClubNotice(data[0]) : null;
}

/**
 * Posts a notice and closes every OLDER one still showing. Insert FIRST, then close the older ones (mig 343): a failure
 * between the two still shows the newest notice, never none — and two posts at the same moment each close only what
 * came before them, so the later one shows. A notice that already ended by its clock is left as it ended (its row is
 * the record). `postedAt` is the route's clock — the same one `endsAt` was worked out from, so the CHECK
 * ends_at > posted_at can't trip on the database clock running ahead.
 */
export async function postClubNotice(
  orgId: string,
  input: { notice: string; detail: string | null; postedAt: string; endsAt: string; postedByUserId: string | null; postedByEmail: string },
): Promise<ClubNotice> {
  const { data, error } = await supabaseAdmin
    .from('org_site_notices')
    .insert({
      org_id: orgId, notice: input.notice, detail: input.detail, posted_at: input.postedAt, ends_at: input.endsAt,
      posted_by_user_id: input.postedByUserId, posted_by_email: input.postedByEmail,
    })
    .select('id, org_id, notice, detail, posted_at, ends_at, ended_at')
    .single();
  if (error || !data) throw error ?? new Error('postClubNotice: no row');
  const posted = mapClubNotice(data);
  const { error: closeError } = await supabaseAdmin
    .from('org_site_notices')
    .update({ ended_at: posted.postedAt, ended_by_email: input.postedByEmail })
    .eq('org_id', orgId)
    .is('ended_at', null)
    .gt('ends_at', posted.postedAt)
    .lt('posted_at', posted.postedAt);
  if (closeError) console.error('postClubNotice: closing older notices failed', closeError);
  return posted;
}

/** End now: closes the club's showing notice(s). One that already ended by its clock is left as it ended. */
export async function endClubNotices(orgId: string, endedByEmail: string): Promise<void> {
  const nowIso = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from('org_site_notices')
    .update({ ended_at: nowIso, ended_by_email: endedByEmail })
    .eq('org_id', orgId)
    .is('ended_at', null)
    .gt('ends_at', nowIso);
  if (error) throw error;
}

// --- Resources ---
/** `strict`: a failed read throws (the admin's Rules screen — see getRules). */
export async function getResources(tournamentId: string, options: ReadOptions & { strict?: boolean } = {}): Promise<Resource[]> {
  const client = options.admin ? supabaseAdmin : supabase;
  const { data, error } = await client
    .from('resources')
    .select('*')
    .eq('tournament_id', tournamentId)
    .order('display_order', { ascending: true });

  if (options.strict && (error || !data)) throw error ?? new Error('resources');
  if (error || !data) return [];

  return data.map((r: any) => ({
    id: r.id,
    tournamentId: r.tournament_id,
    label: r.label,
    url: r.url,
    order: r.display_order
  }));
}

/**
 * A link or a file on the public Rules page. The SERVER writes the row (`/api/admin/resources`: the club and `post_rules` are
 * checked there; the browser no longer holds write access to the table). Every write throws on failure (Stage 5, E6: the
 * record's pill says it).
 */
async function resourceRequest(orgSlug: string | undefined, method: 'POST' | 'PATCH', body: unknown): Promise<Response> {
  const res = await fetch(`/api/admin/resources?orgSlug=${encodeURIComponent(orgSlug ?? '')}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`resources ${method} ${res.status}`);
  return res;
}

export async function saveResource(r: Omit<Resource, 'id'>, orgSlug: string | undefined): Promise<string> {
  const res = await resourceRequest(orgSlug, 'POST', { tournamentId: r.tournamentId, label: r.label, url: r.url, order: r.order });
  const data = await res.json().catch(() => null) as { id?: string } | null;
  if (!data?.id) throw new Error('insert');
  return data.id;
}

export async function updateResource(id: string, r: Partial<Resource>, orgSlug: string | undefined): Promise<void> {
  const body: Record<string, unknown> = { id };
  if (r.label !== undefined) body.label = r.label;
  if (r.url !== undefined) body.url = r.url;
  if (r.order !== undefined) body.order = r.order;
  await resourceRequest(orgSlug, 'PATCH', body);
}

/** The links' and files' order (Reorder, or a drag at a desk). */
export async function saveResourceOrder(ids: string[], orgSlug: string | undefined): Promise<void> {
  await resourceRequest(orgSlug, 'PATCH', { ids });
}

/**
 * Delete a link or file from the Rules page. The SERVER removes the row and, when the row owns one, the stored file
 * (`/api/admin/resources/file`): the `resources` bucket takes no browser writes (W2 fix B). Throws on failure.
 */
export async function deleteResource(id: string, orgSlug: string | undefined): Promise<void> {
  const res = await fetch(`/api/admin/resources/file?orgSlug=${encodeURIComponent(orgSlug ?? '')}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resourceId: id }),
  });
  // 404 = already gone (deleted in another tab): the screen's goal is met.
  if (!res.ok && res.status !== 404) throw new Error(`delete resource ${res.status}`);
}

/** Upload a file for the Rules page through the server; returns its public address, or null when it could not be stored. */
export async function uploadResourceFile(file: File, tournamentId: string, orgSlug: string | undefined): Promise<string | null> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(
      `/api/admin/resources/file?orgSlug=${encodeURIComponent(orgSlug ?? '')}&tournamentId=${encodeURIComponent(tournamentId)}`,
      { method: 'POST', body: form },
    );
    const data = await res.json().catch(() => null) as { url?: string } | null;
    if (!res.ok || !data?.url) return null;
    return data.url;
  } catch (err) {
    console.error('uploadResourceFile catch:', err);
    return null;
  }
}

// ── Organizations ─────────────────────────────────────────────────────────────

/** Once per server pass (Lighter page loads Stage 2): a layout's title and its page each ask for the same club. React
 *  `cache()` is per request on the server (a route handler, and the browser, read every time); never across requests —
 *  the club's plan is read fresh on each one. Callers only read the org. */
export const getOrganizationBySlug = cache(async (slug: string): Promise<Organization | null> => {
  const { data, error } = await readClient()
    .from('organizations')
    .select('*')
    .eq('slug', slug)
    .single();
  if (error || !data) return null;
  return applyEntitlementGrants(mapOrg(data), { tournamentLimit: data.tournament_limit ?? null, teamLimit: data.team_limit ?? null });
});

/** `strict`: a failed read throws rather than reading as "no tournaments" — for a page that would otherwise tell
 *  families the club hosts none (the club's Tournaments page, Stage 4f). */
export async function getTournamentsByOrg(orgId: string, options: ReadOptions & { strict?: boolean } = {}): Promise<Tournament[]> {
  const { data, error } = await readClient(options)
    .from('tournaments')
    .select('*')
    .eq('org_id', orgId)
    .order('year', { ascending: false });
  if (error) {
    if (options.strict) throw error;
    return [];
  }
  return markPlayLeftAfterCrown((data || []).map(mapTournament));
}

/**
 * A crowned tournament with a game still to play reads Live now, not Finished (Public tournament pages Stage 2 call 3,
 * owner 2026-11-19: the band follows the Overview's body, whose "finished" waits for every game). The crown stamp is
 * one-way (it guards the champions alert), so this is read, never written: one games read, asked only when a loaded
 * tournament is crowned and still active. A failed read leaves the stamp to speak (today's behaviour).
 */
async function markPlayLeftAfterCrown(ts: Tournament[]): Promise<Tournament[]> {
  const crowned = ts.filter(t => t.championsCrownedAt && t.status === 'active');
  if (!crowned.length) return ts;
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('tournament_id')
    .in('tournament_id', crowned.map(t => t.id))
    .eq('status', 'scheduled');
  if (error) {
    console.error('[tournaments] play-left read failed', error);
    return ts;
  }
  const left = new Set((data ?? []).map(r => r.tournament_id as string));
  for (const t of crowned) if (left.has(t.id)) t.playLeftAfterCrown = true;
  return ts;
}

export async function getActiveTournamentByOrg(orgId: string): Promise<Tournament | null> {
  const ts = await getTournamentsByOrg(orgId);
  return ts.find(t => t.status === 'active') ?? null;
}

/** Cheap head-count of an org's ACTIVE tournaments — drives the conditional event→org
 *  breadcrumb (Nav Unification Stage B.2): /{orgSlug} is only a real destination for orgs
 *  with the public-site module or 2+ active events (with exactly 1 it redirects straight
 *  back into that event; with 0 it renders the platform "no public site yet" placeholder),
 *  so event chrome must not link up to it otherwise. */
export async function countActiveTournamentsByOrg(orgId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('tournaments')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)
    .eq('status', 'active');
  if (error) return 0;
  return count ?? 0;
}

export async function getTournamentBySlug(orgId: string, slug: string): Promise<Tournament | null> {
  const { data, error } = await supabaseAdmin
    .from('tournaments')
    .select('*')
    .eq('org_id', orgId)
    .eq('slug', slug)
    .neq('status', 'archived')
    .single();
  if (error || !data) {
    if (error) console.error('getTournamentBySlug error', error);
    return null;
  }
  return (await markPlayLeftAfterCrown([mapTournament(data)]))[0];
}

export async function getPublicTournamentBySlug(orgId: string, slug: string): Promise<Tournament | null> {
  const { data, error } = await supabaseAdmin
    .from('tournaments')
    .select('*')
    .eq('org_id', orgId)
    .eq('slug', slug)
    .in('status', ['active', 'completed'])
    .maybeSingle();
  if (error || !data) return null;
  return (await markPlayLeftAfterCrown([mapTournament(data)]))[0];
}

// Server-side only (uses service role key) ────────────────────────────────────

/**
 * Generate a URL-safe, globally-unique organization slug from a display name.
 * Slugifies the name, then appends -2/-3/… on collision; falls back to a short
 * random suffix if the name yields an empty base (e.g. non-Latin names). Lets the
 * signup + add-workspace flows skip asking the user for a URL up front — they refine
 * it later in settings (Event Settings for Tournament tiers; Org Settings for League/Club).
 */
export async function generateUniqueOrgSlug(name: string): Promise<string> {
  const base = (name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')) || 'org';

  const isTaken = async (slug: string) => {
    // A slug that collides with a top-level app route, or names a retired demo club, is "taken" — treat it so the
    // loop below appends a suffix (e.g. "scores" → "scores-2") rather than shadowing a route.
    if (isReservedOrgSlug(slug)) return true;
    const { data, error } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  };

  if (!(await isTaken(base))) return base;
  for (let n = 2; n <= 50; n++) {
    const candidate = `${base}-${n}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  // Extremely unlikely fallback — guarantee uniqueness with a short token.
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = `${base}-${Math.random().toString(36).slice(2, 7)}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error('Could not generate a unique organization URL.');
}

export async function createOrganization(
  name: string,
  slug: string,
  planId: OrgPlan = 'tournament',
  options: {
    accountKind?: Organization['accountKind'];
    teamWorkspaceStatus?: Organization['teamWorkspaceStatus'] | null;
    isDiscoverable?: boolean;
  } = {},
): Promise<Organization> {
  const limit = PLAN_CONFIG[planId]?.tournamentLimit ?? 1;
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .insert({
      name,
      slug,
      plan_id: planId,
      tournament_limit: limit,
      account_kind: options.accountKind ?? 'organization',
      team_workspace_status: options.teamWorkspaceStatus ?? null,
      is_discoverable: options.isDiscoverable ?? true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapOrg(data);
}

export async function createOrganizationMember(
  orgId: string,
  userId: string,
  role: OrgRole = 'owner'
): Promise<OrganizationMember> {
  const { data, error } = await supabaseAdmin
    .from('organization_members')
    .insert({ organization_id: orgId, user_id: userId, role, accepted_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return mapMember(data);
}

// ── Row mappers ───────────────────────────────────────────────────────────────

function mapOrg(r: any): Organization {
  return {
    id:                   r.id,
    name:                 r.name,
    slug:                 r.slug,
    logoUrl:              r.logo_url ?? undefined,
    logoAspect:           r.logo_aspect ?? undefined,
    planId:               r.plan_id,
    stripeCustomerId:            r.stripe_customer_id ?? undefined,
    stripeSubscriptionId:        r.stripe_subscription_id ?? undefined,
    subscriptionStatus:          r.subscription_status ?? 'active',
    subscriptionPeriod:          r.subscription_period ?? undefined,
    currentPeriodEnd:            r.current_period_end ?? null,
    subscriptionAmountCents:     r.subscription_amount_cents ?? null,
    subscriptionCurrency:        r.subscription_currency ?? null,
    repTeamSubscriptionItemId:   r.rep_team_subscription_item_id ?? null,
    tournamentLimit:             getEffectiveTournamentLimit(r.plan_id, r.tournament_limit),
    teamLimit:                   getEffectiveTeamLimit(r.plan_id, r.team_limit),
    isPublic:             r.is_public ?? true,
    createdAt:            r.created_at,
    themePreset:          r.theme_preset ?? undefined,
    themePrimary:         r.theme_primary ?? undefined,
    themeAccent:          r.theme_accent ?? undefined,
    heroBannerUrl:        r.hero_banner_url ?? undefined,
    themeFont:            r.theme_font ?? 'system',
    themeCardStyle:       r.theme_card_style ?? 'default',
    requireScoreFinalization: r.require_score_finalization ?? false,
    onboardingCompletedAt: r.onboarding_completed_at ?? null,
    enabledAddons:        r.enabled_addons ?? [],
    contactEmail:          r.contact_email ?? null,
    accountKind:           r.account_kind ?? 'organization',
    teamWorkspaceStatus:   r.team_workspace_status ?? null,
    // A preview club (Track P) is never listed, whatever is stored.
    isDiscoverable:        (r.is_discoverable ?? true) && r.is_preview !== true,
    isPreview:             r.is_preview === true,
    privacyPolicyUrl:      r.privacy_policy_url ?? null,
    // Club Shared Book (mig 227). Absent column / null → FALSE, never "on": the gate must
    // fail closed while the migration is unapplied, not open a cross-team read by accident.
    clubBookSharingEnabled: r.club_book_sharing_enabled === true,
    // When birthdays count from (mig 349). An absent column reads as '{}' — every sport on January 1.
    birthdayCutoffs: storedCutoffs(r.birthday_cutoffs),
    // The club checked its age list (mig 596). An absent column reads as not checked: nothing changes until it is.
    ageGroupsCheckedAt: r.age_groups_checked_at ?? null,
    // Who the club lists as a coach (mig 352). An absent column reads as the default — each coach decides.
    coachNamesPolicy: sanitizeCoachNamesPolicy(r.coach_names_policy),
    tournamentLookPolicy: sanitizeTournamentLookPolicy(r.tournament_look_policy),
    // The club's clock (mig 674). An absent or unknown value reads as Eastern: a page never fails over a clock.
    timeZone: orgTimeZone(r.time_zone ? { timeZone: r.time_zone } : null),
  };
}

function mapMember(r: any): OrganizationMember {
  return {
    id:             r.id,
    organizationId: r.organization_id,
    userId:         r.user_id,
    role:           r.role,
    invitedAt:      r.invited_at,
    acceptedAt:     r.accepted_at ?? undefined,
  };
}

function mapTournament(r: any): Tournament {
  const status: TournamentStatus = r.status ?? (r.is_active ? 'active' : 'completed');
  return {
    id:             r.id,
    organizationId: r.organization_id ?? undefined,
    year:           r.year,
    name:           r.name,
    slug:           r.slug ?? '',
    sport:          r.sport ?? DEFAULT_SPORT,
    status,
    isActive:       status === 'active',
    startDate:      r.start_date ?? undefined,
    endDate:        r.end_date ?? undefined,
    contactEmail:   r.contact_email ?? undefined,
    feeScheduleMode:          (r.fee_schedule_mode === 'division' ? 'division' : 'tournament'),
    depositAmount:            r.deposit_amount != null ? Number(r.deposit_amount) : null,
    depositDueDate:           r.deposit_due_date ?? null,
    totalFeeAmount:           r.total_fee_amount != null ? Number(r.total_fee_amount) : null,
    totalFeeDueDate:          r.total_fee_due_date ?? null,
    logoUrl:                  r.logo_url ?? null,
    logoAspect:               r.logo_aspect ?? null,
    themePreset:              r.theme_preset ?? null,
    themePrimary:             r.theme_primary ?? null,
    themeAccent:              r.theme_accent ?? null,
    themeFont:                r.theme_font ?? null,
    publicHiddenPages:        Array.isArray(r.public_hidden_pages) ? r.public_hidden_pages : [],
    coachNamesShowOnPublic:   r.coach_names_show_on_public === true,
    listInDirectory:          r.list_in_directory === true,
    directoryProvince:        r.directory_province ?? null,
    championsCrownedAt:       r.champions_crowned_at ?? null,
    requireScoreFinalization: r.require_score_finalization ?? null,
    settings:                 (r.settings && typeof r.settings === 'object') ? r.settings : {},
  };
}

/**
 * Resolve the contact email to show for a tournament, honoring the per-audience
 * visibility toggles (migration 120). The contact reaches two audiences:
 *   - `'public'` → public (anonymous) tournament pages, gated by `contact_show_on_public`
 *   - `'coach'`  → registered coaches (coach-facing emails + the Coaches Portal),
 *                  gated by `contact_show_to_coaches`
 *
 * Returns null when the organizer has hidden the contact from that audience — the caller
 * must NOT fall back to its own org email in that case, or the toggle would be a no-op.
 * When shown, the selected contact member's email is preferred (resolved via auth.users),
 * then the legacy `tournaments.contact_email`, then the audience-appropriate `orgFallbackEmail`
 * the caller supplies (org public contact for `'public'`; org owner for `'coach'`).
 */
export async function resolveTournamentContactEmail(
  tournamentId: string,
  orgFallbackEmail: string | null,
  audience: 'public' | 'coach',
): Promise<string | null> {
  const t = await readTournamentContactChain(tournamentId);
  if (!t) return orgFallbackEmail ?? null;
  // Hidden from this audience → suppress entirely (including the org fallback).
  const visible = audience === 'public' ? t.showOnPublic : t.showToCoaches;
  if (!visible) return null;
  return t.memberEmail || t.typedEmail || orgFallbackEmail || null;
}

/**
 * The raw links of a tournament's contact, read once: the two audience switches, the chosen contact member's login
 * email, and the legacy typed `contact_email`. Null when there is no such tournament. `resolveTournamentContactEmail`
 * composes them as it always has; the tournament emails' Reply-To (lib/club-email-context.ts) composes the same links
 * with each one shape-checked, so the event settings' reply line and the emails read one chain. `strict` throws on a
 * read error instead of answering "no tournament".
 */
export async function readTournamentContactChain(tournamentId: string, { strict = false } = {}): Promise<{
  showToCoaches: boolean; showOnPublic: boolean; memberEmail: string | null; typedEmail: string | null;
} | null> {
  const { data: t, error } = await supabaseAdmin
    .from('tournaments')
    .select('default_contact_member_id, contact_email, contact_show_on_public, contact_show_to_coaches')
    .eq('id', tournamentId)
    .maybeSingle();
  if (error && strict) throw new Error(`Couldn't read the tournament's contact: ${error.message}`);
  if (!t) return null;

  let memberEmail: string | null = null;
  if (t.default_contact_member_id) {
    const { data: member, error: memberError } = await supabaseAdmin
      .from('organization_members')
      .select('user_id')
      .eq('id', t.default_contact_member_id)
      .maybeSingle();
    if (memberError && strict) throw new Error(`Couldn't read the tournament's contact member: ${memberError.message}`);
    if (member?.user_id) {
      const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(member.user_id);
      if (userError && strict) throw new Error(`Couldn't read the contact member's email: ${userError.message}`);
      memberEmail = user?.user?.email ?? null;
    }
  }
  return {
    // Absent (legacy rows) means visible, matching the column default.
    showToCoaches: t.contact_show_to_coaches !== false,
    showOnPublic: t.contact_show_on_public !== false,
    memberEmail,
    typedEmail: t.contact_email ?? null,
  };
}

function mapArchive(r: any): TournamentArchive {
  return {
    id:              r.id,
    tournamentId:    r.tournament_id ?? null,
    orgId:           r.org_id,
    tournamentName:  r.tournament_name,
    season:          r.season,
    division:        r.division ?? undefined,
    finalSnapshot:   r.final_snapshot,
    champions:       r.champions ?? null, // mig 618's CHECK keeps it an array or NULL
    winnerTeamId:    r.winner_team_id ?? undefined,
    winnerTeamName:  r.winner_team_name ?? undefined,
    runnerUpName:    r.runner_up_name ?? undefined,
    totalTeams:      r.total_teams ?? undefined,
    totalGames:      r.total_games ?? undefined,
    integrityHash:   r.integrity_hash,
    sealedAt:        r.sealed_at,
    sealedBy:        r.sealed_by ?? undefined,
    takenOffSiteAt:  r.taken_off_site_at ?? null,
  };
}

// ── Tournament Archives ───────────────────────────────────────────────────────

export async function getArchiveById(id: string): Promise<TournamentArchive | null> {
  // readClient(): on the server it is the service role. The bare anon
  // client holds no privilege on tournament_archives (migration 310), so reading through it
  // 404'd every archive page — the caller checks the archive belongs to the org in the URL, and that the club has not
  // taken it off its site (isOnClubSite, lib/sealed-record-public.ts). The only reader of a whole record; a club-wide
  // list reads through lib/club-archives.ts, which applies both rules (the unfiltered getArchivesByOrg was removed, Phase E).
  const { data, error } = await readClient()
    .from('tournament_archives')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) {
    if (error) console.error('getArchiveById error', error);
    return null;
  }
  return mapArchive(data);
}

// ── Accounting Module ─────────────────────────────────────────────────────────

export async function getOrgLedger(orgId: string): Promise<AccountingLedger | null> {
  // J4-020: the General ledger is the singular (org,'org',NULL) row. Migration 127 dedupes
  // strays and a partial unique index keeps it singular, but DON'T use `.maybeSingle()` here —
  // it throws on >1 row and the old code swallowed that to null, which made getOrCreateOrgLedger
  // insert ANOTHER General on every call (the corruption snowball). Order by created_at and take
  // the oldest (the canonical one the migration merges into) so a transient duplicate can never
  // re-trigger create-on-read.
  const { data } = await supabaseAdmin
    .from('accounting_ledgers')
    .select('*')
    .eq('org_id', orgId)
    .eq('entity_type', 'org')
    .is('entity_id', null)
    .order('created_at', { ascending: true })
    .limit(1);
  return data && data.length ? mapLedger(data[0]) : null;
}

/**
 * The club's General ledger, made ONCE (Club Tier Stage 3a, C14). Two first-ever requests used to race
 * here: both found nothing, both inserted, mig 127's partial unique index refused the loser, and the
 * loser crashed on a null. `club_general_ledger` (mig 315) inserts with ON CONFLICT DO NOTHING and
 * re-reads the winner, in the database, and names the book from the organization's own row.
 */
export async function getOrCreateOrgLedger(orgId: string): Promise<AccountingLedger> {
  const existing = await getOrgLedger(orgId);
  if (existing) return existing;
  const { data: id, error } = await supabaseAdmin.rpc('club_general_ledger', { p_org: orgId });
  if (error) throw error;
  const made = await getLedgerById(id as string, orgId);
  if (!made) throw new Error('The General ledger could not be read after it was made');
  return made;
}

export async function getOrgAllLedgers(orgId: string): Promise<AccountingLedger[]> {
  const { data } = await supabaseAdmin
    .from('accounting_ledgers')
    .select('*')
    .eq('org_id', orgId)
    .eq('is_archived', false)
    .order('created_at', { ascending: true });
  return (data ?? []).map(mapLedger);
}

export async function getLedgerById(ledgerId: string, orgId: string): Promise<AccountingLedger | null> {
  const { data } = await supabaseAdmin
    .from('accounting_ledgers')
    .select('*')
    .eq('id', ledgerId)
    .eq('org_id', orgId)
    .maybeSingle();
  return data ? mapLedger(data) : null;
}

/**
 * A team's ledger, made once. The get-or-create lives in the database (`club_team_ledger`, mig 315 —
 * ON CONFLICT on UNIQUE(org_id, entity_type, entity_id), the same step the club's money moves use), so
 * two first-ever writes cannot race. The book takes the team's own name from its row.
 */
export async function getOrCreateRepTeamLedger(
  orgId: string,
  teamId: string,
): Promise<AccountingLedger> {
  const { data: id, error } = await supabaseAdmin.rpc('club_team_ledger', { p_org: orgId, p_team: teamId });
  if (error) throw error;
  const ledger = await getLedgerById(id as string, orgId);
  if (!ledger) throw new Error('The team ledger could not be read after it was made');
  return ledger;
}

export async function getLedgerEntries(
  ledgerId: string,
  opts: { status?: AccountingEntryStatus; limit?: number; offset?: number } = {}
): Promise<AccountingEntry[]> {
  let q = supabaseAdmin
    .from('accounting_entries')
    .select('*')
    .eq('ledger_id', ledgerId)
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (opts.status) q = q.eq('status', opts.status);
  if (opts.limit)  q = q.limit(opts.limit);
  if (opts.offset) q = q.range(opts.offset, opts.offset + (opts.limit ?? 50) - 1);
  const { data } = await q;
  return (data ?? []).map(mapEntry);
}

export async function createEntry(
  ledgerId: string,
  input: Pick<AccountingEntry, 'entryDate' | 'description' | 'amount' | 'entryType' | 'status' | 'category'> &
    Partial<Pick<AccountingEntry, 'paymentMethod' | 'payeeId' | 'payeePayer' | 'notes' | 'budgetCategoryId' | 'budgetItemId'>>,
  createdBy: string
): Promise<AccountingEntry> {
  const { data, error } = await supabaseAdmin
    .from('accounting_entries')
    .insert({
      ledger_id:      ledgerId,
      entry_date:     input.entryDate,
      description:    input.description,
      amount:         input.amount,
      entry_type:     input.entryType,
      status:         input.status,
      category:       input.category ?? null,
      budget_category_id: input.budgetCategoryId ?? null,
      budget_item_id:     input.budgetItemId ?? null,
      payment_method: input.paymentMethod ?? null,
      payee_id:       input.payeeId ?? null,
      payee_payer:    input.payeePayer ?? null,
      notes:          input.notes ?? null,
      created_by:     createdBy,
    })
    .select()
    .single();
  /* ⚠ IT THROWS ON FAILURE (Club Tier Stage 3b; found by 3a's review, "createEntry ignores its insert
     error"). A refused insert used to reach mapEntry(null) and crash on a property read, far from the
     cause; the caller now gets the database's own error. */
  if (error) throw error;
  return mapEntry(data!);
}

/**
 * ⚠ IT THROWS ON FAILURE, and it did not until 2026-08-16 (/review, correctness + data lenses).
 *
 * `voidEntry` below has checked its error since the day a silent void let a receipt be deleted
 * while its income entry stayed posted. This function is the same hazard in the other direction
 * and was missed: it never even destructured `{ error }`, so a failed update returned as though it
 * had succeeded. `updateRepTeamMoneyIn` (mig 243) is the first caller to PROMISE the consistency
 * this could not deliver — a coach correcting $2,400 to $2,000 would have had the record move and
 * the ledger entry stay, permanently, with a green save and nothing logged.
 */
export async function updateEntry(
  entryId: string,
  ledgerId: string,
  input: Partial<Pick<AccountingEntry, 'entryDate' | 'description' | 'amount' | 'entryType' | 'status' | 'category' | 'budgetCategoryId' | 'budgetItemId' | 'paymentMethod' | 'payeeId' | 'payeePayer' | 'notes'>>
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('accounting_entries')
    .update({
      ...(input.entryDate     !== undefined && { entry_date:      input.entryDate }),
      ...(input.description   !== undefined && { description:     input.description }),
      ...(input.amount        !== undefined && { amount:          input.amount }),
      ...(input.entryType     !== undefined && { entry_type:      input.entryType }),
      ...(input.status        !== undefined && { status:          input.status }),
      ...(input.category      !== undefined && { category:        input.category }),
      ...(input.budgetCategoryId !== undefined && { budget_category_id: input.budgetCategoryId }),
      ...(input.budgetItemId  !== undefined && { budget_item_id:  input.budgetItemId }),
      ...(input.paymentMethod !== undefined && { payment_method:  input.paymentMethod }),
      ...(input.payeeId       !== undefined && { payee_id:        input.payeeId }),
      ...(input.payeePayer    !== undefined && { payee_payer:     input.payeePayer }),
      ...(input.notes         !== undefined && { notes:           input.notes }),
      updated_at: new Date().toISOString(),
    })
    .eq('id', entryId)
    .eq('ledger_id', ledgerId);
  if (error) throw error;
}

export async function voidEntry(
  entryId: string,
  ledgerId: string,
  /** Who voided it and why (mig 315). The club's ledger window records both; the coach paths that
   *  void their own derived lines pass nothing, as before. */
  record: { reason?: string | null; by?: string | null } = {},
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from('accounting_entries')
    .update({
      status: 'void',
      updated_at: now,
      voided_at: now,
      ...(record.by ? { voided_by: record.by } : {}),
      ...(record.reason ? { void_reason: record.reason } : {}),
    })
    .eq('id', entryId)
    .eq('ledger_id', ledgerId);
  // A silently-failed void let its caller proceed as if the books were corrected — the delete
  // that follows in the payment-removal path would then erase the receipt while the income
  // entry stayed posted (review 2026-08-13).
  if (error) throw error;
}

/**
 * A set of books' figures, from ONE SQL aggregate (Club Tier Stage 3b, C14 — `club_book_totals`,
 * mig 317; it replaces the page-by-page walk 3a kept on purpose for 3b). Every row counts, with no
 * 1,000-row cap and no page loop. ⚠ `balance` IS ALL-TIME, whatever window the other figures were
 * asked for — one scope for a book's Balance on every screen. It is `bookBalance`'s definition
 * (lib/club-money-figures.ts: posted in − posted out; pending and void move nothing), summed in SQL;
 * `check:club-money-atomicity` holds the SQL sum to a naive walk of the same rows on the database.
 */
export interface BookTotalsRow {
  postedIn: number; postedOut: number; income: number; expense: number; pendingIn: number; pendingOut: number;
  /** All-time, whatever the window. */
  balance: number;
}

/** `club_book_totals` (mig 317) for a set of books — the ONE mapper of its row. A book with no lines reads zeros. */
export async function getBookTotals(
  ledgerIds: readonly string[], from: string | null = null, to: string | null = null,
): Promise<Map<string, BookTotalsRow>> {
  if (ledgerIds.length === 0) return new Map();
  const { data, error } = await supabaseAdmin.rpc('club_book_totals', { p_ledgers: ledgerIds, p_from: from, p_to: to });
  if (error) throw error;
  return new Map(((data ?? []) as Record<string, unknown>[]).map(r => [r.ledger_id as string, {
    postedIn: Number(r.posted_in), postedOut: Number(r.posted_out), income: Number(r.income), expense: Number(r.expense),
    pendingIn: Number(r.pending_in), pendingOut: Number(r.pending_out), balance: Number(r.balance),
  }]));
}

const NO_TOTALS: BookTotalsRow = { postedIn: 0, postedOut: 0, income: 0, expense: 0, pendingIn: 0, pendingOut: 0, balance: 0 };

export async function getLedgerSummaries(
  ledgers: readonly AccountingLedger[],
  opts: { from?: string; to?: string } = {}
): Promise<LedgerSummary[]> {
  const totals = await getBookTotals(ledgers.map(l => l.id), opts.from ?? null, opts.to ?? null);
  return ledgers.map(ledger => {
    const t = totals.get(ledger.id) ?? NO_TOTALS;
    return {
      ledger,
      postedIncome:    t.postedIn,
      postedExpenses:  t.postedOut,
      pendingIncome:   t.pendingIn,
      pendingExpenses: t.pendingOut,
      netPosted:       toDollars(toCents(t.postedIn) - toCents(t.postedOut)),
      incomeOnly:      t.income,
      expensesOnly:    t.expense,
      balance:         t.balance,
    };
  });
}

/** The books the CLUB owns — Club, Tournament and House league kinds, never a team's (`CLUB_OWNED_BOOK_KINDS`).
 *  The one read of "the club's books": the year's report, the Ledger's category list and a word merge. */
export async function getClubOwnedLedgers(orgId: string): Promise<Array<{ id: string; name: string; entityType: string; entityId: string | null }>> {
  const { data, error } = await supabaseAdmin
    .from('accounting_ledgers').select('id, name, entity_type, entity_id, created_at')
    .eq('org_id', orgId).in('entity_type', [...CLUB_OWNED_BOOK_KINDS]).order('created_at');
  if (error) throw error;
  return (data ?? []).map(l => ({ id: l.id as string, name: l.name as string, entityType: l.entity_type as string, entityId: l.entity_id as string | null }));
}

/** One book's figures — the set's read for a set of one. */
export async function getLedgerSummary(
  ledger: AccountingLedger,
  opts: { from?: string; to?: string } = {}
): Promise<LedgerSummary> {
  return (await getLedgerSummaries([ledger], opts))[0];
}

function mapLedger(row: any): AccountingLedger {
  return {
    id:         row.id,
    orgId:      row.org_id,
    entityType: row.entity_type,
    entityId:   row.entity_id ?? null,
    name:       row.name,
    currency:   row.currency,
    isArchived: row.is_archived,
    createdAt:  row.created_at,
  };
}

function mapEntry(row: any): AccountingEntry {
  return {
    id:             row.id,
    ledgerId:       row.ledger_id,
    entryDate:      row.entry_date,
    description:    row.description,
    amount:         Number(row.amount),
    entryType:      row.entry_type,
    status:         row.status,
    category:       row.category ?? null,
    budgetCategoryId: row.budget_category_id ?? null,
    budgetItemId:   row.budget_item_id ?? null,
    linkedEntryId:  row.linked_entry_id ?? null,
    sourceModule:   row.source_module ?? null,
    sourceEntityId: row.source_entity_id ?? null,
    paymentMethod:  row.payment_method ?? null,
    payeeId:        row.payee_id ?? null,
    payeePayer:     row.payee_payer ?? null,
    notes:          row.notes ?? null,
    createdBy:      row.created_by,
    createdAt:      row.created_at,
    updatedAt:      row.updated_at,
  };
}

// ── House League Module ───────────────────────────────────────────────────────

// ─── Input shapes ─────────────────────────────────────────────────────────────

export interface LeagueSeasonInput {
  name: string;
  slug: string;
  sport?: string;
  description?: string | null;
  registrationFee?: number | null;
  autoGenerateFees?: boolean;
  autoApproveUnderCapacity?: boolean;
  autoPromoteWaitlist?: boolean;
  registrationOpenAt?: string | null;
  registrationCloseAt?: string | null;
  seasonStartDate?: string | null;
  seasonEndDate?: string | null;
  waiverText?: string | null;
  earlyBirdUntil?: string | null;
  howToPay?: string | null;
  askEmailConsent?: boolean;
  /** Board Ready Stage 1 (mig 461): 0 · 1 · 2. */
  friendRequestsMax?: number;
  /** 9b·8: owing turns amber after this many days from acceptance (mig 368). */
  owingAmberDays?: number;
}

export interface LeagueTeamInput {
  name: string;
  color?: string | null;
  coachName?: string | null;
  sortOrder?: number;
}

export interface LeagueGameInput {
  orgId: string;
  seasonId: string;
  divisionId: string;
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt?: string | null;
  endsAt?: string | null;
  /** Set together via resolveLeagueVenueSelection — never write a facility without its venue. */
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  /** The part it keeps on its field (a hand edit's `keptPart`); absent = kept as stored, and 0 on a new game. */
  sectionMask?: number;
  location?: string | null;
  notes?: string | null;
  /** The division game time it sits on (9d-2b, `lib/league-game-place.ts`); null off it. */
  slotUseId?: string | null;
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function mapLeagueSeason(row: any): LeagueSeason {
  return {
    id:                        row.id,
    orgId:                     row.org_id,
    name:                      row.name,
    slug:                      row.slug,
    sport:                     row.sport,
    status:                    row.status,
    description:               row.description ?? null,
    registrationFee:           row.registration_fee != null ? Number(row.registration_fee) : null,
    autoGenerateFees:          row.auto_generate_fees,
    autoApproveUnderCapacity:  row.auto_approve_under_capacity,
    autoPromoteWaitlist:       row.auto_promote_waitlist,
    registrationOpenAt:        row.registration_open_at ?? null,
    registrationCloseAt:       row.registration_close_at ?? null,
    registrationClosedAt:      row.registration_closed_at ?? null,
    registrationOpenedAt:      row.registration_opened_at ?? null,
    seasonStartDate:           row.season_start_date ?? null,
    seasonEndDate:             row.season_end_date ?? null,
    waiverText:                row.waiver_text ?? null,
    earlyBirdUntil:            row.early_bird_until ?? null,
    howToPay:                  row.how_to_pay ?? null,
    askEmailConsent:           row.ask_email_consent ?? true,
    friendRequestsMax:         row.friend_requests_max ?? 2,
    owingAmberDays:            row.owing_amber_days ?? 14,
    twiceInADayAllowed:        row.twice_in_a_day_allowed ?? false,
    homeAwayTolerance:         row.home_away_tolerance ?? 1,
    startedFrom:               row.started_from ?? null,
    posterChoices:             row.poster_choices ?? null,
    createdAt:                 row.created_at,
    updatedAt:                 row.updated_at,
  };
}

function mapLeagueDivision(row: any): LeagueDivision {
  return {
    id:        row.id,
    seasonId:  row.season_id,
    name:      row.name,
    capacity:  row.capacity ?? null,
    sortOrder: row.sort_order,
    bornFromYear: row.born_from_year ?? null,
    bornToYear:   row.born_to_year ?? null,
    price:        row.price != null ? Number(row.price) : null,
    earlyPrice:   row.early_price != null ? Number(row.early_price) : null,
    note:         row.note ?? null,
    teamsPublishedAt:    row.teams_published_at ?? null,
    schedulePublishedAt: row.schedule_published_at ?? null,
    gamesPerTeam:        row.games_per_team ?? null,
    gameMinutes:         row.game_minutes ?? null,
    showStandings:       row.show_standings !== false,
    createdAt: row.created_at,
  };
}

function mapLeagueTeam(row: any): LeagueTeam {
  return {
    id:         row.id,
    seasonId:   row.season_id,
    divisionId: row.division_id,
    name:       row.name,
    color:      row.color ?? null,
    coachName:  row.coach_name ?? null,
    sortOrder:  row.sort_order,
    createdAt:  row.created_at,
  };
}

/** A league_registrations row as the app reads it — the ONE mapper (the registrations routes import it; 9b-2). */
export function mapLeagueRegistration(row: any): LeagueRegistration {
  return {
    id:                  row.id,
    seasonId:            row.season_id,
    divisionId:          row.division_id ?? null,
    playerFirstName:     row.player_first_name,
    playerLastName:      row.player_last_name,
    playerDateOfBirth:   row.player_date_of_birth ?? null,
    playerJerseyPref:    row.player_jersey_pref ?? null,
    playerPositionPref:  row.player_position_pref ?? null,
    playerNotes:         row.player_notes ?? null,
    guardianFirstName:   row.guardian_first_name,
    guardianLastName:    row.guardian_last_name,
    guardianEmail:       row.guardian_email,
    guardianEmail2:      row.guardian_email_2 ?? null,
    guardianPhone:       row.guardian_phone ?? null,
    status:              row.status,
    waitlistPosition:    row.waitlist_position ?? null,
    teamId:              row.team_id ?? null,
    registrationFeePaid: row.registration_fee_paid,
    feeEntryId:          row.fee_entry_id ?? null,
    adminNotes:          row.admin_notes ?? null,
    source:              row.source,
    waiverAcceptedAt:    row.waiver_accepted_at ?? null,
    signupRef:           row.signup_ref ?? null,
    signupPosition:      row.signup_position ?? null,
    feeAmount:           row.fee_amount != null ? Number(row.fee_amount) : null,
    acceptedAt:          row.accepted_at ?? null,
    endedAt:             row.ended_at ?? null,
    spotReleased:        row.spot_released ?? false,
    endMoney:            row.end_money ?? null,
    endMoneyReason:      row.end_money_reason ?? null,
    withdrawRequestedAt: row.withdraw_requested_at ?? null,
    withdrawRequestNote: row.withdraw_request_note ?? null,
    payLinkSentAt:       row.pay_link_sent_at ?? null,
    linkReplacedAt:      row.link_replaced_at ?? null,
    registeredAt:        row.registered_at,
    updatedAt:           row.updated_at,
  };
}

function mapLeagueGame(row: any): LeagueGame {
  return {
    id:          row.id,
    seasonId:    row.season_id,
    divisionId:  row.division_id,
    homeTeamId:  row.home_team_id,
    awayTeamId:  row.away_team_id,
    scheduledAt: row.scheduled_at ?? null,
    endsAt:      row.ends_at ?? null,
    orgVenueId:         row.org_venue_id ?? null,
    orgVenueFacilityId: row.org_venue_facility_id ?? null,
    ...maskProp(row.section_mask),
    location:    row.location ?? null,
    homeScore:   row.home_score ?? null,
    awayScore:   row.away_score ?? null,
    status:      row.status,
    notes:       row.notes ?? null,
    slotUseId:   row.slot_use_id ?? null,
    movedFrom:   row.moved_from ?? null,
    createdAt:   row.created_at,
    updatedAt:   row.updated_at,
  };
}

// ─── Season helpers ───────────────────────────────────────────────────────────

/** `strict`: a failed read THROWS instead of reading as none (an all-or-nothing reader: the club home's games read). */
export async function getLeagueSeasons(orgId: string, options: { strict?: boolean } = {}): Promise<LeagueSeason[]> {
  const { data, error } = await supabaseAdmin
    .from('league_seasons')
    .select('*')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });
  if (options.strict && error) throw error;
  return (data ?? []).map(mapLeagueSeason);
}

export async function getLeagueSeasonBySlug(orgId: string, slug: string): Promise<LeagueSeason | null> {
  const { data } = await supabaseAdmin
    .from('league_seasons')
    .select('*')
    .eq('org_id', orgId)
    .eq('slug', slug)
    .maybeSingle();
  return data ? mapLeagueSeason(data) : null;
}

export async function getLeagueSeasonById(seasonId: string, orgId: string): Promise<LeagueSeason | null> {
  const { data } = await supabaseAdmin
    .from('league_seasons')
    .select('*')
    .eq('id', seasonId)
    .eq('org_id', orgId)
    .maybeSingle();
  return data ? mapLeagueSeason(data) : null;
}

export async function updateLeagueSeason(
  seasonId: string,
  orgId: string,
  input: Partial<LeagueSeasonInput> & { status?: LeagueSeasonStatus; registrationClosedAt?: string | null; registrationOpenedAt?: string }
): Promise<void> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.name                      !== undefined) patch.name                        = input.name;
  if (input.slug                      !== undefined) patch.slug                        = input.slug;
  if (input.sport                     !== undefined) patch.sport                       = input.sport;
  if (input.description               !== undefined) patch.description                 = input.description;
  if (input.registrationFee           !== undefined) patch.registration_fee            = input.registrationFee;
  if (input.autoGenerateFees          !== undefined) patch.auto_generate_fees          = input.autoGenerateFees;
  if (input.autoApproveUnderCapacity  !== undefined) patch.auto_approve_under_capacity = input.autoApproveUnderCapacity;
  if (input.autoPromoteWaitlist       !== undefined) patch.auto_promote_waitlist       = input.autoPromoteWaitlist;
  if (input.registrationOpenAt        !== undefined) patch.registration_open_at        = input.registrationOpenAt;
  if (input.registrationCloseAt       !== undefined) patch.registration_close_at       = input.registrationCloseAt;
  if (input.seasonStartDate           !== undefined) patch.season_start_date           = input.seasonStartDate;
  if (input.seasonEndDate             !== undefined) patch.season_end_date             = input.seasonEndDate;
  if (input.waiverText                !== undefined) patch.waiver_text                 = input.waiverText;
  if (input.earlyBirdUntil            !== undefined) patch.early_bird_until            = input.earlyBirdUntil;
  if (input.howToPay                  !== undefined) patch.how_to_pay                  = input.howToPay;
  if (input.askEmailConsent           !== undefined) patch.ask_email_consent           = input.askEmailConsent;
  if (input.friendRequestsMax         !== undefined) patch.friend_requests_max         = input.friendRequestsMax;
  if (input.owingAmberDays            !== undefined) patch.owing_amber_days            = input.owingAmberDays;
  if (input.registrationClosedAt      !== undefined) patch.registration_closed_at      = input.registrationClosedAt;
  if (input.registrationOpenedAt      !== undefined) patch.registration_opened_at      = input.registrationOpenedAt;
  if (input.status                    !== undefined) patch.status                      = input.status;
  // A failed write throws (Scheduling end to end S6·12 /review 2026-11-30): it used to be ignored, so the season's route
  // answered "done" for a season whose status never moved — after the finish had already ended its own time.
  const { error } = await supabaseAdmin
    .from('league_seasons')
    .update(patch)
    .eq('id', seasonId)
    .eq('org_id', orgId);
  if (error) throw error;
}

/**
 * What makes a season REAL, so it can no longer be deleted (owner, 2026-10-25: a shell may be deleted; once it is official it is
 * archived, never deleted). Families (registrations), teams, games, any email sent or notification logged, and MONEY: any entry
 * in the season's own book (a fee marked received lands there through a registration, but a treasurer can also post to a draft
 * season's book by hand). Setup alone — divisions, dates, the fee, practices — is not attachment: those go with the season, and
 * so does an EMPTY book (see deleteDraftLeagueSeason). A count query per table; callers ask only about a season that has not
 * opened registration, and only after proving the season is the caller's org's.
 */
export async function getLeagueSeasonAttachments(seasonId: string, orgId: string): Promise<{ registrations: number; teams: number; games: number; emails: number; money: number; any: boolean }> {
  const count = async (table: string) => {
    const { count: n, error } = await supabaseAdmin.from(table).select('id', { count: 'exact', head: true }).eq('season_id', seasonId);
    if (error) throw error;
    return n ?? 0;
  };
  // The season's book has no foreign key to the season (entity_id), so it is looked up and counted on its own.
  const moneyEntries = async () => {
    const book = await getLeagueSeasonLedger(orgId, seasonId);
    if (!book) return 0;
    const { count: n, error } = await supabaseAdmin.from('accounting_entries').select('id', { count: 'exact', head: true }).eq('ledger_id', book.id);
    if (error) throw error;
    return n ?? 0;
  };
  const [registrations, teams, games, emailLog, notificationLog, money] = await Promise.all([
    count('league_registrations'), count('league_teams'), count('league_games'),
    count('league_email_log'), count('league_notification_log'), moneyEntries(),
  ]);
  const emails = emailLog + notificationLog;
  return { registrations, teams, games, emails, money, any: registrations + teams + games + emails + money > 0 };
}

/**
 * Delete a season that has not opened registration. The status guard is IN the delete, so a season that opened between the
 * caller's check and this write is simply not deleted (returns false). Its divisions, practices and logs go with it (the
 * foreign keys cascade); the caller has already refused a season with families, teams, games, email or money entries.
 * ⚠ THE SEASON'S ACCOUNTING BOOK HAS NO FOREIGN KEY TO IT (entity_id), and opening the season's Money page creates that book even
 * on a draft, so deleting the season alone would leave an empty book pointing at nothing, listed in Accounting for good. The
 * (empty) book goes first: if it fails, nothing is deleted; if the season then turns out to have opened, the book is simply
 * re-made the next time its Money page is read. KNOWN WINDOW: the check and the delete are separate round trips, so a manual
 * registration, team, game or book entry added by a second admin in those milliseconds on a still-draft season goes with it.
 */
export async function deleteDraftLeagueSeason(seasonId: string, orgId: string): Promise<boolean> {
  const { error: bookError } = await supabaseAdmin
    .from('accounting_ledgers')
    .delete()
    .eq('org_id', orgId)
    .eq('entity_type', 'league_season')
    .eq('entity_id', seasonId);
  if (bookError) throw bookError;
  const { data, error } = await supabaseAdmin
    .from('league_seasons')
    .delete()
    .eq('id', seasonId)
    .eq('org_id', orgId)
    .eq('status', 'draft')
    .select('id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

// ─── Division helpers ─────────────────────────────────────────────────────────

/** `strict`: a failed read THROWS instead of reading as none (an all-or-nothing reader: the club home's games read). */
export async function getDivisionsForSeason(seasonId: string, options: { strict?: boolean } = {}): Promise<LeagueDivision[]> {
  const { data, error } = await supabaseAdmin
    .from('league_divisions')
    .select('*')
    .eq('season_id', seasonId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (options.strict && error) throw error;
  return (data ?? []).map(mapLeagueDivision);
}

export async function updateDivision(
  divisionId: string,
  input: Partial<{ name: string; capacity: number | null; sortOrder: number; bornFromYear: number | null; bornToYear: number | null;
    price: number | null; earlyPrice: number | null; note: string | null; showStandings: boolean }>
): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (input.showStandings !== undefined) patch.show_standings = input.showStandings;
  if (input.price      !== undefined) patch.price       = input.price;
  if (input.earlyPrice !== undefined) patch.early_price = input.earlyPrice;
  if (input.note       !== undefined) patch.note        = input.note;
  if (input.name      !== undefined) patch.name       = input.name;
  if (input.capacity  !== undefined) patch.capacity   = input.capacity;
  if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;
  if (input.bornFromYear !== undefined) patch.born_from_year = input.bornFromYear;
  if (input.bornToYear   !== undefined) patch.born_to_year   = input.bornToYear;
  const { error } = await supabaseAdmin.from('league_divisions').update(patch).eq('id', divisionId);
  if (error) throw error;
}

export async function deleteDivision(divisionId: string): Promise<void> {
  // Guard: caller must verify no active registrations before calling
  await supabaseAdmin.from('league_divisions').delete().eq('id', divisionId);
}

// ─── Team helpers ─────────────────────────────────────────────────────────────

/** `strict`: a failed read THROWS instead of reading as none (an all-or-nothing reader: the club home's games read). */
export async function getTeamsForSeason(seasonId: string, options: { strict?: boolean } = {}): Promise<LeagueTeam[]> {
  const { data, error } = await supabaseAdmin
    .from('league_teams')
    .select('*')
    .eq('season_id', seasonId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (options.strict && error) throw error;
  return (data ?? []).map(mapLeagueTeam);
}

export async function getTeamsForDivision(divisionId: string): Promise<LeagueTeam[]> {
  const { data } = await supabaseAdmin
    .from('league_teams')
    .select('*')
    .eq('division_id', divisionId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  return (data ?? []).map(mapLeagueTeam);
}

export async function createLeagueTeam(
  seasonId: string,
  divisionId: string,
  input: LeagueTeamInput
): Promise<LeagueTeam> {
  const { data } = await supabaseAdmin
    .from('league_teams')
    .insert({
      season_id:   seasonId,
      division_id: divisionId,
      name:        input.name,
      color:       input.color ?? null,
      coach_name:  input.coachName ?? null,
      sort_order:  input.sortOrder ?? 0,
    })
    .select()
    .single();
  return mapLeagueTeam(data!);
}

export async function updateLeagueTeam(teamId: string, input: Partial<LeagueTeamInput>): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (input.name      !== undefined) patch.name       = input.name;
  if (input.color     !== undefined) patch.color      = input.color;
  if (input.coachName !== undefined) patch.coach_name = input.coachName;
  if (input.sortOrder !== undefined) patch.sort_order = input.sortOrder;
  await supabaseAdmin.from('league_teams').update(patch).eq('id', teamId);
}

export async function deleteLeagueTeam(teamId: string): Promise<void> {
  // Guard: caller must verify no assigned players before calling
  await supabaseAdmin.from('league_teams').delete().eq('id', teamId);
}

// ─── League email log ─────────────────────────────────────────────────────────

export interface LeagueEmailLogEntry {
  id: string;
  orgId: string;
  seasonId: string;
  sentBy: string;
  sentAt: string;
  subject: string;
  scope: string;
  audience: string;
  countSent: number;
  countSkipped: number;
}

// ⚖ READ-ONLY since Club Tier Stage 9d-1 (owner 9d1·3, 2026-10-26): a season emails its families through the club's
// engine (lib/families-email.ts), so nothing writes league_email_log again. Its rows are read only for the season
// history's "Earlier emails · counted per child" (lib/families-emails-log.ts).
export async function getLeagueEmailLog(seasonId: string): Promise<LeagueEmailLogEntry[]> {
  const { data, error } = await supabaseAdmin
    .from('league_email_log')
    .select('*')
    .eq('season_id', seasonId)
    .order('sent_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map(row => ({
    id:           row.id,
    orgId:        row.org_id,
    seasonId:     row.season_id,
    sentBy:       row.sent_by,
    sentAt:       row.sent_at,
    subject:      row.subject,
    scope:        row.scope,
    audience:     row.audience,
    countSent:    row.count_sent,
    countSkipped: row.count_skipped,
  }));
}

// ─── Registration helpers ─────────────────────────────────────────────────────

export async function getRegistrationsForSeason(
  seasonId: string,
  opts: { status?: LeagueRegistrationStatus } = {}
): Promise<LeagueRegistration[]> {
  let q = supabaseAdmin
    .from('league_registrations')
    .select('*')
    .eq('season_id', seasonId)
    .order('registered_at', { ascending: false });
  if (opts.status) q = q.eq('status', opts.status);
  const { data } = await q;
  return (data ?? []).map(mapLeagueRegistration);
}

// ─── Game helpers ─────────────────────────────────────────────────────────────

export async function getGamesForDivision(divisionId: string): Promise<LeagueGame[]> {
  const { data } = await supabaseAdmin
    .from('league_games')
    .select('*')
    .eq('division_id', divisionId)
    .order('scheduled_at', { ascending: true });
  return (data ?? []).map(mapLeagueGame);
}

/**
 * Every game in a season, cancelled and postponed included (House League 9d-2a, defect C6-04): the public schedule shows
 * a cancelled game struck and a postponed one in words. It replaced `getGamesForSeason`, whose only caller was that page
 * and which dropped `cancelled` — so a cancelled game vanished and a postponed one read as on.
 * ⚠ A failed read THROWS: an empty list would tell families the season has no games.
 */
export async function getSeasonGamesEveryStatus(seasonId: string): Promise<LeagueGame[]> {
  // Paged: one read stops at the service's 1,000-row cap without an error, and a long season's LAST games would vanish.
  const rows = await fetchAll<Record<string, unknown>>((from, to) => supabaseAdmin
    .from('league_games')
    .select('*')
    .eq('season_id', seasonId)
    .order('scheduled_at', { ascending: true })
    .order('id', { ascending: true })
    .range(from, to));
  return rows.map(mapLeagueGame);
}

/**
 * A season's games, every status, whose start — or whose `moved_from`, the day families last heard (mig 409, kept by
 * the database on every re-date, sent or not) — falls in [fromIso, toIso) (Club Website Stage 1, the "today" read). Two
 * reads, merged by id. ⚠ Not a public read on its own: `publicSeasonGamesBetween` (lib/league-game-changes-server.ts)
 * applies the public rule and the as-last-sent view. Paged.
 */
export async function getSeasonGamesBetween(seasonId: string, fromIso: string, toIso: string): Promise<LeagueGame[]> {
  const read = (column: 'scheduled_at' | 'moved_from') => fetchAll<Record<string, unknown>>((from, to) => supabaseAdmin
    .from('league_games')
    .select('*')
    .eq('season_id', seasonId)
    .gte(column, fromIso)
    .lt(column, toIso)
    .order('id', { ascending: true })
    .range(from, to));
  const [starting, movedFrom] = await Promise.all([read('scheduled_at'), read('moved_from')]);
  const byId = new Map([...starting, ...movedFrom].map(r => [r.id as string, r]));
  return [...byId.values()].map(mapLeagueGame);
}

/**
 * Every club venue's and facility's name, a closed venue's too — a game played at a venue the club has since closed was
 * still played there, so the record keeps naming it. Throws on a failed read.
 */
export async function getOrgPlaceNames(orgId: string): Promise<{
  venues: Map<string, { name: string; address: string | null }>;
  facilities: Map<string, string>;
  /** How each field splits (Club schedules Stage 2, mig 541): a booking's part in words. A field absent here is whole. */
  sections: Map<string, FieldSections>;
}> {
  const { data, error } = await supabaseAdmin
    .from('org_venues')
    .select('id, name, address, org_venue_facilities(id, name, sections)')
    .eq('org_id', orgId);
  if (error) throw error;
  const venues = new Map<string, { name: string; address: string | null }>();
  const facilities = new Map<string, string>();
  const sections = new Map<string, FieldSections>();
  for (const v of (data ?? []) as { id: string; name: string; address: string | null; org_venue_facilities: { id: string; name: string; sections: number | null }[] | null }[]) {
    venues.set(v.id, { name: v.name, address: v.address ?? null });
    for (const f of v.org_venue_facilities ?? []) {
      facilities.set(f.id, f.name);
      if (sectionsOf(f.sections) !== 1) sections.set(f.id, sectionsOf(f.sections));
    }
  }
  return { venues, facilities, sections };
}

// ─── League practices ─────────────────────────────────────────────────────────

function mapLeaguePractice(row: Record<string, unknown>): LeaguePractice {
  return {
    id:                row.id as string,
    seasonId:          row.season_id as string,
    divisionId:        row.division_id as string | null,
    teamId:            row.team_id as string,
    scheduledAt:       row.scheduled_at as string | null,
    endsAt:            row.ends_at as string | null,
    orgVenueId:         (row.org_venue_id as string | null) ?? null,
    orgVenueFacilityId: (row.org_venue_facility_id as string | null) ?? null,
    ...maskProp(row.section_mask as number | null | undefined),
    location:          row.location as string | null,
    notes:             row.notes as string | null,
    status:            row.status as LeaguePracticeStatus,
    recurrenceGroupId: row.recurrence_group_id as string | null,
    clubScheduleSlotId: (row.club_schedule_slot_id as string | null) ?? null,
    createdAt:         row.created_at as string,
    updatedAt:         row.updated_at as string,
  };
}

export async function getPracticesForTeam(teamId: string): Promise<LeaguePractice[]> {
  const { data } = await supabaseAdmin
    .from('league_practices')
    .select('*')
    .eq('team_id', teamId)
    .order('scheduled_at', { ascending: true });
  return (data ?? []).map(mapLeaguePractice);
}

/** Every practice in a season, every team and every status (House League 9d-2a step 3: the season's schedule draws games and
 *  practices together across its divisions, and its clash marks read the whole season). Throws on a failed read. */
export async function getPracticesForSeason(seasonId: string): Promise<LeaguePractice[]> {
  const { data, error } = await supabaseAdmin
    .from('league_practices')
    .select('*')
    .eq('season_id', seasonId)
    .order('scheduled_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapLeaguePractice);
}

interface LeaguePracticeInput {
  orgId: string;
  seasonId: string;
  divisionId: string | null;
  teamId: string;
  scheduledAt: string | null;
  endsAt: string | null;
  /** Set together via resolveLeagueVenueSelection — never write a facility without its venue. */
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  location: string | null;
  notes: string | null;
  recurrenceGroupId?: string | null;
}

export async function createPractices(inputs: LeaguePracticeInput[]): Promise<LeaguePractice[]> {
  const { data, error } = await supabaseAdmin
    .from('league_practices')
    .insert(inputs.map(i => ({
      org_id:              i.orgId,
      season_id:           i.seasonId,
      division_id:         i.divisionId ?? null,
      team_id:             i.teamId,
      scheduled_at:        i.scheduledAt ?? null,
      ends_at:             i.endsAt ?? null,
      org_venue_id:          i.orgVenueId ?? null,
      org_venue_facility_id: i.orgVenueFacilityId ?? null,
      location:            i.location ?? null,
      notes:               i.notes ?? null,
      recurrence_group_id: i.recurrenceGroupId ?? null,
    })))
    .select();
  // A swallowed insert error here read as "201, 0 practices created" — with real FKs on the
  // venue columns (mig 229) that failure mode is now reachable, so it must surface.
  if (error) throw new Error(`createPractices failed: ${error.message}`);
  return (data ?? []).map(mapLeaguePractice);
}

/** A hand-booked practice moved (Stage 11b Part 4, h2's pencil): its time, place and notes. Never a club practice — the
 *  route refuses one (only the club's schedule changes it), and nothing here writes its slot link. */
export async function updatePractices(rows: {
  id: string; scheduledAt: string; endsAt: string | null;
  orgVenueId: string | null; orgVenueFacilityId: string | null;
  /** The part it keeps (`keptPart`: 0 on another field — house league never splits a field). */
  sectionMask: number;
  location: string | null; notes: string | null;
  /** The season's OWN-time slot it leaves (Scheduling end to end Stage 6, S6·3): a practice on the season's own time moves
   *  like one placed by hand, so the move clears its link to that slot. Only the route that proved the slot is the season's
   *  own sets it; the club's time is never written here. */
  leavesOwnSlot?: string | null;
}[]): Promise<void> {
  const now = new Date().toISOString();
  for (const r of rows) {
    const q = supabaseAdmin.from('league_practices').update({
      scheduled_at: r.scheduledAt, ends_at: r.endsAt, org_venue_id: r.orgVenueId, org_venue_facility_id: r.orgVenueFacilityId,
      section_mask: r.sectionMask, location: r.location, notes: r.notes, updated_at: now,
      ...(r.leavesOwnSlot ? { club_schedule_slot_id: null } : {}),
    }).eq('id', r.id);
    const { error } = await (r.leavesOwnSlot ? q.eq('club_schedule_slot_id', r.leavesOwnSlot) : q.is('club_schedule_slot_id', null));
    if (error) throw new Error(`updatePractices failed: ${error.message}`);
  }
}

export async function cancelPractice(
  practiceId: string,
  scope: 'one' | 'remaining' | 'all',
): Promise<void> {
  const patch = { status: 'cancelled', updated_at: new Date().toISOString() };

  if (scope === 'one') {
    await supabaseAdmin.from('league_practices').update(patch).eq('id', practiceId);
    return;
  }

  const { data: p } = await supabaseAdmin
    .from('league_practices')
    .select('recurrence_group_id, scheduled_at')
    .eq('id', practiceId)
    .single();

  if (!p?.recurrence_group_id) {
    await supabaseAdmin.from('league_practices').update(patch).eq('id', practiceId);
    return;
  }

  if (scope === 'all') {
    await supabaseAdmin
      .from('league_practices')
      .update(patch)
      .eq('recurrence_group_id', p.recurrence_group_id);
  } else {
    await supabaseAdmin
      .from('league_practices')
      .update(patch)
      .eq('recurrence_group_id', p.recurrence_group_id)
      .gte('scheduled_at', p.scheduled_at!);
  }
}

// ⚰ createLeagueGame (Add game's direct insert) retired 2026-11-29: Add game inserts through `league_game_add_by_hand`
// (mig 570), under the division's schedule lock (Scheduling end to end Stage 5, /dba Finding #60).

/**
 * `ifUpdatedAt`: write only if the row is still the one read (House League 9d-2b, the stale window) — false when another
 * write landed first and nothing was written.
 */
export async function updateLeagueGame(
  gameId: string,
  input: Partial<LeagueGameInput> & {
    homeScore?: number | null; awayScore?: number | null; status?: string; notes?: string | null; slotUseId?: string | null;
  },
  ifUpdatedAt?: string,
): Promise<boolean> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), ...leagueGameRow(input) };
  let q = supabaseAdmin.from('league_games').update(patch).eq('id', gameId);
  if (ifUpdatedAt) q = q.eq('updated_at', ifUpdatedAt);
  const { data, error } = await q.select('id');
  if (error) throw new Error(`updateLeagueGame failed: ${error.message}`);
  return (data ?? []).length > 0;
}

/** A game patch as `league_games` columns (absent = kept): `updateLeagueGame`'s, and the club's scored write (mig 428). */
export function leagueGameRow(
  input: Partial<LeagueGameInput> & {
    homeScore?: number | null; awayScore?: number | null; status?: string; notes?: string | null; slotUseId?: string | null;
  },
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (input.homeTeamId  !== undefined) patch.home_team_id = input.homeTeamId;
  if (input.awayTeamId  !== undefined) patch.away_team_id = input.awayTeamId;
  if (input.slotUseId   !== undefined) patch.slot_use_id  = input.slotUseId;
  if (input.scheduledAt !== undefined) patch.scheduled_at = input.scheduledAt;
  if (input.endsAt      !== undefined) patch.ends_at      = input.endsAt;
  if (input.orgVenueId         !== undefined) patch.org_venue_id          = input.orgVenueId;
  if (input.orgVenueFacilityId !== undefined) patch.org_venue_facility_id = input.orgVenueFacilityId;
  if (input.sectionMask !== undefined) patch.section_mask = input.sectionMask;
  if (input.location    !== undefined) patch.location     = input.location;
  if (input.homeScore   !== undefined) patch.home_score   = input.homeScore;
  if (input.awayScore   !== undefined) patch.away_score   = input.awayScore;
  if (input.status      !== undefined) patch.status       = input.status;
  if (input.notes       !== undefined) patch.notes        = input.notes;
  return patch;
}

// ─── Standings (computed, not stored) ────────────────────────────────────────

/**
 * A division's table (House League 9e-1): its teams and games, ranked by `rankStandings` with the season's sport — the one
 * rule every surface reads. A game counts once completed with both scores in.
 */
export async function computeStandings(divisionId: string, sport: string | null | undefined): Promise<LeagueStandings> {
  const [teams, games] = await Promise.all([
    getTeamsForDivision(divisionId),
    getGamesForDivision(divisionId),
  ]);
  return rankStandings(teams, games, sport);
}

// ─── Season summary ───────────────────────────────────────────────────────────

export async function getLeagueSeasonSummary(season: LeagueSeason): Promise<LeagueSeasonSummary> {
  const [divisions, teams, regs] = await Promise.all([
    getDivisionsForSeason(season.id),
    getTeamsForSeason(season.id),
    getRegistrationsForSeason(season.id),
  ]);
  const sized = divisions.length > 0 && divisions.every(d => typeof d.capacity === 'number' && d.capacity > 0);
  return {
    season,
    divisionCount:           divisions.length,
    activeRegistrationCount: regs.filter(r => r.status === 'active').length,
    waitlistCount:           regs.filter(r => r.status === 'waitlisted').length,
    pendingReviewCount:      regs.filter(r => r.status === 'pending_review').length,
    teamCount:               teams.length,
    spotCount:               sized ? divisions.reduce((n, d) => n + (d.capacity ?? 0), 0) : null,
    // Each child owes the price recorded at sign-up, else the season's (Club Tier 9b-1, lib/league-price.ts).
    unpaidFeeCount:          regs.filter(r => r.status === 'active' && !r.registrationFeePaid && (registrationOwes(r, season) ?? 0) > 0).length,
    checklistLeft:           checklistLeft(seasonChecklist(season, divisions)).length,
  };
}

// ─── League season ledger helpers ─────────────────────────────────────────────

export async function getLeagueSeasonLedger(
  orgId: string,
  seasonId: string,
): Promise<AccountingLedger | null> {
  const { data } = await supabaseAdmin
    .from('accounting_ledgers')
    .select('*')
    .eq('org_id', orgId)
    .eq('entity_type', 'league_season')
    .eq('entity_id', seasonId)
    .maybeSingle();
  return data ? mapLedger(data) : null;
}

export async function getOrCreateLeagueSeasonLedger(
  orgId: string,
  seasonId: string,
  _seasonName: string
): Promise<AccountingLedger> {
  const { data: id, error: openError } = await supabaseAdmin.rpc('club_league_season_ledger', {
    p_org: orgId, p_season: seasonId,
  });
  if (openError) throw openError;
  const { data, error } = await supabaseAdmin.from('accounting_ledgers').select('*').eq('id', id).single();
  if (error) throw error;
  return mapLedger(data);
}

// ── Rep Teams Module ──────────────────────────────────────────────────────────

function mapRepTeam(r: any): RepTeam {
  return {
    id: r.id,
    orgId: r.org_id,
    name: r.name,
    slug: r.slug,
    sport: r.sport,
    division: r.division ?? null,
    groupId: r.group_id ?? null,
    groupName: r.rep_team_groups?.name ?? null,
    labelId: r.label_id ?? null,
    description: r.description ?? null,
    color: r.color ?? null,
    isArchived: r.is_archived,
    // Defaults to the column default when a row predates mig 215 — never to something more
    // permissive.
    scheduleVisibility: r.schedule_visibility ?? 'families',
    // Stage 4b (mig 476): fail-closed, an unknown value is off.
    familyAnswers: r.family_answers === 'games' || r.family_answers === 'games_and_practices' ? r.family_answers : 'off',
    // Club Shared Book (mig 227) — same fail-closed default as the org flag above.
    shareClubBook: r.share_club_book === true,
    // Team paper look (mig 259) — {} and null both mean "fully inherited".
    pdfLook: r.pdf_settings && Object.keys(r.pdf_settings).length > 0 ? r.pdf_settings : null,
    // The arrival habit (mig 307) — absent pre-migration reads as "asks nothing".
    arrivalBeforeGameMin: typeof r.arrival_before_game_min === 'number' ? r.arrival_before_game_min : null,
    arrivalBeforePracticeMin: typeof r.arrival_before_practice_min === 'number' ? r.arrival_before_practice_min : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Replace the team's paper look (mig 259). Whole-object write, like the org's pdf_settings:
 * the card saves all three fields at once, and "Use club look" writes {} to return the team
 * to full inheritance.
 */
export async function updateRepTeamPdfLook(
  teamId: string,
  look: { logoDataUrl?: string; logoAspect?: number; logoVersion?: string; accentColor?: string; footerText?: string },
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_teams')
    .update({ pdf_settings: look })
    .eq('id', teamId);
  if (error) throw error;
}

export async function getRepTeams(orgId: string, groupId?: string | null, scopeGroupIds?: string[]): Promise<RepTeam[]> {
  let query = supabaseAdmin
    .from('rep_teams')
    .select('*, rep_team_groups(name)')
    .eq('org_id', orgId)
    .order('name');
  // A level limit is a list, possibly EMPTY = no teams (Team Structure Stage 3a): any list filters, an empty one to nothing.
  if (scopeGroupIds) {
    query = query.in('group_id', scopeGroupIds);
  } else if (groupId !== undefined && groupId !== null) {
    query = query.eq('group_id', groupId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapRepTeam);
}

// ── Rep Team Groups ────────────────────────────────────────────────────────────

import type { RepTeamGroup, RepEventResource, LineupProfile, LineupSettings, LineupRulesOverride } from './types';

function mapRepTeamGroup(r: any): RepTeamGroup {
  return {
    id: r.id,
    orgId: r.org_id,
    name: r.name,
    displayOrder: r.display_order,
    createdAt: r.created_at,
  };
}

export async function getRepTeamGroups(orgId: string): Promise<RepTeamGroup[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_groups')
    .select('*')
    .eq('org_id', orgId)
    .order('display_order')
    .order('name');
  if (error) throw error;
  return (data ?? []).map(mapRepTeamGroup);
}

export async function createRepTeamGroup(
  orgId: string,
  name: string,
  displayOrder = 0,
): Promise<RepTeamGroup> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_groups')
    .insert({ org_id: orgId, name: name.trim(), display_order: displayOrder })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamGroup(data);
}

/**
 * ⚠ SCOPED TO THE CLUB (Team Structure ask w, owner 2026-12-04). Both took only the group's id and wrote through
 * `supabaseAdmin`, so an owner or admin of one club could rename (or delete, when empty) another club's group by its id.
 * A group that is not `orgId`'s is now not found: null from the update, `GROUP_NOT_FOUND` from the delete — checked before
 * the team count, so another club's count is never read either.
 */
export async function updateRepTeamGroup(
  orgId: string,
  id: string,
  fields: { name?: string; displayOrder?: number },
): Promise<RepTeamGroup | null> {
  const patch: Record<string, unknown> = {};
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.displayOrder !== undefined) patch.display_order = fields.displayOrder;
  const { data, error } = await supabaseAdmin
    .from('rep_team_groups')
    .update(patch)
    .eq('id', id)
    .eq('org_id', orgId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamGroup(data) : null;
}

export async function deleteRepTeamGroup(orgId: string, id: string): Promise<void> {
  const { data: own, error: ownError } = await supabaseAdmin
    .from('rep_team_groups').select('id').eq('id', id).eq('org_id', orgId).maybeSingle();
  if (ownError) throw ownError;
  if (!own) throw Object.assign(new Error('Group not found'), { code: 'GROUP_NOT_FOUND' });
  // Block deletion if any teams are still assigned to this group
  const { count } = await supabaseAdmin
    .from('rep_teams')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', id);
  if ((count ?? 0) > 0) {
    throw Object.assign(new Error('Cannot delete a group that has teams assigned to it'), { code: 'GROUP_HAS_TEAMS' });
  }
  const { error } = await supabaseAdmin.from('rep_team_groups').delete().eq('id', id).eq('org_id', orgId);
  if (error) throw error;
}

export interface OpenTryout {
  teamId: string;
  teamName: string;
  teamSlug: string;
  programYearId: string;
  programYearName: string;
  /** The season's year — the club home's Open now says "For the 2027 season" (Club Tier Stage 4b-2a). */
  programYearYear: number | null;
}

/**
 * The club homepage's "Tryouts are open" list — THE ONE PUBLIC TRYOUT RULE (`publicTryoutSeasonOf`,
 * Club Tier B07): per team, its LIVE season (the newest draft or active one), when that season's
 * tryouts are open and the team is not archived. This list used to have its own third rule (any
 * ACTIVE season with the switch on), so it could advertise a season the team page did not.
 */
export async function getOpenTryoutsByOrg(orgId: string): Promise<OpenTryout[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('id, name, year, team_id, status, created_at, tryout_open, rep_teams!team_id(name, slug, is_archived)')
    .eq('org_id', orgId)
    .in('status', [...LIVE_SEASON_STATUSES]);
  if (error) throw error;
  const byTeam = new Map<string, any[]>();
  for (const r of (data ?? []) as any[]) {
    const list = byTeam.get(r.team_id) ?? [];
    list.push(r);
    byTeam.set(r.team_id, list);
  }
  const out: OpenTryout[] = [];
  for (const rows of byTeam.values()) {
    const team = rows[0].rep_teams;
    const open = publicTryoutSeasonOf(
      { isArchived: !!team?.is_archived },
      rows.map(r => ({ ...r, createdAt: r.created_at as string, tryoutOpen: !!r.tryout_open })),
    );
    if (!open) continue;
    out.push({
      teamId: open.team_id,
      teamName: team?.name ?? '',
      teamSlug: team?.slug ?? '',
      programYearId: open.id,
      programYearName: open.name,
      programYearYear: open.year ?? null,
    });
  }
  return out;
}

/** Shared across the parts of the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`); else reads. */
export async function getRepTeam(teamId: string): Promise<RepTeam | null> {
  return sharedRead('getRepTeam', [teamId], () => readRepTeam(teamId));
}

async function readRepTeam(teamId: string): Promise<RepTeam | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_teams')
    .select('*, rep_team_groups(name)')
    .eq('id', teamId)
    .single();
  if (error) return null;
  return mapRepTeam(data);
}

export async function getRepTeamBySlug(orgId: string, slug: string): Promise<RepTeam | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_teams')
    .select('*, rep_team_groups(name)')
    .eq('org_id', orgId)
    .eq('slug', slug)
    .single();
  if (error) return null;
  return mapRepTeam(data);
}

export async function createRepTeam(orgId: string, fields: {
  name: string;
  slug: string;
  sport: string;
  division?: string | null;
  description?: string | null;
  color?: string | null;
  groupId?: string | null;
  /** The club's label (the caller has checked it is one of the org's; trigger rep_teams_same_club backs it). */
  labelId?: string | null;
}): Promise<RepTeam> {
  const { data, error } = await supabaseAdmin
    .from('rep_teams')
    .insert({
      org_id: orgId,
      name: fields.name,
      slug: fields.slug,
      sport: fields.sport,
      division: fields.division ?? null,
      description: fields.description ?? null,
      color: fields.color ?? null,
      group_id: fields.groupId ?? null,
      label_id: fields.labelId ?? null,
    })
    .select('*, rep_team_groups(name)')
    .single();
  if (error) throw error;
  // Starter award types, ONCE, at team creation — not on first read (the trap that opened once
  // delete became real: a coach who removed all three unused starters got them back on the next
  // read). Best-effort: a seeding failure here must not fail team creation itself.
  try {
    await supabaseAdmin.from('rep_team_award_types').insert(
      STARTER_AWARD_TYPES.map((t, i) => ({
        org_id: orgId, team_id: data.id, name: t.name, emoji: t.emoji, sort_order: i,
      })),
    );
  } catch { /* the team exists either way; a coach can add award types by hand */ }
  return mapRepTeam(data);
}

/**
 * ⚠ THE TEAM'S NAME IS NOT WRITTEN HERE (Club Website Stage 8 follow-ups, Session 5). A rename must also decide what every
 * season reads, so it goes through `renameRepTeam` (migration 630) and nowhere else. `tests/unit/season-team-name-guard.test.ts`
 * fails the build when another writer of `rep_teams.name` appears.
 */
export async function updateRepTeam(teamId: string, fields: {
  sport?: string;
  division?: string | null;
  description?: string | null;
  color?: string | null;
  isArchived?: boolean;
  /** The team's group (the caller has checked it is one of the org's), or null for Ungrouped. */
  groupId?: string | null;
  /** The team's label (the caller has checked it is one of the org's), or null for none. */
  labelId?: string | null;
  /** Minutes from `ARRIVAL_PRESET_MINUTES` or null; the CHECK on the column refuses anything else. */
  arrivalBeforeGameMin?: number | null;
  arrivalBeforePracticeMin?: number | null;
}): Promise<RepTeam> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.arrivalBeforeGameMin !== undefined) patch.arrival_before_game_min = fields.arrivalBeforeGameMin;
  if (fields.arrivalBeforePracticeMin !== undefined) patch.arrival_before_practice_min = fields.arrivalBeforePracticeMin;
  if (fields.sport !== undefined) patch.sport = fields.sport;
  if (fields.division !== undefined) patch.division = fields.division;
  if (fields.description !== undefined) patch.description = fields.description;
  if (fields.color !== undefined) patch.color = fields.color;
  if (fields.isArchived !== undefined) patch.is_archived = fields.isArchived;
  if (fields.groupId !== undefined) patch.group_id = fields.groupId;
  if (fields.labelId !== undefined) patch.label_id = fields.labelId;
  const { data, error } = await supabaseAdmin
    .from('rep_teams')
    .update(patch)
    .eq('id', teamId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTeam(data);
}

/**
 * Authoritative team count for the Club capacity band (Club Repackaging): every
 * non-archived rep team counts equally — all team types (rep/select/development),
 * regardless of program-year status. This is the count enforced against teamLimit.
 */
export async function getNonArchivedRepTeamCount(orgId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('rep_teams')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)
    .eq('is_archived', false);
  if (error) throw error;
  return count ?? 0;
}

/**
 * THE ONE WAY A REP TEAM IS RENAMED (migration 630, rename_rep_team). One transaction: the closed seasons that read the old
 * name are stamped with it, the running season reads the new one, then the team's name changes. Returns the old name. The
 * caller has already proved the team is the caller's.
 * ⚖ Owner 2026-12-11: a rename names THIS year's team only. The routine's two options (the running season keeping the old name,
 * the spelling box reaching past seasons) are never turned on; `season-team-name-guard` pins that.
 */
export async function renameRepTeam(teamId: string, name: string): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc('rename_rep_team', {
    p_team: teamId, p_name: name, p_running_keeps_old: false, p_fix_past: false,
  });
  if (error) throw error;
  return String(data ?? '');
}

/**
 * A standalone Premium team's rename (migration 517, rename_team_workspace): the team and its workspace ("{name} Coaches
 * Portal") together, through `rename_rep_team` inside, so the seasons are stamped exactly as a club's rename stamps them. The
 * caller has already proved the caller is the workspace's owner.
 */
export async function renameTeamWorkspace(teamId: string, name: string): Promise<{ teamName: string; workspaceName: string | null }> {
  const { data, error } = await supabaseAdmin.rpc('rename_team_workspace', {
    p_team: teamId, p_name: name, p_running_keeps_old: false, p_fix_past: false,
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { team_name: string; workspace_name: string } | null;
  return { teamName: row?.team_name ?? name, workspaceName: row?.workspace_name ?? null };
}

// Program Years

function mapRepProgramYear(r: any): RepProgramYear {
  return {
    id: r.id,
    teamId: r.team_id,
    orgId: r.org_id,
    name: r.name,
    year: r.year,
    status: r.status,
    teamName: (r.team_name ?? null) as string | null,
    tryoutOpen: r.tryout_open,
    tryoutDescription: r.tryout_description,
    bornFromYear: r.born_from_year ?? null,
    bornToYear: r.born_to_year ?? null,
    bornYearsCarried: Boolean(r.born_years_carried),
    budgetAmount: r.budget_amount != null ? Number(r.budget_amount) : null,
    autoRemindersEnabled: r.auto_reminders_enabled ?? true,
    creditApplication: normalizeCreditApplicationMode(r.credit_application),
    defaultPlayerCreditPercent: Number(r.default_player_credit_percent ?? 0),
    /* ⚠ NULL SURVIVES AS NULL (mig 262). A `?? 0` here would erase the difference between a season
       that carried nothing and one that carried exactly nothing, and the screens read that
       difference: one shows no opening line at all, the other shows $0.00. */
    openingBalance: r.opening_balance != null ? Number(r.opening_balance) : null,
    openingBalanceFromYearId: (r.opening_balance_from_year_id ?? null) as string | null,
    lineupSettings: (r.lineup_settings ?? null) as LineupSettings | null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Every season of several teams in one read (newest first) — for a read that walks many teams at once. */
export async function getRepProgramYearsForTeams(teamIds: readonly string[]): Promise<RepProgramYear[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .in('team_id', [...teamIds])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepProgramYear);
}

export async function getRepProgramYears(teamId: string): Promise<RepProgramYear[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('team_id', teamId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepProgramYear);
}

export async function getRepProgramYear(yearId: string): Promise<RepProgramYear | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('id', yearId)
    .single();
  if (error) return null;
  return mapRepProgramYear(data);
}

export async function createRepProgramYear(teamId: string, orgId: string, fields: {
  name: string;
  year: number;
  tryoutOpen?: boolean;
  tryoutDescription?: string | null;
  /** Absent = the column default ('draft'). The club's first-season door passes 'active' (Stage 2). */
  status?: RepProgramYearStatus;
  /** The season's birth years (Team Structure Stage 1: Add team gives them with the first season). Checked by the caller. */
  bornYears?: { from: number | null; to: number | null };
}): Promise<RepProgramYear> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .insert({
      team_id: teamId,
      org_id: orgId,
      name: fields.name,
      year: fields.year,
      ...(fields.status ? { status: fields.status } : {}),
      tryout_open: fields.tryoutOpen ?? false,
      tryout_description: fields.tryoutDescription ?? null,
      ...(fields.bornYears ? { born_from_year: fields.bornYears.from, born_to_year: fields.bornYears.to } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepProgramYear(data);
}

export async function updateRepProgramYear(yearId: string, fields: {
  name?: string;
  /** The team name this season was played under (mig 630); null = read the team's current name. */
  teamName?: string | null;
  status?: RepProgramYearStatus;
  tryoutOpen?: boolean;
  tryoutDescription?: string | null;
  /** Saving the years (either side) clears the carried note — the club has looked at them. */
  bornYears?: { from: number | null; to: number | null };
  budgetAmount?: number | null;
  lineupSettings?: LineupSettings | null;
}): Promise<RepProgramYear> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name;
  if (fields.teamName !== undefined) patch.team_name = fields.teamName;
  if (fields.status !== undefined) patch.status = fields.status;
  if (fields.tryoutOpen !== undefined) patch.tryout_open = fields.tryoutOpen;
  if (fields.tryoutDescription !== undefined) patch.tryout_description = fields.tryoutDescription;
  if (fields.bornYears !== undefined) {
    patch.born_from_year = fields.bornYears.from;
    patch.born_to_year = fields.bornYears.to;
    patch.born_years_carried = false;
  }
  if (fields.budgetAmount !== undefined) patch.budget_amount = fields.budgetAmount;
  if (fields.lineupSettings !== undefined) patch.lineup_settings = fields.lineupSettings;
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .update(patch)
    .eq('id', yearId)
    .select()
    .single();
  if (error) throw error;
  return mapRepProgramYear(data);
}

// Team Coaches

function mapRepTeamCoach(r: any): RepTeamCoach {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    userId: r.user_id,
    coachRole: r.coach_role,
    capabilities: (r.capabilities as AssistantCapabilityGrants | null) ?? null,
    createdAt: r.created_at,
  };
}

export async function getRepTeamCoaches(programYearId: string): Promise<RepTeamCoach[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_coaches')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepTeamCoach);
}

// ── Insights weekly digest sweep helpers ────────────────────────────────────────

export interface InsightsDigestTeam {
  programYearId: string;
  teamId: string;
  teamName: string;
  sport: string | null;
  orgId: string;
  orgSlug: string;
  /** The club's display name. The dues sweep signs its reminders with it — a family owed money
   *  must be able to see WHO is asking, and a slug is not a name a parent recognizes. */
  orgName: string | null;
  /** The club's logo and colours, for the face a family email wears (The public face, warm: S3b). */
  orgLogoUrl: string | null;
  orgThemePreset: string | null;
  orgThemePrimary: string | null;
  orgThemeAccent: string | null;
  seasonPitcherCap: number | null;
  /** Per-program-year coach toggle (rep_program_years.auto_reminders_enabled). The dues
   *  sweep honors it; the Insights digest deliberately ignores it (different consent). */
  autoRemindersEnabled: boolean;
  /** How the team's credits meet its bills (mig 233) — both sweeps derive the "to send"
   *  figures they quote, so they need the same direction the dues route uses. */
  creditApplication: import('./dues-credits').CreditApplicationMode;
}

/**
 * Every rep team with a CURRENT program year, across all orgs — the weekly Insights digest's
 * sweep list. "Current" mirrors getActiveRepProgramYear exactly: status draft OR active
 * (draft is the DB default — a never-promoted season is fully live for its coaches), newest
 * created_at wins when a team somehow has both. Three plain queries composed in JS (no
 * cross-table join dependency); optional filters narrow a manual/test run to one org or team.
 *
 * ⚠ Every consumer is an outbound SENDER (the Insights digest emails coaches; the dues sweep
 * emails guardians). Any club-level exclusion belongs in the consumers (`lib/insights-digest.ts`,
 * `lib/dues-reminders.ts`), NOT here — this module is bundled by client pages.
 */
export async function getInsightsDigestTeams(filter?: { orgId?: string; teamId?: string }): Promise<InsightsDigestTeam[]> {
  let yearQuery = supabaseAdmin
    .from('rep_program_years')
    .select('id, team_id, lineup_settings, created_at, auto_reminders_enabled, credit_application')
    .in('status', ['draft', 'active']);
  if (filter?.teamId) yearQuery = yearQuery.eq('team_id', filter.teamId);
  const { data: allYears, error } = await yearQuery;
  if (error) throw error;
  if (!allYears || allYears.length === 0) return [];

  // One program year per team — the newest current year, same tiebreak as
  // getActiveRepProgramYear, so the digest reads exactly the season the portal shows.
  const newestByTeam = new Map<string, (typeof allYears)[number]>();
  for (const y of allYears) {
    const prev = newestByTeam.get(y.team_id as string);
    if (!prev || (y.created_at as string) > (prev.created_at as string)) {
      newestByTeam.set(y.team_id as string, y);
    }
  }
  const years = [...newestByTeam.values()];

  const teamIds = [...new Set(years.map(y => y.team_id as string))];
  const { data: teams, error: tErr } = await supabaseAdmin
    .from('rep_teams')
    .select('id, name, sport, org_id')
    .in('id', teamIds);
  if (tErr) throw tErr;
  const teamById = new Map((teams ?? []).map(t => [t.id as string, t]));

  // ⚠ The cancelled filter below is load-bearing, not tidying. This enumerator
  // feeds the SCHEDULED sweeps (dues reminders, insights digest) — automated mail sent on a club's
  // behalf, to guardians, about money. Those run from pg_cron with no session, so the billing rail
  // on getAuthContext never sees them. Without this filter a cancelled club keeps sending payment
  // reminders to families indefinitely. An org whose team drops out of this map is skipped by the
  // `if (!o) continue` below, so the sweep simply passes it over. (/review 2026-08-06.)
  const orgIds = [...new Set((teams ?? []).map(t => t.org_id as string))];
  const { data: orgs, error: oErr } = orgIds.length
    ? await supabaseAdmin.from('organizations').select('id, slug, name, logo_url, theme_preset, theme_primary, theme_accent, subscription_status')
        .in('id', orgIds)
    : { data: [], error: null };
  if (oErr) throw oErr;
  // Cancelled = the door's answer (a billing-status grant keeps a club open while unpaid), not the stored column.
  const statusById = await effectiveStatuses((orgs ?? []) as { id: string; subscription_status: string | null }[]);
  const orgById = new Map((orgs ?? []).filter(o => statusById.get(o.id as string) !== 'canceled').map(o => [o.id as string, o]));

  const out: InsightsDigestTeam[] = [];
  for (const y of years) {
    const t = teamById.get(y.team_id as string);
    if (!t) continue;
    if (filter?.orgId && (t.org_id as string) !== filter.orgId) continue;
    const o = orgById.get(t.org_id as string);
    if (!o) continue;
    out.push({
      programYearId: y.id as string,
      teamId: t.id as string,
      teamName: ((t.name as string) ?? '').trim() || 'Your team',
      sport: (t.sport as string | null) ?? null,
      orgId: t.org_id as string,
      orgSlug: o.slug as string,
      orgName: ((o as { name?: string | null }).name ?? '').trim() || null,
      orgLogoUrl: (o.logo_url as string | null) ?? null,
      orgThemePreset: (o.theme_preset as string | null) ?? null,
      orgThemePrimary: (o.theme_primary as string | null) ?? null,
      orgThemeAccent: (o.theme_accent as string | null) ?? null,
      seasonPitcherCap: (y.lineup_settings as { pitcherMaxInningsDefault?: number } | null)?.pitcherMaxInningsDefault ?? null,
      // Same null-coercion as mapRepProgramYear so the sweep and the org-admin wave
      // route can never disagree about whether a team's toggle is on.
      autoRemindersEnabled: (y.auto_reminders_enabled as boolean | null) ?? true,
      creditApplication: normalizeCreditApplicationMode(y.credit_application),
    });
  }
  return out;
}

/**
 * True when a notification of this event type, whose metadata contains the given keys, exists
 * for the org since the given time — the digest's no-migration weekly dedupe (skip a team if
 * one was created within the lookback window).
 */
export async function hasRecentNotification(
  orgId: string,
  eventType: string,
  metadataContains: Record<string, unknown>,
  sinceISO: string,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('id')
    .eq('org_id', orgId)
    .eq('event_type', eventType)
    .contains('metadata', metadataContains)
    .gte('created_at', sinceISO)
    .limit(1);
  if (error) throw error;
  return !!data && data.length > 0;
}

/**
 * The `facts` stored on the most recent notification of this type sent to one person about one team,
 * at any age — or null when there is none. The digest's repeat gate: a coach is never sent the same
 * findings twice running. (A notification the coach deleted is gone, so that week's digest sends again.)
 */
export async function getLatestNotificationFacts(
  orgId: string,
  userId: string,
  eventType: string,
  metadataContains: Record<string, unknown>,
): Promise<unknown | null> {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('metadata')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .eq('event_type', eventType)
    .contains('metadata', metadataContains)
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) throw error;
  const meta = data?.[0]?.metadata as { facts?: unknown } | null | undefined;
  return meta?.facts ?? null;
}

export async function addRepTeamCoach(
  programYearId: string,
  teamId: string,
  orgId: string,
  userId: string,
  coachRole: 'head_coach' | 'assistant_coach' = 'head_coach',
  // M1: the live-season PROJECTION mirrors membership grants (lib/coach-membership.ts), so the
  // row is written with its capabilities in ONE insert rather than insert-then-update.
  capabilities: AssistantCapabilityGrants | null = null,
): Promise<RepTeamCoach> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_coaches')
    .insert({
      program_year_id: programYearId, team_id: teamId, org_id: orgId, user_id: userId,
      coach_role: coachRole, capabilities,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamCoach(data);
}

/** Point lookup on the (program_year_id, user_id) UNIQUE index — one row, never the whole list. */
export async function getRepTeamCoachForUserYear(
  programYearId: string,
  userId: string,
): Promise<RepTeamCoach | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_coaches')
    .select('*')
    .eq('program_year_id', programYearId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamCoach(data) : null;
}

export async function removeRepTeamCoach(coachId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('rep_team_coaches').delete().eq('id', coachId);
  if (error) throw error;
}

export async function getRepTeamCoachById(coachId: string): Promise<RepTeamCoach | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_coaches')
    .select('*')
    .eq('id', coachId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamCoach(data) : null;
}

/** After removing an assistant, drop their capability-less `coach` org membership if they no longer
 *  coach any team in that org — keeps guest memberships from lingering. Never touches other roles. */
export async function cleanupOrphanedCoachMembership(orgId: string, userId: string): Promise<void> {
  const { data: remaining } = await supabaseAdmin
    .from('rep_team_coaches')
    .select('id')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .limit(1);
  if (remaining && remaining.length > 0) return; // still coaches something in this org
  await supabaseAdmin
    .from('organization_members')
    .delete()
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .eq('role', 'coach')
    // A board role WAITING on the row (trust close-out 13 P2b) is never deleted with it: see the live twin in
    // lib/coach-membership.ts (cleanupOrphanedGuestOrgMembership), which keeps it as a pending invitation.
    .is('pending_role', null);
}

/**
 * Display identities (name + auth email) for a set of coach user ids — the one enrichment recipe
 * shared by the season-record staff read below and the membership staff panel
 * (`lib/coach-membership.ts`). The name batch and the account lookups are independent, so they run
 * together. Accounts are best-effort: a failed lookup costs the label, never the list.
 *
 * ⚠ The name follows the same two-step as `getOrgMemberDisplayNames` — **the club's word for them,
 * then their own** — for the same reason: a member row is only named by an invitation acceptance or
 * an admin typing one, so the head coach who created the team has always had a blank one. Here the
 * account is ALREADY being fetched for the email, so the second step is free; it reads the name out
 * of the response it was going to make anyway rather than asking twice.
 *
 * ⚠ This is why the practice plan's staff picker stopped offering people by the front of their
 * email address (`lib/practice-plan-staff.ts` falls back to it, and was reaching that fallback for
 * everyone the club had never named).
 */
/**
 * A person's name to print on a club record, for many ids at once (lib/kept-names.ts `recordPersonName`): the club's name
 * for them; for someone no longer a member, the name the club last knew them by, else null (never the account name they can rewrite). A CURRENT
 * member with no name at all still reads as their address (unchanged); a former member never does (⚖ owner 2026-12-14,
 * Close my account §6.4) — null, so the caller's own words show.
 */
export async function resolvePersonNamer(
  orgId: string,
  userIds: Iterable<string | null | undefined>,
): Promise<(id: string | null | undefined) => string | null> {
  const ids = [...new Set([...userIds].filter((v): v is string => !!v))];
  const identities = await resolveCoachUserIdentities(orgId, ids);
  return id => {
    if (!id) return null;
    const found = identities.get(id);
    return found?.displayName ?? (found?.isMember ? shownEmail(found.email) : null);
  };
}

export async function resolveCoachUserIdentities(
  orgId: string,
  userIds: string[],
): Promise<Map<string, { displayName: string | null; email: string | null; isMember: boolean }>> {
  if (userIds.length === 0) return new Map();

  const [memberRows, accounts] = await Promise.all([
    supabaseAdmin
      .from('organization_members')
      .select('user_id, display_name')
      .eq('organization_id', orgId)
      .in('user_id', userIds)
      .then(r => r.data ?? []),
    Promise.all(userIds.map(async userId => {
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
        return [userId, {
          email: data.user?.email ?? null,
          name: nameFromAccountMetadata(data.user?.user_metadata),
          kept: keptNameFor(data.user?.app_metadata, orgId),
        }] as const;
      } catch {
        return [userId, { email: null, name: null, kept: null }] as const; // best-effort — all display-only
      }
    })),
  ]);

  const nameByUser = new Map(
    memberRows.map((r: any) => [r.user_id as string, (r.display_name as string | null)?.trim() || null]),
  );
  const accountByUser = new Map(accounts);
  // ⚠ The SAME membership gate as `getOrgMemberDisplayNames`, for the same reason: only somebody
  // the org still holds a row for falls through to their own account name. `nameByUser` has a key
  // for every member row returned — including the blank-named ones — so its KEY answers "is this
  // person still in the org?" while its VALUE answers "has the club named them?".
  // ⚖ Close my account §6.4 (owner 2026-12-14): someone the org removed (or a wiped closed account) reads as the name the
  // club last knew them by (kept on the account at removal), else null — NEVER their address, nor the account name they can rewrite. The email
  // stays in the result for the callers that list CURRENT staff (a placeholder address is never handed back).
  return new Map(userIds.map(id => {
    const account = accountByUser.get(id);
    return [id, {
      displayName: recordPersonName({ isMember: nameByUser.has(id), clubName: nameByUser.get(id), keptName: account?.kept, accountName: account?.name }),
      email: shownEmail(account?.email),
      isMember: nameByUser.has(id),
    }];
  }));
}

export interface RepTeamStaffMember {
  coachId: string;
  userId: string;
  coachRole: 'head_coach' | 'assistant_coach';
  displayName: string | null;
  email: string | null;
  createdAt: string;
}

/**
 * The full coaching staff RECORD for a program year, enriched with display name + email. Head
 * coach first, then assistants.
 *
 * ⚠ Deliberately does NOT expose the row's `capabilities` (M1, 2026-08-16): every caller uses
 * this for name/role attribution only, and a season row's grants are a historical record — the
 * live answer is the membership's. Not returning them makes the stale read impossible to write.
 */
export async function getRepTeamStaffForYear(
  programYearId: string,
  orgId: string,
): Promise<RepTeamStaffMember[]> {
  const coaches = await getRepTeamCoaches(programYearId);
  if (coaches.length === 0) return [];

  const identities = await resolveCoachUserIdentities(orgId, coaches.map(c => c.userId));
  const staff = coaches.map(c => ({
    coachId: c.id,
    userId: c.userId,
    coachRole: c.coachRole,
    displayName: identities.get(c.userId)?.displayName ?? null,
    email: identities.get(c.userId)?.email ?? null,
    createdAt: c.createdAt,
  }));

  // Head coach(es) first, then assistants, each oldest-first.
  return staff.sort((a, b) => {
    if (a.coachRole !== b.coachRole) return a.coachRole === 'head_coach' ? -1 : 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export interface OrgAssistantCoach {
  coachId: string;
  teamId: string;
  teamName: string;
  teamGroupId: string | null;
  /** The team's LIVE season, when it has one — null between seasons (the person is still staff). */
  programYearId: string | null;
  programYearName: string;
  userId: string;
  displayName: string | null;
  email: string | null;
  capabilities: AssistantCapabilityGrants | null;
}

/**
 * Every ASSISTANT on an org's teams — the admin oversight list. Enriched with team + name/email +
 * their CURRENT capability grants. Head coaches are excluded.
 *
 * ⚠ READ FROM TEAM MEMBERSHIP (Club Tier Stage 2, B10). This read the live seasons' record rows, so
 * between seasons a club's assistants vanished from the list while they still held the team, and it
 * showed the grants a season row was minted with rather than the ones the person holds now. `coachId`
 * is now the MEMBERSHIP id (the oversight route's remove resolves it; a season row's id still works).
 */
export async function getOrgAssistantCoaches(orgId: string): Promise<OrgAssistantCoach[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select(`
      id, team_id, user_id, capabilities,
      rep_teams!team_id ( name, group_id )
    `)
    .eq('org_id', orgId)
    .eq('status', 'active')
    .eq('coach_role', 'assistant_coach');
  if (error) throw error;

  const rows = (data ?? []) as any[];
  if (rows.length === 0) return [];

  const teamIds = [...new Set(rows.map(r => r.team_id as string))];
  const { data: openYears, error: yErr } = await supabaseAdmin
    .from('rep_program_years')
    .select('id, team_id, name, status, created_at')
    .in('team_id', teamIds)
    .in('status', [...LIVE_SEASON_STATUSES]);
  if (yErr) throw yErr;
  const liveByTeam = new Map<string, { id: string; name: string }>();
  for (const teamId of teamIds) {
    const live = liveSeasonOf(((openYears ?? []) as any[])
      .filter(y => y.team_id === teamId)
      .map(y => ({ id: y.id as string, name: y.name as string, status: y.status as string, createdAt: y.created_at as string })));
    if (live) liveByTeam.set(teamId, live);
  }

  const userIds = [...new Set(rows.map((r: any) => r.user_id as string))];
  const { data: memberRows } = await supabaseAdmin
    .from('organization_members')
    .select('user_id, display_name')
    .eq('organization_id', orgId)
    .eq('status', 'active') // only name active members — an invited-but-unaccepted row shouldn't lend a name
    .in('user_id', userIds);
  const nameByUser = new Map((memberRows ?? []).map((m: any) => [m.user_id as string, (m.display_name as string | null) ?? null]));

  // Resolve email per unique user (bounded — a handful of assistants per org). Avoids listUsers()
  // pagination truncation on large platforms; email is display-only and best-effort.
  const emailByUser = new Map<string, string | null>();
  await Promise.all(userIds.map(async (uid) => {
    try {
      const { data } = await supabaseAdmin.auth.admin.getUserById(uid);
      emailByUser.set(uid, data.user?.email ?? null);
    } catch { emailByUser.set(uid, null); }
  }));

  return rows.map((r: any) => ({
    coachId: r.id as string,
    teamId: r.team_id as string,
    teamName: (r.rep_teams?.name as string | null) ?? '',
    teamGroupId: (r.rep_teams?.group_id as string | null) ?? null,
    programYearId: liveByTeam.get(r.team_id)?.id ?? null,
    programYearName: liveByTeam.get(r.team_id)?.name ?? '',
    userId: r.user_id as string,
    displayName: nameByUser.get(r.user_id) ?? null,
    email: emailByUser.get(r.user_id) ?? null,
    capabilities: (r.capabilities as AssistantCapabilityGrants | null) ?? null,
  }));
}

export interface CoachingAssignment {
  coachId: string;
  teamId: string;
  teamName: string;
  teamSlug: string;
  teamColor: string | null;
  /** ⚖ The team's crest (navigation Phase 4, C7): its stored shape and a version stamp, both written by the server when the
   *  head coach saves it in "How your documents look" (`rep_teams.pdf_settings.logoAspect` / `logoVersion`). Never the
   *  picture: it is served at its own address (`teamCrestUrl`, lib/coach-team-tile.ts). Null when there is none, or for a
   *  crest saved before its shape was recorded (until the one-time pass measures it). */
  teamCrestAspect?: number | null;
  teamCrestVersion?: string | null;
  teamSport: string;
  programYearId: string;
  programYearName: string;
  /** Calendar year. Chunk F: the season switcher orders by this, and a team can legitimately
   *  hold BOTH a draft and an active year at once — without it, the client picked whichever the
   *  DB happened to return first while the server picked the newest, so the page header and the
   *  data behind it could name different seasons. */
  programYearYear: number | null;
  programYearStatus: RepProgramYearStatus;
  coachRole: 'head_coach' | 'assistant_coach';
  /** Effective capabilities on THIS team (head coach = full; assistant = defaults + grants). */
  capabilities: CoachCapabilities;
  overdueInstallments: number;
  upcomingEventsCount: number;
  /** Has this season's tryout workspace been opened yet? Read by `StartNextSeasonModal` alone — it
   *  offers to carry a tryout list forward only when there is one. ⚠ This was one of two "in use
   *  yet?" signals feeding the sidebar's deleted "Explore" shelf; the other (`hasTournamentHistory`)
   *  left with it (2026-08-16), because a signal nothing reads is not free — it cost three queries,
   *  one of them sequential, on every coaching-assignment load. */
  hasTryoutSignal: boolean;
}

type CoachingAssignmentRow = {
  id: string;
  team_id: string;
  program_year_id: string;
  coach_role: string;
  capabilities?: AssistantCapabilityGrants | null;
  rep_teams?: {
    name?: string | null; slug?: string | null; color?: string | null; sport?: string | null;
    crest_aspect?: number | string | null; crest_version?: string | null;
  } | null;
  rep_program_years?: { name?: string | null; status?: RepProgramYearStatus | null } | null;
};

async function getCoachingBadges(
  programYearIds: string[],
): Promise<Map<string, { overdueInstallments: number; upcomingEventsCount: number }>> {
  const result = new Map<string, { overdueInstallments: number; upcomingEventsCount: number }>();
  if (programYearIds.length === 0) return result;
  for (const id of programYearIds) result.set(id, { overdueInstallments: 0, upcomingEventsCount: 0 });

  const today      = tournamentToday();
  const sevenDays  = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  // Overdue allocation installments (org→team splits)
  const { data: splitRows } = await supabaseAdmin
    .from('rep_allocation_splits')
    .select('id, program_year_id')
    .in('program_year_id', programYearIds);
  const splitIds = (splitRows ?? []).map((r: any) => r.id as string);
  const splitToYear = Object.fromEntries((splitRows ?? []).map((r: any) => [r.id, r.program_year_id]));

  if (splitIds.length > 0) {
    const { data: allocInst } = await supabaseAdmin
      .from('rep_allocation_installments')
      .select('split_id, amount, credited_amount')
      .in('split_id', splitIds)
      .lt('due_date', today)
      .is('paid_at', null)
      // The club's one overdue rule (Club Tier Stage 3a): a payment the coach has SENT is waiting on
      // the club, not overdue (lib/club-money-figures.ts `clubInstallmentState`).
      .is('sent_at', null);
    for (const row of allocInst ?? []) {
      // A payment a credit covers whole is owed by nobody (Club Tier Stage 11d — `clubInstallmentState` 'credited').
      if (Number((row as any).credited_amount ?? 0) >= Number((row as any).amount)) continue;
      const yearId = splitToYear[(row as any).split_id];
      if (yearId && result.has(yearId)) result.get(yearId)!.overdueInstallments++;
    }
  }

  // Overdue player dues installments
  const { data: scheduleRows } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .select('id, program_year_id')
    .in('program_year_id', programYearIds);
  const scheduleIds = (scheduleRows ?? []).map((r: any) => r.id as string);
  const scheduleToYear = Object.fromEntries((scheduleRows ?? []).map((r: any) => [r.id, r.program_year_id]));

  if (scheduleIds.length > 0) {
    const { data: duesInst } = await supabaseAdmin
      .from('rep_player_dues_installments')
      .select('schedule_id')
      .in('schedule_id', scheduleIds)
      .lt('due_date', today)
      .is('paid_at', null);
    for (const row of duesInst ?? []) {
      const yearId = scheduleToYear[(row as any).schedule_id];
      if (yearId && result.has(yearId)) result.get(yearId)!.overdueInstallments++;
    }
  }

  // Upcoming events in next 7 days
  const { data: events } = await supabaseAdmin
    .from('rep_team_events')
    .select('program_year_id')
    .in('program_year_id', programYearIds)
    .gte('starts_at', new Date().toISOString())
    .lte('starts_at', sevenDays);
  for (const row of events ?? []) {
    const yearId = (row as any).program_year_id;
    if (yearId && result.has(yearId)) result.get(yearId)!.upcomingEventsCount++;
  }

  return result;
}

export interface CoachTeamMilestones {
  /** Any saved lineup this season — NOT "the next game has one". */
  hasLineup: boolean;
  /** An announcement that actually went out (drafts don't count). */
  hasSentAnnouncement: boolean;
  /** A season budget OR a dues schedule — either one means money is under way. */
  moneyStarted: boolean;
  assistants: number;
  teamDocuments: number;
}

/**
 * The "first week" milestones behind the Overview progress trail (Coach Portal Batch 2, P0 #6).
 *
 * Deliberately scoped to the signals the Overview CANNOT already derive — roster and event counts
 * are omitted because that page fetches both anyway for other reasons, and a second count would be
 * a duplicate source of the same truth.
 *
 * Fixes the one dishonest signal: the Overview used to decide "lineup done?" from whether the NEXT
 * event had a lineup, which reads `null` whenever the next event is a practice — so a coach who
 * had already built lineups was shown an unfinished step. Here it's "has this team ever saved a
 * lineup this season", which is what the step actually claims.
 *
 * Read-only and fail-soft: any one query erroring leaves that milestone at its zero value rather
 * than breaking a coach's landing page. Capability filtering happens in the route, not here.
 */
export async function getCoachTeamMilestones(
  programYearId: string,
  teamId: string,
): Promise<CoachTeamMilestones> {
  const countHead = { count: 'exact' as const, head: true };

  const [
    lineupEventIds, announcements, dues, programYear, budgetLines, assistants, documents,
  ] = await Promise.all([
    // Reuses the SAME definition of "has a lineup" as the Lineups page's readiness chips: a lineup
    // row alone isn't enough, because opening the builder auto-seeds every player into the batting
    // order with no positions and saving that writes a row. Counting rows would have marked the
    // step done for a coach who never assigned a single position — the exact false "done" this
    // milestone exists to avoid. Fails soft: an error here reads as "no lineup yet". Empty
    // fieldPositions is fine — this only reads the not_started/other split, which doesn't consult
    // fieldPositions (this call site has no sport to hand in, and doesn't need one).
    getRepTeamLineupReadinessByEvent(programYearId, []).then(
      ({ statusByEvent }) => Object.keys(statusByEvent).filter(id => statusByEvent[id] !== 'not_started'),
    ).catch(e => {
      console.error('[getCoachTeamMilestones] lineup query failed (treated as not started):', e?.message);
      return [] as string[];
    }),
    // `sent_at` is NOT NULL, so it can't distinguish a send from a draft (and there are no draft
    // rows — drafts live in client state). `sent_count > 0` is the real "a family was told" signal:
    // an announcement whose every recipient bounced should not tick this step.
    supabaseAdmin.from('rep_team_announcements').select('id', countHead)
      .eq('program_year_id', programYearId).gt('sent_count', 0),
    supabaseAdmin.from('rep_player_dues_schedules').select('id', countHead)
      .eq('program_year_id', programYearId),
    supabaseAdmin.from('rep_program_years').select('budget_amount')
      .eq('id', programYearId).maybeSingle(),
    // ⚠ An ESTIMATED total is no longer the only way to start a budget — and since 2026-08-12 it
    // is optional and clearable, so a coach who itemizes six lines and never estimates had this
    // milestone reading "not started" over a finished budget. Any budget line counts.
    supabaseAdmin.from('rep_budget_lines').select('id', countHead)
      .eq('program_year_id', programYearId),
    supabaseAdmin.from('rep_team_coaches').select('id', countHead)
      .eq('program_year_id', programYearId).eq('coach_role', 'assistant_coach'),
    // Team-owned templates only (the org's shared library isn't this team's doing), and only
    // ACTIVE ones — the Documents page filters archived templates out, so counting them would
    // report "1 document" over an empty page.
    supabaseAdmin.from('rep_document_templates').select('id', countHead)
      .eq('team_id', teamId).eq('is_active', true),
  ]);

  for (const [label, result] of Object.entries({ announcements, dues, programYear, budgetLines, assistants, documents })) {
    if (result.error) console.error(`[getCoachTeamMilestones] ${label} query failed (treated as not started):`, result.error.message);
  }

  return {
    hasLineup: lineupEventIds.length > 0,
    hasSentAnnouncement: (announcements.count ?? 0) > 0,
    moneyStarted: (dues.count ?? 0) > 0
      || (budgetLines.count ?? 0) > 0
      || (programYear.data as { budget_amount?: number | null } | null)?.budget_amount != null,
    assistants: assistants.count ?? 0,
    teamDocuments: documents.count ?? 0,
  };
}

/**
 * Which of these seasons already have a tryout workspace — `rep_tryouts` is 1:1 with a program year
 * and the row is written the first time a coach opens the tryouts area, so the presence of one is
 * "this team has run a tryout here". One batched read; never writes.
 *
 * ⚠ **This used to answer two questions and now answers one.** It was `getCoachingNavSignals`, and
 * its second signal (`hasTournamentHistory`) existed only to decide whether the sidebar showed
 * Tournaments in its group or demoted it to an "Explore" shelf. That shelf was deleted 2026-08-15
 * (the sidebar no longer rearranges itself), which left the signal with no reader — and it was not
 * free: three more queries, one of which had to wait for another's output, on a page-load-critical
 * path taken on every coaching-assignment load. Removed 2026-08-16. If a future surface needs
 * "has this rep team ever registered for a tournament", `getMergedTournamentHistoryForRepTeam`
 * (lib/basic-coach-teams.ts) already answers it properly, across both bridges.
 */
async function getCoachingTryoutSignals(programYearIds: string[]): Promise<Set<string>> {
  const ids = [...new Set(programYearIds)];
  if (ids.length === 0) return new Set();
  const { data, error } = await supabaseAdmin
    .from('rep_tryouts')
    .select('program_year_id')
    .in('program_year_id', ids);
  if (error) console.error('[getCoachingTryoutSignals] tryout signal query failed (treated as no tryout):', error.message);
  return new Set((data ?? []).map((r: any) => r.program_year_id as string));
}

/** Options shared by the two assignment lookups. `isTeamWorkspace` lets a caller that
 *  already resolved the org (getAuthContext has account_kind/plan_id in hand) skip the
 *  redundant organizations round-trip these functions otherwise make. */
export interface CoachAssignmentLookupOpts {
  isTeamWorkspace?: boolean;
}

type CoachAssignmentBaseRow = CoachingAssignmentRow & {
  rep_program_years?: { name?: string | null; status?: RepProgramYearStatus | null; year?: number | null; team_name?: string | null } | null;
};

/** The crest's shape and version off the joined team (JSON paths into `pdf_settings`: the picture itself never rides along). */
function crestOf(r: CoachingAssignmentRow): { teamCrestAspect: number | null; teamCrestVersion: string | null } {
  const aspect = Number(r.rep_teams?.crest_aspect);
  const version = r.rep_teams?.crest_version;
  return {
    teamCrestAspect: Number.isFinite(aspect) && aspect > 0 ? aspect : null,
    teamCrestVersion: typeof version === 'string' && version ? version : null,
  };
}

/**
 * Shared base of the active + closed assignment lookups: org entitlement posture, the
 * rep_team_coaches join, the status filter, and (for standalone workspaces) the
 * entitled-team filter. The two public functions diverge only in which statuses they
 * accept and what they decorate on top (badges/nav signals vs sort/dedupe).
 */
async function loadCoachAssignmentRows(
  orgId: string,
  userId: string,
  statuses: RepProgramYearStatus[],
  opts?: CoachAssignmentLookupOpts,
): Promise<CoachAssignmentBaseRow[]> {
  let isTeamWorkspace = opts?.isTeamWorkspace;
  if (isTeamWorkspace === undefined) {
    const { data: orgAccessRow, error: orgAccessError } = await supabaseAdmin
      .from('organizations')
      .select('account_kind, plan_id')
      .eq('id', orgId)
      .maybeSingle();
    if (orgAccessError) throw orgAccessError;
    isTeamWorkspace = isTeamWorkspaceOrg({ accountKind: orgAccessRow?.account_kind, planId: orgAccessRow?.plan_id });
  }

  const { data, error } = await supabaseAdmin
    .from('rep_team_coaches')
    .select(`
      id,
      team_id,
      program_year_id,
      coach_role,
      capabilities,
      rep_teams!team_id ( name, slug, color, sport, crest_aspect:pdf_settings->logoAspect, crest_version:pdf_settings->>logoVersion ),
      rep_program_years!program_year_id ( name, status, year, team_name )
    `)
    .eq('org_id', orgId)
    .eq('user_id', userId);
  if (error) throw error;

  const rows = (data ?? []) as CoachAssignmentBaseRow[];
  const filtered = rows.filter(r => {
    const s = r.rep_program_years?.status;
    return !!s && statuses.includes(s);
  });

  // Same entitlement posture for both lookups: a lapsed standalone workspace doesn't keep
  // serving its portal — not for live seasons, and not through the back door of closed ones.
  const entitledTeamIds = isTeamWorkspace
    ? await getActiveTeamEntitledRepTeamIds(orgId)
    : null;
  return entitledTeamIds
    ? filtered.filter(r => entitledTeamIds.has(r.team_id))
    : filtered;
}

export async function getCoachingAssignmentsForUser(
  orgId: string,
  userId: string,
  opts?: CoachAssignmentLookupOpts,
): Promise<CoachingAssignment[]> {
  // Shared across the parts of the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`); else reads.
  return sharedRead('getCoachingAssignmentsForUser', [orgId, userId, opts ?? null], () => readCoachingAssignmentsForUser(orgId, userId, opts));
}

async function readCoachingAssignmentsForUser(
  orgId: string,
  userId: string,
  opts?: CoachAssignmentLookupOpts,
): Promise<CoachingAssignment[]> {
  const accessible = await loadCoachAssignmentRows(orgId, userId, ['draft', 'active'], opts);

  const programYearIds = accessible.map(r => r.program_year_id);
  // Independent of one another, and both on the path every coach load waits for — so they go
  // together rather than one after the other.
  const [badges, tryoutYears] = await Promise.all([
    getCoachingBadges(programYearIds),
    getCoachingTryoutSignals(programYearIds),
  ]);

  return accessible.map(r => ({
    coachId: r.id,
    teamId: r.team_id,
    teamName: r.rep_teams?.name ?? '',
    teamSlug: r.rep_teams?.slug ?? '',
    teamColor: r.rep_teams?.color ?? null,
    ...crestOf(r),
    teamSport: r.rep_teams?.sport ?? DEFAULT_SPORT,
    programYearId: r.program_year_id,
    programYearName: r.rep_program_years?.name ?? '',
    programYearYear: r.rep_program_years?.year ?? null,
    programYearStatus: r.rep_program_years?.status as RepProgramYearStatus,
    coachRole: r.coach_role as 'head_coach' | 'assistant_coach',
    capabilities: resolveCoachCapabilities(
      r.coach_role as 'head_coach' | 'assistant_coach',
      r.capabilities ?? null,
    ),
    overdueInstallments:  badges.get(r.program_year_id)?.overdueInstallments  ?? 0,
    upcomingEventsCount:  badges.get(r.program_year_id)?.upcomingEventsCount   ?? 0,
    hasTryoutSignal:      tryoutYears.has(r.program_year_id),
  }));
}

/**
 * A coaching assignment on a CLOSED (completed/archived) program year. Deliberately a SEPARATE
 * lookup from `getCoachingAssignmentsForUser`: the active list feeds ~49 write-capable routes that
 * all assume "visible = writable", so closed seasons must never flow through it.
 *
 * ── M1 (2026-08-16): these rows GRANT nothing any more. ──
 * Access truth is `rep_team_staff_memberships` (lib/coach-membership.ts); a closed row is the
 * RECORD that this person coached that season, and this lookup exists so the shell can LIST a
 * member's finished seasons. It therefore filters to teams where the caller holds an ACTIVE
 * membership — an ex-coach's closed rows stay in the record but stop appearing anywhere, which
 * is the "removing a coach removes them" half of the ruling. The membership check is inlined
 * here (not imported from coach-membership.ts) because that module imports THIS one.
 */
export interface ClosedCoachingAssignment {
  teamId: string;
  /** The team's name TODAY: the team switcher names the team a coach goes to. */
  teamName: string;
  /** The name the team played under in THIS closed season (Stage 8 follow-ups, Session 6): the closed-season page, its
   *  certificates and printouts read this one. */
  seasonTeamName: string;
  teamColor: string | null;
  teamCrestAspect?: number | null;
  teamCrestVersion?: string | null;
  teamSport: string;
  programYearId: string;
  programYearName: string;
  programYearYear: number | null;
  programYearStatus: RepProgramYearStatus;
  coachRole: 'head_coach' | 'assistant_coach';
  capabilities: CoachCapabilities;
}

export async function getClosedCoachingAssignmentsForUser(
  orgId: string,
  userId: string,
  opts?: CoachAssignmentLookupOpts,
): Promise<ClosedCoachingAssignment[]> {
  // The record rows and the membership filter are independent — one round trip, not two.
  // M1: only teams the caller CURRENTLY staffs list their finished seasons (see the JSDoc).
  const [accessible, membershipResult] = await Promise.all([
    loadCoachAssignmentRows(orgId, userId, ['completed', 'archived'], opts),
    supabaseAdmin
      .from('rep_team_staff_memberships')
      .select('team_id')
      .eq('org_id', orgId)
      .eq('user_id', userId)
      .eq('status', 'active'),
  ]);
  if (accessible.length === 0) return [];
  if (membershipResult.error) throw membershipResult.error;
  const memberTeamIds = new Set((membershipResult.data ?? []).map(r => r.team_id as string));

  return accessible
    .filter(r => memberTeamIds.has(r.team_id))
    .map(r => ({
      teamId: r.team_id,
      teamName: r.rep_teams?.name ?? '',
      seasonTeamName: stampedTeamName(r.rep_program_years?.team_name, r.rep_teams?.name, ''),
      teamColor: r.rep_teams?.color ?? null,
      ...crestOf(r),
      teamSport: r.rep_teams?.sport ?? DEFAULT_SPORT,
      programYearId: r.program_year_id,
      programYearName: r.rep_program_years?.name ?? '',
      programYearYear: r.rep_program_years?.year ?? null,
      programYearStatus: (r.rep_program_years?.status ?? 'completed') as RepProgramYearStatus,
      coachRole: r.coach_role as 'head_coach' | 'assistant_coach',
      capabilities: resolveCoachCapabilities(
        r.coach_role as 'head_coach' | 'assistant_coach',
        r.capabilities ?? null,
      ),
    }))
    // Newest season first — per team, the first entry is "the season that just ended".
    .sort((a, b) => (b.programYearYear ?? 0) - (a.programYearYear ?? 0));
}

/** Shared across the parts of the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`); else reads.
 *  `strict`: a failed read THROWS instead of reading as no season (a reader that says "nothing" out loud: Today). */
export async function getActiveRepProgramYear(teamId: string, { strict = false }: { strict?: boolean } = {}): Promise<RepProgramYear | null> {
  if (strict) return readActiveRepProgramYear(teamId, true);
  return sharedRead('getActiveRepProgramYear', [teamId], () => readActiveRepProgramYear(teamId));
}

async function readActiveRepProgramYear(teamId: string, strict = false): Promise<RepProgramYear | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('team_id', teamId)
    .in('status', ['draft', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error && strict) throw error;
  if (error) return null;
  if (!data) return null;
  return mapRepProgramYear(data);
}

/** The team's most recently closed (completed/archived) season — the Season's End default year. */
export async function getLatestClosedRepProgramYear(teamId: string): Promise<RepProgramYear | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('team_id', teamId)
    .in('status', ['completed', 'archived'])
    .order('year', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  if (!data) return null;
  return mapRepProgramYear(data);
}

// Tryout Registrations

function mapRepTryoutRegistration(r: any): RepTryoutRegistration {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    childId: r.child_id,
    playerFirstName: r.player_first_name,
    playerLastName: r.player_last_name,
    playerDateOfBirth: r.player_date_of_birth,
    playerNotes: r.player_notes,
    lastSeasonTeam: r.last_season_team ?? null,
    guardianFirstName: r.guardian_first_name,
    guardianLastName: r.guardian_last_name,
    guardianEmail: r.guardian_email,
    guardianPhone: r.guardian_phone,
    status: r.status,
    adminNotes: r.admin_notes,
    consentDataCollection: r.consent_data_collection ?? null,
    consentEmailComms: r.consent_email_comms ?? null,
    consentEligibility: r.consent_eligibility ?? null,
    consentAt: r.consent_at ?? null,
    consentIp: r.consent_ip ?? null,
    bibNumber: r.bib_number ?? null,
    isCheckedIn: r.is_checked_in ?? false,
    checkedInAt: r.checked_in_at ?? null,
    offerSentAt: r.offer_sent_at ?? null,
    // Sticky (mig 223) — stamped by trigger on the first transition to 'offered' and never
    // cleared. NOT the same fact as offer_sent_at above, which clearTryoutOffer wipes.
    firstOfferedAt: r.first_offered_at ?? null,
    offerExpiresAt: r.offer_expires_at ?? null,
    offerResponse: r.offer_response ?? null,
    offerRespondedAt: r.offer_responded_at ?? null,
    submittedAt: r.submitted_at,
    updatedAt: r.updated_at,
  };
}

function mapRepTryout(r: any): RepTryout {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    isAnonymous: r.is_anonymous ?? true,
    namesShownAt: r.names_shown_at ?? null,
    scoresLockedAt: r.scores_locked_at ?? null,
    scoresLockedBy: r.scores_locked_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapRepTryoutSession(r: any): RepTryoutSession {
  return {
    id: r.id,
    tryoutId: r.tryout_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    startsAt: r.starts_at,
    endsAt: r.ends_at ?? null,
    location: r.location ?? null,
    locationAddress: r.location_address ?? null,
    fieldNumber: r.field_number ?? null,
    orgVenueId: r.org_venue_id ?? null,
    orgVenueFacilityId: r.org_venue_facility_id ?? null,
    label: r.label ?? null,
    status: r.status ?? 'scheduled',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTryoutRegistrations(programYearId: string): Promise<RepTryoutRegistration[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('submitted_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutRegistration);
}

export async function getRepTryoutRegistration(regId: string): Promise<RepTryoutRegistration | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .select('*')
    .eq('id', regId)
    .single();
  if (error) return null;
  return mapRepTryoutRegistration(data);
}

export async function createRepTryoutRegistration(fields: {
  programYearId: string;
  teamId: string;
  orgId: string;
  playerFirstName: string;
  playerLastName: string;
  playerDateOfBirth?: string | null;
  playerNotes?: string | null;
  /** Free-text claim about last season (mig 265). Omit entirely when nobody was asked — see the
   *  column comment: NULL and '' mean different things and only the coach's form writes it. */
  lastSeasonTeam?: string | null;
  guardianFirstName: string;
  guardianLastName: string;
  guardianEmail: string;
  guardianPhone?: string | null;
  // Consent capture (Phase 1.1). consentAt/consentIp are stamped server-side by the caller.
  consentDataCollection?: boolean | null;
  consentEmailComms?: boolean | null;
  consentEligibility?: boolean | null;
  consentAt?: string | null;
  consentIp?: string | null;
}): Promise<RepTryoutRegistration> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .insert({
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      player_first_name: fields.playerFirstName,
      player_last_name: fields.playerLastName,
      player_date_of_birth: fields.playerDateOfBirth ?? null,
      player_notes: fields.playerNotes ?? null,
      last_season_team: fields.lastSeasonTeam ?? null,
      guardian_first_name: fields.guardianFirstName,
      guardian_last_name: fields.guardianLastName,
      guardian_email: normalizeGuardianEmailRequired(fields.guardianEmail),
      guardian_phone: fields.guardianPhone ?? null,
      consent_data_collection: fields.consentDataCollection ?? null,
      consent_email_comms: fields.consentEmailComms ?? null,
      consent_eligibility: fields.consentEligibility ?? null,
      consent_at: fields.consentAt ?? null,
      consent_ip: fields.consentIp ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutRegistration(data);
}

export async function updateRepTryoutRegistrationStatus(
  regId: string,
  status: RepTryoutRegistrationStatus,
  adminNotes?: string | null,
): Promise<RepTryoutRegistration> {
  const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
  if (adminNotes !== undefined) patch.admin_notes = adminNotes;
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .update(patch)
    .eq('id', regId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutRegistration(data);
}

/** Optional roster fields set at accept time (identity/guardian are carried from the registration). */
export interface TryoutAcceptRosterFields {
  playerNumber?: string | null;
  primaryPosition?: string | null;
  jerseySize?: string | null;
}

/** Optional dues schedule attached at accept time. Amounts are dollars; records what's owed (no charge). */
export interface TryoutAcceptDues {
  totalAmount: number;
  notes?: string | null;
  installments: Array<{ installmentNumber?: number; amount: number; dueDate: string }>;
}

/** `already_on_roster`: the sign-up's child is already on this season's roster (mig 438's one-child-per-season index —
 *  a race past the routes' own check, Stage 14 S3). */
type TryoutAcceptErrorCode = 'not_found' | 'not_offered' | 'dues_invalid' | 'season_not_live' | 'already_on_roster';

/** Typed accept failures the routes translate to 404/409/400 (rather than a bare 500). */
export class TryoutAcceptError extends Error {
  code: TryoutAcceptErrorCode;
  /** The HTTP status every caller answers with — one mapping, not one per route. */
  httpStatus: number;
  constructor(code: TryoutAcceptErrorCode, message: string) {
    super(message);
    this.name = 'TryoutAcceptError';
    this.code = code;
    this.httpStatus = code === 'not_found' ? 404 : code === 'dues_invalid' ? 400 : 409;
  }
}

/**
 * Wipe any leftover offer-link state on a registration. HYGIENE ONLY as of 2026-08-26: the family
 * self-serve Accept/Decline loop was retired with the tryout decision emails (owner ruling — a rep
 * offer is a custom letter the family signs, so the platform sends nothing on a coach's behalf).
 * Nothing mints these columns any more; this exists so a token left on an existing row by the old
 * loop is cleared on the row's next transition and can never resolve.
 */
export async function clearTryoutOffer(regId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .update({
      offer_token_hash: null,
      offer_sent_at: null,
      offer_expires_at: null,
      offer_response: null,
      offer_responded_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', regId);
  if (error) throw error;
}

/**
 * Accept an OFFERED tryout registration onto the roster — atomically. Delegates the multi-table write
 * (roster insert + status='accepted' + optional dues schedule/installments) to the mig-169 RPC so a
 * mid-way failure rolls back cleanly instead of half-landing a player. Caller-agnostic: the admin
 * route and the coach route both reuse it (auth is enforced by the caller).
 *
 * With no opts the behaviour matches the pre-2B.4 admin accept exactly (roster + status, no dues) —
 * but now transactional and guarded against a double-accept race.
 */
export async function acceptTryoutAndAddToRoster(
  regId: string,
  opts?: { roster?: TryoutAcceptRosterFields; dues?: TryoutAcceptDues | null },
): Promise<{ registration: RepTryoutRegistration; player: RepRosterPlayer }> {
  /* ⚠ ONLY ONTO THE TEAM'S LIVE SEASON (Club Tier B07, Stage 2). The club's tryout page acted on the
     URL's season and never checked its state, so an admin could accept a player onto a FINISHED
     season's roster — a record. Checked here, where both the club's and the coach's accept arrive,
     so neither door can skip it. ⚠ A check-then-act: a season closed in the same instant as an
     accept can still take the player (the database step is unchanged, and closing the gap needs the
     RPC itself to re-check — recorded in the plan, not built). */
  const { data: regRow, error: regErr } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .select('team_id, program_year_id')
    .eq('id', regId)
    .maybeSingle<{ team_id: string; program_year_id: string }>();
  if (regErr) throw regErr;
  if (!regRow) throw new TryoutAcceptError('not_found', 'Tryout registration not found');
  const liveYear = await getActiveRepProgramYear(regRow.team_id);
  if (!liveYear || liveYear.id !== regRow.program_year_id) {
    throw new TryoutAcceptError(
      'season_not_live',
      'This application belongs to a season that isn’t running, so the player can’t be added to its roster.',
    );
  }

  const pRoster = opts?.roster
    ? {
        playerNumber: opts.roster.playerNumber ?? null,
        primaryPosition: opts.roster.primaryPosition ?? null,
        jerseySize: opts.roster.jerseySize ?? null,
      }
    : null;

  const pDues = opts?.dues
    ? {
        totalAmount: opts.dues.totalAmount,
        notes: opts.dues.notes ?? null,
        installments: opts.dues.installments.map((i, idx) => ({
          installmentNumber: i.installmentNumber ?? idx + 1,
          amount: i.amount,
          dueDate: i.dueDate,
        })),
      }
    : null;

  const { data, error } = await supabaseAdmin.rpc('accept_tryout_and_create_dues', {
    p_reg_id: regId,
    p_roster: pRoster,
    p_dues: pDues,
  });

  if (error) {
    const msg = error.message || '';
    if (msg.includes('tryout_accept_reg_not_found')) throw new TryoutAcceptError('not_found', 'Tryout registration not found');
    if (msg.includes('tryout_accept_not_offered')) throw new TryoutAcceptError('not_offered', 'This applicant is no longer awaiting acceptance.');
    if (msg.includes('tryout_accept_dues_invalid')) throw new TryoutAcceptError('dues_invalid', 'The fee schedule is invalid — installments must sum to the total.');
    if (error.code === '23505' && `${msg} ${error.details ?? ''}`.includes('rep_roster_players_one_child_per_season')) {
      throw new TryoutAcceptError('already_on_roster', 'This player is already on this season’s roster.');
    }
    throw error;
  }

  const playerId = (data as { playerId?: string } | null)?.playerId;
  const [registration, player] = await Promise.all([
    getRepTryoutRegistration(regId),
    playerId ? getRepRosterPlayer(playerId) : Promise.resolve(null),
  ]);
  if (!registration || !player) throw new Error('Accept committed but reloading the record failed');
  return { registration, player };
}

/**
 * Everything that would be DESTROYED if this roster player were deleted — as words a coach reads.
 *
 * ⚠⚠ THIS EXISTS BECAUSE THE DATABASE WILL NOT WARN YOU. Twenty tables reference
 * `rep_roster_players`, and almost every one is `ON DELETE CASCADE`, so deleting a player silently
 * takes their dues payments, fundraiser credits, attendance, lineup slots, awards, development
 * goals and measurables, documents and family links with them. Postgres does it quietly and
 * reports success. Undoing a tryout acceptance is a coach correcting a mis-tap, not a request to
 * erase a season — so the undo asks THIS first and refuses when the answer is not empty.
 *
 * Deliberately a hand-maintained list rather than a schema walk: a new child table should have to
 * be considered here on purpose. If you add one that a coach would miss, add it to this list in the
 * same change.
 */
/**
 * ⚠⚠ THE COLUMN NAME IS PER-TABLE AND MUST NOT BE ASSUMED. The first version of this list hardcoded
 * `player_id` for every table. `rep_player_tryout_baselines` names its FK `roster_player_id` and has
 * no `player_id` column at all, so that one query errored on EVERY call — and because a failed check
 * is (correctly) treated as a blocker, Undo refused 100% of the time. The feature was dead on
 * arrival and the fail-closed choice is the only reason it was not silently deleting instead.
 * Caught by /review 2026-08-26. Verify a new entry's column against the SCHEMA, never by pattern.
 */
const ROSTER_PLAYER_DEPENDENTS: { table: string; column: string; label: string }[] = [
  { table: 'rep_dues_payments',             column: 'player_id',        label: 'a recorded payment' },
  { table: 'rep_dues_credits',              column: 'player_id',        label: 'a dues credit' },
  { table: 'rep_dues_payouts',              column: 'player_id',        label: 'a payout' },
  { table: 'rep_player_dues_schedules',     column: 'player_id',        label: 'a fee schedule' },
  // Its own direct cascade off the roster player, NOT merely inherited via the schedule above —
  // a second independent path, so it is guarded on its own terms.
  { table: 'rep_player_dues_installments',  column: 'player_id',        label: 'a dues installment' },
  { table: 'rep_fundraiser_entries',        column: 'player_id',        label: 'fundraiser credit' },
  { table: 'rep_team_event_attendance',     column: 'player_id',        label: 'attendance' },
  { table: 'rep_team_lineup_entries',       column: 'player_id',        label: 'a lineup spot' },
  { table: 'rep_player_awards',             column: 'player_id',        label: 'an award' },
  { table: 'rep_player_development_goals',  column: 'player_id',        label: 'a development goal' },
  { table: 'rep_player_measurables',        column: 'player_id',        label: 'a test result' },
  { table: 'rep_player_tryout_baselines',   column: 'roster_player_id', label: 'a development baseline' },
  { table: 'rep_player_documents',          column: 'player_id',        label: 'a document' },
  { table: 'rep_season_refund_adjustments', column: 'player_id',        label: 'a season settlement entry' },
  { table: 'family_links',                  column: 'player_id',        label: 'a linked family' },
  // ⚠ These four were missing until Club Tier Stage 14 S2 (2026-11-04): migrations 295/296 write
  // `create table … references` in lower case, which the completeness scan in
  // tests/unit/roster-delete-guard.test.ts could not see, so an entry holding only a coach's dated
  // notes, observations, goal reviews or not-assessed marks passed this check and lost them.
  { table: 'rep_player_notes',              column: 'player_id',        label: 'a note' },
  { table: 'rep_player_observations',       column: 'player_id',        label: 'an observation' },
  { table: 'rep_development_goal_reviews',  column: 'player_id',        label: 'a goal review' },
  { table: 'rep_evaluation_not_assessed',   column: 'player_id',        label: 'an evaluation mark' },
  // Found by the same now case-insensitive scan: mig 268 writes it in lower case too. A sponsor's
  // agreed split naming this family — the money is in rep_dues_credits, but the agreement is a record.
  { table: 'rep_fundraiser_credit_plan',    column: 'player_id',        label: 'a sponsor credit share' },
];

export async function rosterPlayerDependencies(playerId: string): Promise<string[]> {
  const simple = await Promise.all(ROSTER_PLAYER_DEPENDENTS.map(async ({ table, column, label }) => {
    const { count, error } = await supabaseAdmin
      .from(table)
      .select('id', { count: 'exact', head: true })
      .eq(column, playerId);
    // A read that FAILS must not read as "nothing there" — that is how a guard waves through the
    // very deletion it exists to stop. Surface it as a blocker rather than swallowing it.
    if (error) return `${label} (could not be checked)`;
    return (count ?? 0) > 0 ? label : null;
  }));

  // Continuity links cannot ride the loop above: the roster player is referenced by TWO columns
  // (this season's side and the prior season's side), through a COMPOSITE key with team_id. It is
  // the record of a coach CONFIRMING that this year's player is last year's player — the spine of
  // the multi-season development history — and it cascades, so losing it silently is the worst
  // outcome on this list.
  const links = await supabaseAdmin
    .from('rep_player_continuity_links')
    .select('id', { count: 'exact', head: true })
    .or(`current_roster_id.eq.${playerId},prior_roster_id.eq.${playerId}`);
  const linkLabel = links.error
    ? 'a confirmed returning-player link (could not be checked)'
    : (links.count ?? 0) > 0 ? 'a confirmed returning-player link' : null;

  return [...simple, linkLabel].filter((x): x is string => x !== null);
}

/**
 * Put an accepted tryout candidate back on the decision board: remove the roster player their
 * acceptance created, and return the registration to 'offered'.
 *
 * Caller MUST have checked `rosterPlayerDependencies` first — this does not re-check, because the
 * route needs the labels to explain the refusal.
 *
 * ⚠ Ordering is deliberate and makes a half-failure SELF-HEALING: the roster row goes first, the
 * status second. If the second write fails, the candidate is left 'accepted' with no roster player,
 * and running undo again finds no player and simply reverts the status. The reverse order would
 * leave an 'offered' candidate still sitting on the roster, which a second accept would duplicate.
 */
export async function undoTryoutAcceptance(regId: string): Promise<RepTryoutRegistration> {
  const { data: rows, error: findErr } = await supabaseAdmin
    .from('rep_roster_players')
    .select('id')
    .eq('tryout_registration_id', regId);
  if (findErr) throw findErr;

  for (const row of rows ?? []) {
    const { error } = await supabaseAdmin.from('rep_roster_players').delete().eq('id', row.id);
    if (error) throw error;
  }

  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .update({ status: 'offered', updated_at: new Date().toISOString() })
    .eq('id', regId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutRegistration(data);
}

/** Candidate day-of check-in / bib assignment (Phase 2A). */
export async function updateRepTryoutCheckin(
  regId: string,
  fields: { isCheckedIn?: boolean; bibNumber?: string | null },
): Promise<RepTryoutRegistration> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.isCheckedIn !== undefined) {
    patch.is_checked_in = fields.isCheckedIn;
    patch.checked_in_at = fields.isCheckedIn ? new Date().toISOString() : null;
  }
  if (fields.bibNumber !== undefined) patch.bib_number = fields.bibNumber;
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .update(patch)
    .eq('id', regId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutRegistration(data);
}

// ── Tryout workspace + sessions (Phase 2A) ──────────────────────────────────

export async function getRepTryout(programYearId: string): Promise<RepTryout | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryouts')
    .select('*')
    .eq('program_year_id', programYearId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTryout(data) : null;
}

/** Lazily create the tryout workspace for a program year (1:1). Idempotent: returns the existing
 *  row if one already exists (handles the unique-constraint race). */
export async function getOrCreateRepTryout(fields: {
  programYearId: string;
  teamId: string;
  orgId: string;
}): Promise<RepTryout> {
  const existing = await getRepTryout(fields.programYearId);
  if (existing) return existing;
  const { data, error } = await supabaseAdmin
    .from('rep_tryouts')
    .insert({
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
    })
    .select()
    .single();
  if (error) {
    // Unique-violation race: another request created it first — return that row.
    const again = await getRepTryout(fields.programYearId);
    if (again) return again;
    throw error;
  }
  return mapRepTryout(data);
}

export async function updateRepTryout(
  tryoutId: string,
  fields: { isAnonymous?: boolean; namesShownAt?: string; scoresLockedAt?: string | null; scoresLockedBy?: string | null },
): Promise<RepTryout> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.isAnonymous !== undefined) patch.is_anonymous = fields.isAnonymous;
  // WRITE-ONCE BY CONSTRUCTION: the field's type admits no null, so no caller can clear the stamp
  // however carelessly it patches — and the route only sends it while the column is still empty.
  // That matters because this column is the ONLY thing standing behind the report's blind claim
  // now that `is_anonymous` can be switched back (mig 263).
  if (fields.namesShownAt !== undefined) patch.names_shown_at = fields.namesShownAt;
  if (fields.scoresLockedAt !== undefined) patch.scores_locked_at = fields.scoresLockedAt;
  if (fields.scoresLockedBy !== undefined) patch.scores_locked_by = fields.scoresLockedBy;
  const { data, error } = await supabaseAdmin
    .from('rep_tryouts')
    .update(patch)
    .eq('id', tryoutId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryout(data);
}

export async function getRepTryoutSessions(tryoutId: string): Promise<RepTryoutSession[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_sessions')
    .select('*')
    .eq('tryout_id', tryoutId)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutSession);
}

export async function getRepTryoutSessionById(sessionId: string): Promise<RepTryoutSession | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTryoutSession(data) : null;
}

export async function createRepTryoutSession(fields: {
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  startsAt: string;
  endsAt?: string | null;
  location?: string | null;
  locationAddress?: string | null;
  fieldNumber?: string | null;
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  label?: string | null;
}): Promise<RepTryoutSession> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_sessions')
    .insert({
      tryout_id: fields.tryoutId,
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      starts_at: fields.startsAt,
      ends_at: fields.endsAt ?? null,
      location: fields.location ?? null,
      location_address: fields.locationAddress ?? null,
      field_number: fields.fieldNumber ?? null,
      org_venue_id: fields.orgVenueId ?? null,
      org_venue_facility_id: fields.orgVenueFacilityId ?? null,
      label: fields.label ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutSession(data);
}

export async function updateRepTryoutSession(
  sessionId: string,
  fields: {
    startsAt?: string;
    endsAt?: string | null;
    location?: string | null;
    locationAddress?: string | null;
    fieldNumber?: string | null;
    orgVenueId?: string | null;
    orgVenueFacilityId?: string | null;
    label?: string | null;
    status?: 'scheduled' | 'cancelled';
  },
): Promise<RepTryoutSession> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.startsAt !== undefined) patch.starts_at = fields.startsAt;
  if (fields.endsAt !== undefined) patch.ends_at = fields.endsAt;
  if (fields.location !== undefined) patch.location = fields.location;
  if (fields.locationAddress !== undefined) patch.location_address = fields.locationAddress;
  if (fields.fieldNumber !== undefined) patch.field_number = fields.fieldNumber;
  if (fields.orgVenueId !== undefined) patch.org_venue_id = fields.orgVenueId;
  if (fields.orgVenueFacilityId !== undefined) patch.org_venue_facility_id = fields.orgVenueFacilityId;
  if (fields.label !== undefined) patch.label = fields.label;
  if (fields.status !== undefined) patch.status = fields.status;
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_sessions')
    .update(patch)
    .eq('id', sessionId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutSession(data);
}

export async function deleteRepTryoutSession(sessionId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_tryout_sessions')
    .delete()
    .eq('id', sessionId);
  if (error) throw error;
}

const bibValue = (b: string | null): number => (b ? parseInt(b, 10) || 0 : 0);

/** Day-of check-in candidate list (Phase 2A): active candidates (not declined/withdrawn) for a
 *  program year, with sequential bib numbers auto-assigned to any that don't have one yet (stable
 *  once assigned), sorted by bib. */
export async function getRepTryoutCheckinList(programYearId: string): Promise<RepTryoutRegistration[]> {
  const all = await getRepTryoutRegistrations(programYearId);
  let active = all.filter(r => r.status !== 'declined' && r.status !== 'withdrawn');

  const hasBib = (r: RepTryoutRegistration) => r.bibNumber != null && r.bibNumber !== '';
  let next = active.reduce((m, r) => Math.max(m, bibValue(r.bibNumber)), 0) + 1;
  const missing = active.filter(r => !hasBib(r)).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  let conflict = false;
  for (const r of missing) {
    try {
      await updateRepTryoutCheckin(r.id, { bibNumber: String(next) });
      r.bibNumber = String(next);
      next++;
    } catch {
      // A concurrent load already took this bib (unique index, mig 166) — leave this candidate for
      // the next load rather than 500. Rare (one coach/one device is the norm).
      conflict = true;
    }
  }
  if (conflict) {
    active = (await getRepTryoutRegistrations(programYearId))
      .filter(r => r.status !== 'declined' && r.status !== 'withdrawn');
  }

  return active.sort((a, b) => bibValue(a.bibNumber) - bibValue(b.bibNumber));
}

/** Read-only candidate list (active, bib-sorted) — NO bib auto-assignment. Used by the no-account
 *  evaluator token boundary so a link-holder can never trigger a write. Bib assignment stays in the
 *  coach-authenticated check-in flow (`getRepTryoutCheckinList`). */
export async function getRepTryoutCheckinListReadOnly(programYearId: string): Promise<RepTryoutRegistration[]> {
  const all = await getRepTryoutRegistrations(programYearId);
  return all
    .filter(r => r.status !== 'declined' && r.status !== 'withdrawn')
    .sort((a, b) => bibValue(a.bibNumber) - bibValue(b.bibNumber));
}

function mapRepTryoutRubric(r: any): RepTryoutRubric {
  return {
    id: r.id,
    tryoutId: r.tryout_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    name: r.name ?? null,
    scaleMax: r.scale_max ?? 5,
    categories: Array.isArray(r.categories) ? r.categories : [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTryoutRubric(tryoutId: string): Promise<RepTryoutRubric | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_rubrics')
    .select('*')
    .eq('tryout_id', tryoutId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTryoutRubric(data) : null;
}

/** Create or update the tryout's single scorecard (1 per tryout — upsert on tryout_id). */
export async function upsertRepTryoutRubric(fields: {
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  name?: string | null;
  scaleMax: number;
  categories: RepTryoutRubricCategory[];
}): Promise<RepTryoutRubric> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_rubrics')
    .upsert({
      tryout_id: fields.tryoutId,
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      name: fields.name ?? null,
      scale_max: fields.scaleMax,
      categories: fields.categories,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'tryout_id' })
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutRubric(data);
}

// Tryout Evaluator Scoring (Phase 2B.2) — no-account co-coach links + their scores.

function mapRepTryoutEvaluatorSession(r: any): RepTryoutEvaluatorSession {
  return {
    id: r.id,
    tryoutId: r.tryout_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    evaluatorName: r.evaluator_name ?? null,
    expiresAt: r.expires_at,
    revokedAt: r.revoked_at ?? null,
    createdAt: r.created_at,
  };
}

/** Mint a no-account evaluator scoring link. Caller supplies the pre-hashed token + expiry. */
export async function createRepTryoutEvaluatorSession(fields: {
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  evaluatorName?: string | null;
  tokenHash: string;
  expiresAt: string;
}): Promise<RepTryoutEvaluatorSession> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .insert({
      tryout_id: fields.tryoutId,
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      evaluator_name: fields.evaluatorName ?? null,
      token_hash: fields.tokenHash,
      expires_at: fields.expiresAt,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutEvaluatorSession(data);
}

/** All evaluator sessions for a tryout (scoreboard identity view), newest first — INCLUDING
 *  coaches' own `self:`-keyed scoring sessions (their scores are real scores). */
export async function getRepTryoutEvaluatorSessions(tryoutId: string): Promise<RepTryoutEvaluatorSession[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .select('*')
    .eq('tryout_id', tryoutId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutEvaluatorSession);
}

/** Shareable evaluator LINKS only (the Evaluators card's management view) — a coach's own
 *  self-keyed scoring session is not a link: nothing to copy, resend, or turn off. */
export async function getRepTryoutEvaluatorLinkSessions(tryoutId: string): Promise<RepTryoutEvaluatorSession[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .select('*')
    .eq('tryout_id', tryoutId)
    .not('token_hash', 'like', `${SELF_TOKEN_HASH_PREFIX}%`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutEvaluatorSession);
}

/** Resolve an evaluator session by its token hash — the no-account scoring page's only key. */
export async function getRepTryoutEvaluatorSessionByTokenHash(tokenHash: string): Promise<RepTryoutEvaluatorSession | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .select('*')
    .eq('token_hash', tokenHash)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTryoutEvaluatorSession(data) : null;
}

/** Revoke a link — a non-null revoked_at blocks all further score writes. Caller verifies ownership. */
export async function revokeRepTryoutEvaluatorSession(id: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

/** The org-membership display name for one user — how the portal names a coach anywhere it
 *  needs a label (the self-scoring identity, WI-1). Null when unset; caller picks the fallback. */
export async function getOrgMemberDisplayName(orgId: string, userId: string): Promise<string | null> {
  return (await getOrgMemberDisplayNames(orgId, [userId]))[userId] ?? null;
}

/** Re-key an evaluator link on the SAME session row — new token hash + fresh expiry, revocation
 *  cleared. The identity (and every score already attached to it) survives; minting a second row
 *  for the same person would give their opinion 2× weight in the per-category means. */
export async function reissueRepTryoutEvaluatorSession(id: string, fields: {
  tokenHash: string;
  expiresAt: string;
}): Promise<RepTryoutEvaluatorSession> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_evaluator_sessions')
    .update({ token_hash: fields.tokenHash, expires_at: fields.expiresAt, revoked_at: null })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutEvaluatorSession(data);
}

function mapRepTryoutScore(r: any): RepTryoutScore {
  return {
    id: r.id,
    evaluatorSessionId: r.evaluator_session_id,
    registrationId: r.registration_id,
    tryoutId: r.tryout_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    categoryKey: r.category_key,
    score: r.score,
    note: r.note ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Record (or overwrite) one evaluator's score for one candidate on one rubric category. */
export async function upsertRepTryoutScore(fields: {
  evaluatorSessionId: string;
  registrationId: string;
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  categoryKey: string;
  score: number;
  note?: string | null;
}): Promise<RepTryoutScore> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_scores')
    .upsert({
      evaluator_session_id: fields.evaluatorSessionId,
      registration_id: fields.registrationId,
      tryout_id: fields.tryoutId,
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      category_key: fields.categoryKey,
      score: fields.score,
      note: fields.note ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'evaluator_session_id,registration_id,category_key' })
    .select()
    .single();
  if (error) throw error;
  return mapRepTryoutScore(data);
}

/** Every score for a tryout — the head-coach dashboard aggregates these. */
export async function getRepTryoutScores(tryoutId: string): Promise<RepTryoutScore[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_scores')
    .select('*')
    .eq('tryout_id', tryoutId);
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutScore);
}

/** Scores written by one evaluator session — rehydrates their scoring page. */
export async function getRepTryoutScoresForEvaluator(evaluatorSessionId: string): Promise<RepTryoutScore[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_scores')
    .select('*')
    .eq('evaluator_session_id', evaluatorSessionId);
  if (error) throw error;
  return (data ?? []).map(mapRepTryoutScore);
}

// Roster Players

function mapRepRosterPlayer(r: any): RepRosterPlayer {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    childId: r.child_id,
    tryoutRegistrationId: r.tryout_registration_id,
    playerFirstName: r.player_first_name,
    playerLastName: r.player_last_name,
    playerDateOfBirth: r.player_date_of_birth,
    playerNumber: r.player_number,
    primaryPosition: r.primary_position ?? null,
    secondaryPosition: r.secondary_position ?? null,
    status: r.status,
    source: r.source,
    guardianFirstName: r.guardian_first_name,
    guardianLastName: r.guardian_last_name,
    guardianEmail: r.guardian_email,
    guardianPhone: r.guardian_phone,
    notes: r.notes,
    adminNotes: r.admin_notes,
    medicalNotes: r.medical_notes ?? null,
    healthConfirmedAt: r.health_confirmed_at ?? null,
    emergencyContactName: r.emergency_contact_name ?? null,
    emergencyContactPhone: r.emergency_contact_phone ?? null,
    bats: r.bats ?? null,
    throws: r.throws ?? null,
    jerseySize: r.jersey_size ?? null,
    lineupProfile: dropLegacyLineupProfileKeys((r.lineup_profile ?? null) as LineupProfile | null),
    leaveOutOfSharePictures: r.leave_out_of_share_pictures === true,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * THE TEAM'S ROSTER for a season.
 *
 * ⚠⚠ **CALL-UPS ARE EXCLUDED AT THE QUERY, AND THAT DEFAULT IS THE FEATURE** (mig 309). A call-up
 * is a player borrowed for one game; they reach a game only through `getRepCallUpsForEvent`, and
 * they must never reach dues, skills & goals, awards, documents, tryouts, family audiences, the
 * roster count, any season-long playing-time figure, Season Wrapped, the closed-season shelf or
 * next season's rollover.
 *
 * The first cut of mig 309 left this read open and relied on the ~59 callers that happen to filter
 * `status === 'active'` themselves. **That is safety by coincidence, and `/simplify` found where the
 * coincidence had already failed:** `rep-season-wrapped.ts` fed this straight into
 * `rosterCount: roster.length`, and `insights-digest.ts` fed it to the season analytics — so a
 * borrowed player would have inflated the season's roster count and landed in the fair-play figures,
 * which is the one defect this whole feature exists to prevent.
 *
 * So the exclusion lives HERE, once, where every present and future caller inherits it. The opt-in
 * exists for exactly one surface — the coach roster page, which manages the call-up list — and a
 * second caller wanting it should be read as a question, not a convenience.
 */
export async function getRepRosterPlayers(
  programYearId: string,
  opts?: { includeCallUps?: boolean },
): Promise<RepRosterPlayer[]> {
  let q = supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .eq('program_year_id', programYearId);
  if (!opts?.includeCallUps) q = q.neq('status', 'callup');
  const { data, error } = await q
    .order('display_order', { ascending: true })
    .order('player_last_name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepRosterPlayer);
}

/**
 * The children this team has marked "Leave out of share pictures" on ANY season's entry (mig 620, Coach Awards and
 * Goals Stage 4). A closed season's entries cannot be edited, so a picture of a closed season asks about the child, not
 * only about that season's entry (`entriesLeftOutOfPictures`). Team-scoped: the mark belongs to the team's entry.
 */
export async function getRepChildIdsLeftOutOfSharePictures(teamId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('child_id')
    .eq('team_id', teamId)
    .eq('leave_out_of_share_pictures', true);
  if (error) throw error;
  return new Set((data ?? []).map((r: { child_id: string | null }) => r.child_id).filter((id): id is string => !!id));
}

/**
 * ONE roster player by id — and, by the same default, **not a call-up**.
 *
 * ⚠ This closes nine side doors at once. The player page's own route was taught to 404 on a call-up
 * because it carries a control that flips `status`; but `roster/[playerId]/notes`, `/documents`,
 * `/documents/[docId]`, `/development`, `/development/goals`, `/goals/[goalId]`,
 * `/development/measurables`, the admin document routes and the shared
 * `resolveDevelopmentPlayerContext` all resolve a player through here with the same four-clause
 * ownership check and none of them knew about call-ups — so a call-up's id posted at any of them
 * would have attached a note, a document or a development goal to a borrowed player.
 * Refusing here fixes all of them without touching any of them.
 */
export async function getRepRosterPlayer(
  playerId: string,
  opts?: { includeCallUps?: boolean },
): Promise<RepRosterPlayer | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .eq('id', playerId)
    .single();
  if (error) return null;
  const player = mapRepRosterPlayer(data);
  if (player.status === 'callup' && !opts?.includeCallUps) return null;
  return player;
}

/**
 * The next free append position on a team's manual roster order. Extracted so a bulk add can read
 * it ONCE for the whole batch — the per-player read this replaces meant a 200-player paste issued
 * 200 extra queries before a single row was written.
 */
export async function getNextRepRosterDisplayOrder(programYearId: string, teamId: string): Promise<number> {
  const { data: top, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('display_order')
    .eq('program_year_id', programYearId)
    .eq('team_id', teamId)
    .order('display_order', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error; // fail loud rather than silently appending at position 0
  return ((top?.display_order as number | null | undefined) ?? -1) + 1;
}

export async function createRepRosterPlayer(fields: {
  programYearId: string;
  teamId: string;
  orgId: string;
  source?: 'tryout' | 'admin_manual';
  tryoutRegistrationId?: string | null;
  playerFirstName: string;
  playerLastName: string | null;
  playerDateOfBirth?: string | null;
  playerNumber?: string | null;
  primaryPosition?: string | null;
  secondaryPosition?: string | null;
  guardianFirstName?: string | null;
  guardianLastName?: string | null;
  guardianEmail?: string | null;
  guardianPhone?: string | null;
  notes?: string | null;
  adminNotes?: string | null;
  medicalNotes?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  bats?: string | null;
  throws?: string | null;
  jerseySize?: string | null;
  lineupProfile?: LineupProfile | null;
  /** L4 (mig 620): carried by the roll and the past-player picker (`carriedEntryFields`). */
  leaveOutOfSharePictures?: boolean;
  sourceBasicPlayerId?: string | null;
  /**
   * The child this entry is another season of (`org_children`, mig 435). Omit for a new child — the database's
   * `org_child_for_entry` trigger mints one (or, for an accepted tryout, takes the sign-up's). Set it ONLY from a fact or
   * a person's yes: the roll passes the carried entry's own child (Club Tier Stage 14 S2, Ask 4).
   */
  childId?: string | null;
  /**
   * What KIND of entry this is. Omit for a roster player.
   *
   * ⚠ Added with mig 309 so a call-up can be created in ONE write. The call-up route used to insert
   * an active player and immediately PATCH it to `'callup'`, which left a window in which the row
   * was a **real active roster player** — in the roster count, in the dues list, in the roster order
   * — and left a phantom active player behind if the second write failed.
   */
  status?: RepRosterStatus;
  /** Explicit append position. Omit for a single add; supply it when creating a batch. */
  displayOrder?: number;
}): Promise<RepRosterPlayer> {
  // Append new players at the end of the manual roster order (parity with the Basic roster — a coach
  // can drag-reorder afterward). mig 142 added rep_roster_players.display_order; sequential creates
  // (manual add, upgrade migration, season rollover) each append, preserving source order.
  // A caller adding MANY players at once passes an explicit `displayOrder` so the append position is
  // read once for the batch instead of re-queried per player (see getNextRepRosterDisplayOrder).
  // ⚠ A CALL-UP TAKES NO ORDER SLOT and skips this read: it is never in the roster list the order
  // describes, so burning a position would only make the reorder write shepherd a row it never shows.
  const isRosterMember = (fields.status ?? 'active') !== 'callup';
  const nextDisplayOrder = !isRosterMember
    ? 0
    : fields.displayOrder ?? await getNextRepRosterDisplayOrder(fields.programYearId, fields.teamId);

  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .insert({
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      source: fields.source ?? 'admin_manual',
      status: fields.status ?? 'active',
      tryout_registration_id: fields.tryoutRegistrationId ?? null,
      // Omitted → the trigger mints the child (never a guessed match; Ask 4). Only sent when a fact supplies it, so a
      // roster add never depends on the column existing before it has to.
      ...(fields.childId ? { child_id: fields.childId } : {}),
      player_first_name: fields.playerFirstName,
      player_last_name: fields.playerLastName,
      player_date_of_birth: fields.playerDateOfBirth ?? null,
      player_number: fields.playerNumber ?? null,
      primary_position: fields.primaryPosition ?? null,
      secondary_position: fields.secondaryPosition ?? null,
      guardian_first_name: fields.guardianFirstName ?? null,
      guardian_last_name: fields.guardianLastName ?? null,
      guardian_email: normalizeGuardianEmail(fields.guardianEmail),
      guardian_phone: fields.guardianPhone ?? null,
      notes: fields.notes ?? null,
      admin_notes: fields.adminNotes ?? null,
      medical_notes: fields.medicalNotes ?? null,
      emergency_contact_name: fields.emergencyContactName ?? null,
      emergency_contact_phone: fields.emergencyContactPhone ?? null,
      bats: fields.bats ?? null,
      throws: fields.throws ?? null,
      jersey_size: fields.jerseySize ?? null,
      lineup_profile: fields.lineupProfile ?? null,
      // Sent only when set, so an ordinary add never depends on mig 620 (its column defaults to false).
      ...(fields.leaveOutOfSharePictures ? { leave_out_of_share_pictures: true } : {}),
      display_order: nextDisplayOrder,
      source_basic_player_id: fields.sourceBasicPlayerId ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepRosterPlayer(data);
}

export async function updateRepRosterPlayer(playerId: string, fields: {
  playerFirstName?: string;
  playerLastName?: string | null;
  playerDateOfBirth?: string | null;
  playerNumber?: string | null;
  primaryPosition?: string | null;
  secondaryPosition?: string | null;
  status?: RepRosterStatus;
  guardianFirstName?: string | null;
  guardianLastName?: string | null;
  guardianEmail?: string | null;
  guardianPhone?: string | null;
  notes?: string | null;
  adminNotes?: string | null;
  medicalNotes?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  /** The once-a-season health check (mig 441): the user who confirmed, now. Only for THIS season's entry. */
  healthConfirmedBy?: string;
  bats?: string | null;
  throws?: string | null;
  jerseySize?: string | null;
  lineupProfile?: LineupProfile | null;
  leaveOutOfSharePictures?: boolean;
}): Promise<RepRosterPlayer> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.healthConfirmedBy !== undefined) {
    patch.health_confirmed_at = new Date().toISOString();
    patch.health_confirmed_by = fields.healthConfirmedBy;
  }
  if (fields.playerFirstName !== undefined) patch.player_first_name = fields.playerFirstName;
  if (fields.playerLastName !== undefined) patch.player_last_name = fields.playerLastName;
  if (fields.playerDateOfBirth !== undefined) patch.player_date_of_birth = fields.playerDateOfBirth;
  if (fields.playerNumber !== undefined) patch.player_number = fields.playerNumber;
  if (fields.primaryPosition !== undefined) patch.primary_position = fields.primaryPosition;
  if (fields.secondaryPosition !== undefined) patch.secondary_position = fields.secondaryPosition;
  if (fields.status !== undefined) patch.status = fields.status;
  if (fields.guardianFirstName !== undefined) patch.guardian_first_name = fields.guardianFirstName;
  if (fields.guardianLastName !== undefined) patch.guardian_last_name = fields.guardianLastName;
  if (fields.guardianEmail !== undefined) patch.guardian_email = normalizeGuardianEmail(fields.guardianEmail);
  if (fields.guardianPhone !== undefined) patch.guardian_phone = fields.guardianPhone;
  if (fields.notes !== undefined) patch.notes = fields.notes;
  if (fields.adminNotes !== undefined) patch.admin_notes = fields.adminNotes;
  if (fields.medicalNotes !== undefined) patch.medical_notes = fields.medicalNotes;
  if (fields.emergencyContactName !== undefined) patch.emergency_contact_name = fields.emergencyContactName;
  if (fields.emergencyContactPhone !== undefined) patch.emergency_contact_phone = fields.emergencyContactPhone;
  if (fields.bats !== undefined) patch.bats = fields.bats;
  if (fields.throws !== undefined) patch.throws = fields.throws;
  if (fields.jerseySize !== undefined) patch.jersey_size = fields.jerseySize;
  if (fields.lineupProfile !== undefined) patch.lineup_profile = fields.lineupProfile;
  if (fields.leaveOutOfSharePictures !== undefined) patch.leave_out_of_share_pictures = fields.leaveOutOfSharePictures;
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .update(patch)
    .eq('id', playerId)
    .select()
    .single();
  if (error) throw error;
  return mapRepRosterPlayer(data);
}

// ── Player profile roll-ups (Wave B) ──────────────────────────────────────────

export interface RepPlayerAttendanceSummary {
  total: number;      // sessions with attendance recorded for this player
  attending: number;
  absent: number;
  late: number;
  unknown: number;
  recent: { eventId: string; name: string; eventType: string; startsAt: string; status: string }[];
}

/**
 * ⚖ STATS COUNT STARTED EVENTS ONLY (One attendance record, owner ruling 2026-11-13, S2). Families answer upcoming events, so an
 * advance In / Out — a parent's, or a coach's — is a plan, not attendance: an event counts in no stat until its start has passed.
 * Every attendance stat read below takes this bound (the per-player summary, the team roll-up, the receipts and the month chart),
 * so the totals and the sessions behind them can never disagree about which sessions counted.
 */
/**
 * ⚠ THE ONE READ BEHIND EVERY ATTENDANCE STAT (the per-player summary, the team roll-up, the receipts and the month chart).
 * It carries both rules the stats share, so they live in one place and the three reads cannot drift apart:
 *   - the STARTED bound (taken ONCE per read, so every page of it uses the same instant), and
 *   - PAGING — a Supabase select stops at 1,000 rows without an error (a roster of ~25 players × 40+ started events passes that
 *     in a season or two), so it is read with `fetchAll` under a stable `.order('id')` that keeps the pages from skipping or
 *     repeating a row while the book is still (offset paging is not a snapshot: a row written or deleted mid-read can shift one page
 *     boundary, which is acceptable for a stat), and so the three reads cut off — if ever — at the same place.
 * `select` names the columns; the event embed must be `rep_team_events!inner(...)` so the event filters apply.
 */
async function readStartedAttendanceRows<T = any>(
  programYearId: string,
  select: string,
  narrow: { playerId?: string; eventTypes?: string[] } = {},
): Promise<T[]> {
  const now = new Date().toISOString();
  return fetchAll<T>((from, to) => {
    let query = supabaseAdmin
      .from('rep_team_event_attendance')
      .select(select)
      .eq('program_year_id', programYearId)
      .eq('rep_team_events.status', 'scheduled')
      .lte('rep_team_events.starts_at', now);
    if (narrow.playerId) query = query.eq('player_id', narrow.playerId);
    if (narrow.eventTypes) query = query.in('rep_team_events.event_type', narrow.eventTypes);
    return query.order('id', { ascending: true }).range(from, to);
  });
}

/** Season attendance for ONE player: status counts + the 10 most-recent sessions.
 *  Counts only non-cancelled events that have STARTED. */
export async function getRepPlayerAttendanceSummary(
  playerId: string, programYearId: string,
): Promise<RepPlayerAttendanceSummary> {
  const rows = await readStartedAttendanceRows(
    programYearId,
    'status, rep_team_events!inner(id, name, event_type, starts_at, status)',
    { playerId },
  );
  const summary: RepPlayerAttendanceSummary = { total: 0, attending: 0, absent: 0, late: 0, unknown: 0, recent: [] };
  for (const r of rows) {
    summary.total++;
    if (r.status === 'attending') summary.attending++;
    else if (r.status === 'absent') summary.absent++;
    else if (r.status === 'late') summary.late++;
    else summary.unknown++;
  }
  summary.recent = rows
    .filter(r => r.rep_team_events)
    .sort((a, b) => String(b.rep_team_events.starts_at).localeCompare(String(a.rep_team_events.starts_at)))
    .slice(0, 10)
    .map(r => ({
      eventId: r.rep_team_events.id,
      name: r.rep_team_events.name,
      eventType: r.rep_team_events.event_type,
      startsAt: r.rep_team_events.starts_at,
      status: r.status,
    }));
  return summary;
}

// ── Team-wide attendance reliability (Phase 4 F3) ─────────────────────────────

/** Games = competitive events; practices = practice. team_event is neither. */
/** ⚠ EXPORTED so a caller can apply the SAME bucket rule the roll-up applies, rather than
 *  re-typing the list or assuming "anything that isn't a practice is a game". The attendance
 *  route's receipts depend on agreeing with these totals exactly. */
export const ATTENDANCE_GAME_TYPES = ['league_game', 'tournament_game', 'external_tournament'];

/**
 * Season attendance reliability for EVERY player on a program year, in ONE query — the team-wide
 * roll-up behind the Roster → Attendance view. Counts only non-cancelled (scheduled) events that have
 * STARTED (an advance answer on an upcoming event is a plan, not attendance). "attended" = attending or late; "known" excludes no-reply so an untracked
 * RSVP never counts against a player. Returns a map keyed by player_id (players with no recorded
 * attendance simply won't appear — the caller shows them as "not tracked yet").
 */
export async function getRepTeamAttendanceReliability(
  programYearId: string,
): Promise<Map<string, AttendanceReliabilityEntry>> {
  const rows = await readStartedAttendanceRows<AttendanceStatRow>(programYearId, 'player_id, status, rep_team_events!inner(event_type)');

  return foldAttendanceReliability(rows, ATTENDANCE_GAME_TYPES);
}

/** One attendance mark on one event, with the event detail a receipt needs. */
export interface RepAttendanceMarkRow {
  eventId: string;
  eventName: string;
  /** Named opponent when the event has one — how a GAME receipt reads ("vs Thunder"). */
  opponent: string | null;
  eventType: string;
  startsAt: string;
  playerId: string;
  status: RepAttendanceStatus;
}

/**
 * Per-event, per-player attendance marks for a season — the individual records.
 *
 * Distinct from `getRepTeamAttendanceReliability`, which returns TOTALS. A drill-in has to show its
 * work: a coach reading "5/11 practices" must be able to see the six specific sessions behind it,
 * so the individual rows are the point, not an inefficiency.
 *
 * ⚠ **GAMES AND PRACTICES, matching the roll-up's two buckets exactly.** This was practices-only
 * while its one caller was the retired "who's missed the most practices?" answer. The Attendance
 * report shows a games fraction beside a practices fraction, and receipts covering only one of them
 * would be a list that visibly fails to add up to the numbers above it. Same event types and the
 * same cancelled-event exclusion as the roll-up, so the two can never disagree about which sessions
 * counted — `ATTENDANCE_GAME_TYPES` is shared rather than re-typed for exactly that reason.
 */
export async function getRepTeamAttendanceMarks(
  programYearId: string,
): Promise<RepAttendanceMarkRow[]> {
  // The roll-up's own read (same bound, same paging): a receipt never lists a session its total did not count.
  const rows = await readStartedAttendanceRows(
    programYearId,
    'player_id, status, rep_team_events!inner(id, name, opponent, starts_at, event_type, status)',
    { eventTypes: [...ATTENDANCE_GAME_TYPES, 'practice'] },
  );
  return rows
    .filter(r => r.rep_team_events)
    .map(r => ({
      eventId: r.rep_team_events.id as string,
      eventName: (r.rep_team_events.name ?? '') as string,
      opponent: (r.rep_team_events.opponent ?? null) as string | null,
      eventType: r.rep_team_events.event_type as string,
      startsAt: r.rep_team_events.starts_at as string,
      playerId: r.player_id as string,
      status: r.status as RepAttendanceStatus,
    }));
}

export interface RepPlayerDuesSummary {
  hasSchedule: boolean;
  totalAssessed: number;
  /** What the family actually sent — see `splitFamilyOwnMoney` (owner ruling 2026-09-06, D6). */
  totalPaid: number;
  /** What someone OTHER than the family covered. Their own overpayment is in `totalPaid`. */
  totalCredits: number;
  /** The family's own money the team is still holding. */
  ownMoneyHeld: number;
  /** ⚠⚠ THE SAME FIVE FIGURES THE DUES TABLE READS (dues ladder, 2026-09-07) — and the reason they
   *  are here rather than derived on the page is that THIS FUNCTION AND THE DUES ROUTE ARE THE TWO
   *  PRODUCERS OF ONE FAMILY'S MONEY, and §148 exists because they had drifted. Casey is the proof:
   *  the ladder shows what a family SENT ($1,200.00), while `totalPaid` above shows what survived a
   *  refund ($900.00). Both are true and they answer different questions — but a player page
   *  printing one beside a dues table printing the other is the defect, not the arithmetic. */
  ladder: DuesLadder;
  balance: number;        // assessed − paid − credits (can be negative if over-credited)
  overdue: boolean;
  nextDueDate: string | null;
  installmentCount: number;
  paidInstallmentCount: number;
}

/** Dues summary for ONE player this season. Same balance math as the team dues route: paid is
 *  recorded payment FACTS capped at the schedule total (mig 232), never a sum of paid stamps —
 *  a stamp-sum reads a part-paid family as having paid nothing. */
export async function getRepPlayerDuesSummary(
  playerId: string, programYearId: string,
): Promise<RepPlayerDuesSummary> {
  const schedule = await getRepPlayerDuesSchedule(playerId, programYearId);
  const [installments, payments, creditsRes, payoutsRes, paidBackByCredit] = await Promise.all([
    schedule ? getRepPlayerDuesInstallments(schedule.id) : Promise.resolve([]),
    getRepDuesPaymentsForPlayer(programYearId, playerId),
    supabaseAdmin
      .from('rep_dues_credits')
      /* ⚠ THE TYPE RIDES ALONG NOW (D6, 2026-09-06). A family's own overpayment is not a credit to
         them, so this reader has to be able to tell an overpayment from a sponsor's money. */
      .select('id, amount, credit_type, credit_date, created_at, fundraiser_entry_id, expense_id')
      .eq('player_id', playerId)
      .eq('program_year_id', programYearId),
    /* ⚠ AND SO DO PAYOUTS. A credit handed back in cash has already stopped reducing what this
       family owes; without this the refund would be re-counted as money they paid. */
    supabaseAdmin
      .from('rep_dues_payouts')
      .select('amount')
      .eq('player_id', playerId)
      .eq('program_year_id', programYearId),
    getRepDuesPaidBackByCredit(programYearId),
  ]);
  if (creditsRes.error) throw creditsRes.error;
  if (payoutsRes.error) throw payoutsRes.error;
  const creditRows = creditsRes.data;

  const round2 = (n: number) => Math.round(n * 100) / 100;
  const totalAssessed = schedule?.totalAmount ?? 0;
  const paymentsTotal = payments.reduce((s, p) => s + p.amount, 0);
  const cappedPaid = schedule ? duesPaidAmount(paymentsTotal, totalAssessed) : 0;
  // ONE credit definition (lib/dues-credits.ts) — this was one of five hand-copied credit sums.
  const creditsIssued = creditsTotal((creditRows ?? []).map((c: any) => ({ amount: Number(c.amount) })));
  const paidOut = amountsTotal((payoutsRes.data ?? []).map((r: any) => ({ amount: Number(r.amount) })));
  /* ⚠⚠ THE SAME RE-SPLIT THE DUES TAB DOES, from the same helper — this reader is the roster
     player's own money panel, and two screens quoting one family must not disagree about what that
     family paid. Read `splitFamilyOwnMoney` before changing either figure; the balance below is
     unchanged by construction. */
  const own = splitFamilyOwnMoney({
    cappedPaid,
    netCredits: Math.max(0, round2(creditsIssued - paidOut)),
    overpaymentCredits: creditsTotal(
      (creditRows ?? [])
        .filter((c: any) => c.credit_type === 'overpayment')
        .map((c: any) => ({ amount: Number(c.amount) })),
    ),
    paidOut,
  });
  const totalPaid = own.paid;
  const totalCredits = own.credits;
  const billLowered = seasonDuesBand({
    schedules: schedule ? [{ playerId, total: totalAssessed }] : [],
    payments: payments.map(p => ({ playerId, amount: p.amount })),
    payouts: (payoutsRes.data ?? []).map(p => ({ playerId, amount: Number(p.amount) })),
    credits: [...(creditRows ?? [])].sort((a, b) => a.credit_date.localeCompare(b.credit_date)
      || String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))).map(c => ({
        playerId, kind: c.credit_type as DuesCreditKind, amount: Number(c.amount),
        traced: c.fundraiser_entry_id !== null || c.expense_id !== null,
        paidBack: paidBackByCredit.has(c.id) ? paidBackByCredit.get(c.id) : undefined,
      })),
  }).billLowered.total;
  /* The ladder, from the same rows the split above used. `overpaymentIssued` is EVERY overpayment
     credit — the clamp inside decides how much of it is the family's own money (see the dues route
     and the Umar note on `splitDuesLadder`). One rule, both producers. */
  const ladder = splitDuesLadder({
    dues: totalAssessed,
    grossPayments: paymentsTotal,
    cappedPaid,
    creditsIssued,
    fundraiserIssued: creditsTotal(
      (creditRows ?? [])
        .filter((c: any) => c.credit_type === 'fundraiser')
        .map((c: any) => ({ amount: Number(c.amount) })),
    ),
    overpaymentIssued: creditsTotal(
      (creditRows ?? [])
        .filter((c: any) => c.credit_type === 'overpayment')
        .map((c: any) => ({ amount: Number(c.amount) })),
    ),
    paidOut,
    billLowered,
  });
  const today = tournamentToday();
  return {
    hasSchedule: !!schedule,
    totalAssessed: round2(totalAssessed),
    totalPaid: round2(totalPaid),
    totalCredits: round2(totalCredits),
    ownMoneyHeld: round2(own.ownMoneyHeld),
    ladder,
    balance: round2(totalAssessed - totalPaid - totalCredits),
    overdue: installments.some(i => !i.paidAt && i.dueDate < today),
    nextDueDate: installments
      .filter(i => !i.paidAt && i.dueDate >= today)
      .map(i => i.dueDate)
      .sort((a, b) => a.localeCompare(b))[0] ?? null,
    installmentCount: installments.length,
    paidInstallmentCount: installments.filter(i => i.paidAt).length,
  };
}

// Team Events

/**
 * Every read of a team event that the mapper turns into a `RepTeamEvent`: the row, and its field's split (Club schedules
 * Stage 2, 2C part 2) so the part reads in words at READ time ("side A" on a field in two sides) — never stored as text,
 * since the Venue library's rename rewrites `field_number`. One foreign key to `org_venue_facilities`, so the embed is
 * unambiguous. A read that forgot it still says true words: a part on a field of unknown split reads in quarters.
 */
const REP_EVENT_SELECT = '*, facility_split:org_venue_facilities(sections)';

function mapRepTeamEvent(r: any): RepTeamEvent {
  // A scrimmage is a Game with the box ticked (mig 306); `readStoredEventKind` also folds a row
  // still carrying the pre-306 kind, so no screen meets a kind the vocabulary no longer has.
  const { eventType, isScrimmage } = readStoredEventKind(r);
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    eventType,
    isScrimmage,
    name: r.name,
    description: r.description ?? null,
    startsAt: r.starts_at,
    endsAt: r.ends_at ?? null,
    location: r.location ?? null,
    locationAddress: r.location_address ?? null,
    placeId: r.place_id ?? null,
    // The club's venue + facility (mig 319). Degrades to null before the migration.
    orgVenueId: r.org_venue_id ?? null,
    orgVenueFacilityId: r.org_venue_facility_id ?? null,
    // The part of the field (Stage 2, mig 541) and the field's split, read together so a place helper can say the part.
    sectionMask: maskOf(r.section_mask),
    fieldSections: sectionsOf(r.facility_split?.sections),
    arrivalTime: r.arrival_time ?? null,
    fieldNumber: r.field_number ?? null,
    uniform: r.uniform ?? null,
    resources: Array.isArray(r.resources) ? r.resources : [],
    // Parsed through the sanitiser on READ too, so a row written before a cap tightened (or by
    // hand) can never hand a malformed plan to a surface. Degrades to null pre-migration.
    practicePlan: parsePracticePlan(r.practice_plan),
    // "How it went" (mig 221). Degrades to null pre-migration, like practicePlan above.
    practiceRecap: r.practice_recap ?? null,
    opponent: r.opponent ?? null,
    homeAway: r.home_away ?? null,
    teamScore: r.team_score ?? null,
    opponentScore: r.opponent_score ?? null,
    result: r.result ?? null,
    parentEventId: r.parent_event_id ?? null,
    isRecurring: r.is_recurring ?? false,
    recurrenceRule: r.recurrence_rule ?? null,
    recurrenceParentId: r.recurrence_parent_id ?? null,
    status: r.status ?? 'scheduled',
    sourceTournamentGameId: r.source_tournament_game_id ?? null,
    // The club schedule's slot it is the club's booking of (mig 326) — degrades to null before the migration.
    clubScheduleSlotId: r.club_schedule_slot_id ?? null,
    // The last "Send to staff" (mig 303) — degrades to null pre-migration, like practicePlan above.
    practicePlanSent: r.practice_plan_sent_at
      ? {
          at: r.practice_plan_sent_at,
          by: r.practice_plan_sent_by ?? null,
          audience: r.practice_plan_sent_audience ?? null,
          count: r.practice_plan_sent_count ?? null,
          email: r.practice_plan_sent_email === true,
          to: Array.isArray(r.practice_plan_sent_to) ? r.practice_plan_sent_to : [],
        }
      : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Stamp the practice with its last "Send to staff" (mig 303) — a last-send stamp:
 * the last send only, overwritten by the next one. Season-scoped at the write like the recap
 * writer above it. Deliberately does NOT touch `updated_at`: sending the plan is not editing it,
 * and a later "changed since you sent it" (deferred, decision H) would need that stamp honest.
 */
export async function stampRepTeamEventPracticePlanSent(
  eventId: string,
  teamId: string,
  programYearId: string,
  stamp: { by: string; audience: PracticePlanSendAudience; count: number; email: boolean; to: readonly string[] },
): Promise<RepTeamEvent | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .update({
      practice_plan_sent_at: new Date().toISOString(),
      practice_plan_sent_by: stamp.by,
      practice_plan_sent_audience: stamp.audience,
      practice_plan_sent_count: stamp.count,
      practice_plan_sent_email: stamp.email,
      // Who it reached (mig 305) — every audience, so a hand-pick's sent line can name them.
      practice_plan_sent_to: [...stamp.to],
    })
    .eq('id', eventId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .select(REP_EVENT_SELECT)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvent(data) : null;
}

export async function getRepTeamEvents(
  programYearId: string,
  opts?: { from?: string; to?: string; type?: RepEventType },
): Promise<RepTeamEvent[]> {
  let q = supabaseAdmin
    .from('rep_team_events')
    .select(REP_EVENT_SELECT)
    .eq('program_year_id', programYearId)
    .order('starts_at', { ascending: true });
  if (opts?.from) q = q.gte('starts_at', opts.from);
  if (opts?.to)   q = q.lte('starts_at', opts.to);
  if (opts?.type) q = q.eq('event_type', opts.type);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(mapRepTeamEvent);
}

/** Shared across the parts of the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`); else reads. */
export async function getRepTeamEventById(eventId: string): Promise<RepTeamEvent | null> {
  return sharedRead('getRepTeamEventById', [eventId], () => readRepTeamEventById(eventId));
}

async function readRepTeamEventById(eventId: string): Promise<RepTeamEvent | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .select(REP_EVENT_SELECT)
    .eq('id', eventId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvent(data) : null;
}

export interface CreateRepTeamEventFields {
  /** Optional explicit row id — used to make a recurring series' first row the real anchor that
   *  its later occurrences reference (so "this & future / all" operations resolve correctly). */
  id?: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  eventType: RepEventType;
  name: string;
  description?: string | null;
  startsAt: string;
  endsAt?: string | null;
  location?: string | null;
  locationAddress?: string | null;
  /** The place the location was picked from (mig 307) — proved to be this team's by the route. */
  placeId?: string | null;
  /** The club's venue + facility (mig 319) — proved to be the event's own club's by `resolveClubVenueSelection`. */
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  arrivalTime?: string | null;
  fieldNumber?: string | null;
  uniform?: string | null;
  resources?: RepEventResource[];
  opponent?: string | null;
  homeAway?: 'home' | 'away' | 'neutral' | null;
  /** "This is a scrimmage" — only honoured on a Game; the routes coerce it, this layer stores it. */
  isScrimmage?: boolean;
  parentEventId?: string | null;
  isRecurring?: boolean;
  recurrenceRule?: Record<string, unknown> | null;
  recurrenceParentId?: string | null;
  status?: 'scheduled' | 'cancelled';
  sourceBasicEventId?: string | null;
}

export async function createRepTeamEvent(fields: CreateRepTeamEventFields): Promise<RepTeamEvent> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .insert({
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      event_type: fields.eventType,
      name: fields.name,
      description: fields.description ?? null,
      starts_at: wallClockStringToUtc(fields.startsAt),
      ends_at: wallClockStringToUtc(fields.endsAt) ?? null,
      location: fields.location ?? null,
      location_address: fields.locationAddress ?? null,
      place_id: fields.placeId ?? null,
      org_venue_id: fields.orgVenueId ?? null,
      org_venue_facility_id: fields.orgVenueFacilityId ?? null,
      arrival_time: fields.arrivalTime ?? null,
      field_number: fields.fieldNumber ?? null,
      uniform: fields.uniform ?? null,
      resources: fields.resources ?? null,
      opponent: fields.opponent ?? null,
      home_away: fields.homeAway ?? null,
      is_scrimmage: scrimmageFlagFor(fields.eventType, fields.isScrimmage),
      parent_event_id: fields.parentEventId ?? null,
      is_recurring: fields.isRecurring ?? false,
      recurrence_rule: fields.recurrenceRule ?? null,
      recurrence_parent_id: fields.recurrenceParentId ?? null,
      status: fields.status ?? 'scheduled',
      source_basic_event_id: fields.sourceBasicEventId ?? null,
    })
    .select(REP_EVENT_SELECT)
    .single();
  if (error) throw error;
  return mapRepTeamEvent(data);
}

export async function createRepTeamEvents(rows: CreateRepTeamEventFields[]): Promise<RepTeamEvent[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .insert(rows.map(f => ({
      ...(f.id ? { id: f.id } : {}),
      program_year_id: f.programYearId,
      team_id: f.teamId,
      org_id: f.orgId,
      event_type: f.eventType,
      name: f.name,
      description: f.description ?? null,
      starts_at: wallClockStringToUtc(f.startsAt),
      ends_at: wallClockStringToUtc(f.endsAt) ?? null,
      location: f.location ?? null,
      location_address: f.locationAddress ?? null,
      place_id: f.placeId ?? null,
      org_venue_id: f.orgVenueId ?? null,
      org_venue_facility_id: f.orgVenueFacilityId ?? null,
      arrival_time: f.arrivalTime ?? null,
      field_number: f.fieldNumber ?? null,
      uniform: f.uniform ?? null,
      resources: f.resources ?? null,
      opponent: f.opponent ?? null,
      home_away: f.homeAway ?? null,
      is_scrimmage: scrimmageFlagFor(f.eventType, f.isScrimmage),
      parent_event_id: f.parentEventId ?? null,
      is_recurring: f.isRecurring ?? false,
      recurrence_rule: f.recurrenceRule ?? null,
      recurrence_parent_id: f.recurrenceParentId ?? null,
      status: f.status ?? 'scheduled',
      source_basic_event_id: f.sourceBasicEventId ?? null,
    })))
    .select(REP_EVENT_SELECT);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamEvent);
}

export async function updateRepTeamEvent(eventId: string, fields: {
  name?: string;
  description?: string | null;
  eventType?: RepEventType;
  startsAt?: string;
  endsAt?: string | null;
  location?: string | null;
  locationAddress?: string | null;
  placeId?: string | null;
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  /** The part kept with `orgVenueFacilityId` — only a caller re-saving the SAME field passes the stored one; else 0. */
  sectionMask?: number;
  arrivalTime?: string | null;
  fieldNumber?: string | null;
  uniform?: string | null;
  resources?: RepEventResource[];
  opponent?: string | null;
  homeAway?: 'home' | 'away' | 'neutral' | null;
  isScrimmage?: boolean;
  teamScore?: number | null;
  opponentScore?: number | null;
  result?: 'win' | 'loss' | 'tie' | null;
  status?: 'scheduled' | 'cancelled';
}): Promise<RepTeamEvent> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined)        patch.name = fields.name;
  if (fields.description !== undefined) patch.description = fields.description;
  if (fields.eventType !== undefined)   patch.event_type = fields.eventType;
  if (fields.startsAt !== undefined)    patch.starts_at = wallClockStringToUtc(fields.startsAt);
  if (fields.endsAt !== undefined)      patch.ends_at = wallClockStringToUtc(fields.endsAt);
  if (fields.location !== undefined)    patch.location = fields.location;
  if (fields.locationAddress !== undefined) patch.location_address = fields.locationAddress;
  if (fields.placeId !== undefined)     patch.place_id = fields.placeId;
  if (fields.orgVenueId !== undefined)  patch.org_venue_id = fields.orgVenueId;
  // A field written here is the WHOLE field (Stage 2) unless the caller re-saves the same field with its stored part:
  // only the club's schedule books a part, and a club practice's place is refused on the coach's routes. So a practice
  // a send left detached from its slot can be moved without carrying a part onto a field that doesn't offer it (the
  // database would refuse the save), and an edit that leaves its field alone keeps its part.
  if (fields.orgVenueFacilityId !== undefined) { patch.org_venue_facility_id = fields.orgVenueFacilityId; patch.section_mask = fields.sectionMask ?? 0; }
  if (fields.arrivalTime !== undefined) patch.arrival_time = fields.arrivalTime;
  if (fields.fieldNumber !== undefined) patch.field_number = fields.fieldNumber;
  if (fields.uniform !== undefined)     patch.uniform = fields.uniform;
  if (fields.resources !== undefined)   patch.resources = fields.resources;
  if (fields.opponent !== undefined)    patch.opponent = fields.opponent;
  if (fields.homeAway !== undefined)    patch.home_away = fields.homeAway;
  if (fields.isScrimmage !== undefined) patch.is_scrimmage = fields.isScrimmage;
  if (fields.teamScore !== undefined)     patch.team_score = fields.teamScore;
  if (fields.opponentScore !== undefined) patch.opponent_score = fields.opponentScore;
  if (fields.result !== undefined)      patch.result = fields.result;
  if (fields.status !== undefined)      patch.status = fields.status;
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .update(patch)
    .eq('id', eventId)
    .select(REP_EVENT_SELECT)
    .single();
  if (error) throw error;
  return mapRepTeamEvent(data);
}

/**
 * Write the practice plan for ONE event (mig 213).
 *
 * ⚠ A DEDICATED write, deliberately kept out of `updateRepTeamEvent` and — critically — out of
 * `updateRepTeamEventSeries`. A practice plan belongs to exactly one practice (plan D7): the whole
 * premise is that *this* Tuesday differs from last Tuesday. If plan writes rode the generic event
 * update, a coach saving a recurring practice with scope "all" would silently overwrite every
 * week's plan in the series with one night's — eleven weeks of thinking gone in one tap, with no
 * undo. Keeping the write on its own route and its own function means the recurrence edit-scope
 * machinery has no path to a plan at all.
 *
 * Pass `null` to clear the column (an emptied plan is stored as NULL, never as `{blocks: []}`).
 */
export async function updateRepTeamEventPracticePlan(
  eventId: string,
  teamId: string,
  programYearId: string,
  practicePlan: PracticePlan | null,
  /** Write only if the event is still the one that was read; null back when it has moved on. */
  ifUpdatedAt?: string,
): Promise<RepTeamEvent | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .update({ practice_plan: practicePlan, updated_at: new Date().toISOString() })
    .match(ifUpdatedAt ? { updated_at: ifUpdatedAt } : {})
    .eq('id', eventId)
    // Belt-and-braces tenancy scope. The route already proves the caller is assigned to this
    // team and that the event belongs to its active season, so this can't currently fire — but
    // it means a future caller, or a refactor that loosens that check, can't silently regain a
    // cross-team write. Same posture as restampRepSessionMeasurables and the session delete.
    .eq('team_id', teamId)
    // ⚠ And the SEASON, on the same reasoning (2026-08-15). Team plus id reads as tight and is
    // not: events are keyed by program year, so the pair names this event in every season the
    // team has had. Found by `season-scoped-lookup-guard.test.ts` the day it was written — this
    // was a FOURTH sibling of the three the review listed by hand.
    .eq('program_year_id', programYearId)
    .select(REP_EVENT_SELECT)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvent(data) : null;
}

/**
 * "How it went" — the after-practice recap (D17, mig 221).
 *
 * ⚠ Its own writer rather than a field on the plan update, deliberately: the plan is what the
 * coach INTENDED and the recap is what they thought afterwards, and the two are written days
 * apart by different acts. Sharing one write path would let an autosaving plan editor overwrite a
 * recap it never loaded — the "a truncated body silently wipes the column" class of bug the plan
 * PUT already carries a guard against.
 *
 * Pass `null` to clear it. Scoped by `team_id` AND `program_year_id` for the same belt-and-braces
 * reason as the plan.
 *
 * ⚠ THE SEASON JOINED THE SCOPE ON 2026-08-15. Its route already refused an event from another
 * season before reaching here, so nothing was reachable — but the writer itself would happily
 * re-write a finished season's recap for any caller that skipped that check, and "the caller
 * remembers" is precisely the arrangement that failed for the archived fundraiser. The rule this
 * file keeps is that a scoped write states its own scope.
 */
export async function updateRepTeamEventPracticeRecap(
  eventId: string,
  teamId: string,
  programYearId: string,
  recap: string | null,
): Promise<RepTeamEvent | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .update({ practice_recap: recap, updated_at: new Date().toISOString() })
    .eq('id', eventId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .select(REP_EVENT_SELECT)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvent(data) : null;
}

/**
 * Every OTHER practice this season that has a plan, newest first, those still to come included — what "Another practice"
 * and "Groups from another practice" list on the plan page.
 *
 * ⚠ No cap below the season (Practice plans Stage 1, Session 1C, fix 5, 2026-12-31). It stopped at 40, so by midsummer a
 * coach could not reach the practices of April. A season bounds it; the ceiling is `getRepTeamPracticePlansAcrossSeasons`'.
 * Only the five facts the lists show are read, never the whole event row.
 */
export async function getRepTeamEventsWithPracticePlans(
  programYearId: string,
  opts?: { excludeEventId?: string },
): Promise<Pick<RepTeamEvent, 'id' | 'name' | 'startsAt' | 'eventType' | 'practicePlan'>[]> {
  let q = supabaseAdmin
    .from('rep_team_events')
    .select('id, name, starts_at, event_type, practice_plan')
    .eq('program_year_id', programYearId)
    .not('practice_plan', 'is', null)
    .order('starts_at', { ascending: false })
    .limit(400);
  if (opts?.excludeEventId) q = q.neq('id', opts.excludeEventId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(r => ({
    id: r.id, name: r.name, startsAt: r.starts_at, eventType: r.event_type, practicePlan: parsePracticePlan(r.practice_plan),
  }));
}

// Bulk-edit a recurring series. scope 'all' = every occurrence; 'remaining' = this one + later
// (starts_at >= fromStartsAt). Non-temporal fields apply directly; a new start/end clock time is
// applied to each occurrence while PRESERVING that occurrence's own date (the series keeps its
// per-week dates, only the time-of-day shifts). Occurrence dates are never bulk-changed. Resolves
// occurrences as {anchor row id} ∪ {rows whose recurrence_parent_id = anchor} so a corrected series
// is fully covered. Returns every occurrence it wrote, as stored (the clash check reads their new times).
// ⚠ S6-05 (Club Tier Stage 6a, 2026-10-08): the place LINK and the club-venue links ride with the words. This used
// to rewrite location / location_address on every date and leave each date's old place_id behind, so the link
// and the words disagreed for every date after the first — and with club venues the venue link would have too.
export async function updateRepTeamEventSeries(
  anchorId: string,
  scope: 'all' | 'remaining',
  fromStartsAt: string | null,
  fields: {
    name?: string;
    description?: string | null;
    location?: string | null;
    locationAddress?: string | null;
    placeId?: string | null;
    orgVenueId?: string | null;
    orgVenueFacilityId?: string | null;
    fieldNumber?: string | null;
    uniform?: string | null;
    resources?: RepEventResource[];
    opponent?: string | null;
    homeAway?: 'home' | 'away' | 'neutral' | null;
    isScrimmage?: boolean;
    arrivalTime?: string | null;
    startTime?: string | null; // 'HH:mm' — applied to each occurrence's own date
    endTime?: string | null;   // 'HH:mm' — applied only when provided (empty leaves ends untouched)
  },
): Promise<{ before: RepTeamEvent[]; written: RepTeamEvent[] }> {
  // Every date as it stood before the write, whole: the route compares each with what was written to decide whether
  // families are told (Scheduling simplicity pass §6b, `lib/coach-event-real-change.ts`).
  let q = supabaseAdmin
    .from('rep_team_events')
    .select(REP_EVENT_SELECT)
    .or(`id.eq.${anchorId},recurrence_parent_id.eq.${anchorId}`);
  if (scope === 'remaining' && fromStartsAt) q = q.gte('starts_at', fromStartsAt);
  const { data: rows, error } = await q;
  if (error) throw error;
  const before = (rows ?? []).map(mapRepTeamEvent);

  const base: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined)            base.name = fields.name;
  if (fields.description !== undefined)     base.description = fields.description;
  if (fields.location !== undefined)        base.location = fields.location;
  if (fields.locationAddress !== undefined) base.location_address = fields.locationAddress;
  if (fields.placeId !== undefined)         base.place_id = fields.placeId;
  if (fields.orgVenueId !== undefined)      base.org_venue_id = fields.orgVenueId;
  // The whole field, as `updateRepTeamEvent` says why (a series names one field for every date; each date's own part
  // is not the picker's to keep).
  if (fields.orgVenueFacilityId !== undefined) { base.org_venue_facility_id = fields.orgVenueFacilityId; base.section_mask = 0; }
  if (fields.fieldNumber !== undefined)     base.field_number = fields.fieldNumber;
  if (fields.uniform !== undefined)         base.uniform = fields.uniform;
  if (fields.resources !== undefined)       base.resources = fields.resources;
  if (fields.opponent !== undefined)        base.opponent = fields.opponent;
  if (fields.homeAway !== undefined)        base.home_away = fields.homeAway;
  if (fields.isScrimmage !== undefined)     base.is_scrimmage = fields.isScrimmage;
  if (fields.arrivalTime !== undefined)     base.arrival_time = fields.arrivalTime;

  const written: RepTeamEvent[] = [];
  for (const row of before) {
    const patch: Record<string, unknown> = { ...base };
    // The occurrence's own calendar day IN THE ORG'S ZONE — never `starts_at.slice(0, 10)`, which
    // reads the UTC day and so lands a day late for any evening event once the stored value is a
    // true instant (a 9 PM Toronto game is 01:00Z the NEXT date).
    const date = orgDayKey(row.startsAt);
    // Only assign a resolved instant. `starts_at` is NOT NULL, so a malformed time must leave the
    // occurrence's existing value alone rather than null it out.
    const nextStart = fields.startTime ? zonedWallClockToUtc(date, fields.startTime) : null;
    const nextEnd = fields.endTime ? zonedWallClockToUtc(date, fields.endTime) : null;
    if (nextStart) patch.starts_at = nextStart;
    if (nextEnd)   patch.ends_at = nextEnd;
    const { data: updated, error: uErr } = await supabaseAdmin.from('rep_team_events').update(patch).eq('id', row.id).select(REP_EVENT_SELECT).single();
    if (uErr) throw uErr;
    written.push(mapRepTeamEvent(updated));
  }
  return { before, written };
}

export async function deleteRepTeamEvent(eventId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('rep_team_events').delete().eq('id', eventId);
  if (error) throw error;
}

export async function deleteRepTeamEventsByRecurrenceParent(
  recurrenceParentId: string,
  fromStartsAt?: string,
): Promise<void> {
  let q = supabaseAdmin
    .from('rep_team_events')
    .delete()
    .eq('recurrence_parent_id', recurrenceParentId);
  if (fromStartsAt) q = q.gte('starts_at', fromStartsAt);
  const { error } = await q;
  if (error) throw error;
}

// Team Event Attendance

function mapRepTeamEventAttendance(r: any): RepTeamEventAttendance {
  return {
    id: r.id,
    eventId: r.event_id,
    playerId: r.player_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    status: r.status,
    note: r.note ?? null,
    updatedBy: r.updated_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    setAt: r.set_at ?? null,
    setByKind: r.set_by_kind ?? null,
  };
}

/**
 * ⚠ THE COLUMNS EVERY STAFF READ OF THE BOOK MAY CARRY (One attendance record, mig 483). The lineup, game console, practice plan
 * and roster routes read this for anyone with their grant: the status, the coach's note, and WHEN and BY WHICH SIDE it was set —
 * never the family's note, never a person's id (Stage 4b ask 11). Those reach only the attendance-capability room read
 * (lib/family-availability-coach.ts). Named, never `*`: a column added later stays out until someone decides it belongs.
 */
const ATTENDANCE_STAFF_COLUMNS =
  'id, event_id, player_id, program_year_id, team_id, org_id, status, note, updated_by, created_at, updated_at, set_at, set_by_kind';

export async function getRepTeamEventAttendance(eventId: string): Promise<RepTeamEventAttendance[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_event_attendance')
    .select(ATTENDANCE_STAFF_COLUMNS)
    .eq('event_id', eventId);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamEventAttendance);
}

/** One coach write: a key left out is not written (status alone, the note alone, or both). */
export interface CoachAttendanceEntry { playerId: string; status?: RepAttendanceStatus; note?: string | null }

/**
 * THE COACH'S SIDE OF THE ONE WRITER (mig 483's `rep_attendance_write_many`): only the rows the coach changed, each under its row
 * lock, latest wins against a family's answer. `onlyIfUnknown` is "All in" (fills only players nobody has answered, ruling 6);
 * `onlyIfSetBy: 'coach'` is "Reset" (clears only the coach's answers, call C2) — both decided INSIDE the lock, so a family answer
 * that lands a moment before is never overwritten. Returns the event's rows as they now stand (the window merges what it didn't
 * touch), with the players whose row moved under this write's own `prior` reading.
 */
export async function writeCoachAttendance(params: {
  eventId: string;
  coachUserId: string;
  entries: readonly CoachAttendanceEntry[];
  onlyIfUnknown?: boolean;
  onlyIfSetBy?: 'coach';
}): Promise<RepTeamEventAttendance[]> {
  if (params.entries.length > 0) {
    const { error } = await supabaseAdmin.rpc('rep_attendance_write_many', {
      p_event: params.eventId,
      p_by: params.coachUserId,
      p_entries: params.entries.map(e => ({
        player_id: e.playerId,
        ...(e.status !== undefined ? { status: e.status } : {}),
        ...(e.note !== undefined ? { note: e.note?.trim() || null } : {}),
      })),
      p_only_if_unknown: params.onlyIfUnknown ?? false,
      p_only_if_set_by: params.onlyIfSetBy ?? null,
    });
    if (error) throw error;
  }
  return getRepTeamEventAttendance(params.eventId);
}

// Team Lineups

function mapRepTeamLineup(r: any): RepTeamLineup {
  return {
    id: r.id,
    eventId: r.event_id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    lineupMode: r.lineup_mode,
    inningCount: r.inning_count,
    notes: r.notes ?? null,
    rulesOverride: (r.rules_override ?? null) as LineupRulesOverride | null,
    updatedBy: r.updated_by ?? null,
    status: (r.status ?? 'draft') as 'draft' | 'ready',
    readyAt: r.ready_at ?? null,
    readyBy: r.ready_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapRepTeamLineupEntry(r: any): RepTeamLineupEntry {
  return {
    id: r.id,
    lineupId: r.lineup_id,
    playerId: r.player_id,
    battingOrder: r.batting_order ?? null,
    starter: r.starter ?? true,
    inningPositions: (r.inning_positions ?? {}) as Record<string, string>,
    notes: r.notes ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTeamLineupForEvent(eventId: string): Promise<RepTeamLineup | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineups')
    .select('*')
    .eq('event_id', eventId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamLineup(data) : null;
}

export async function getRepTeamLineupEntries(lineupId: string): Promise<RepTeamLineupEntry[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .select('*')
    .eq('lineup_id', lineupId)
    .order('batting_order', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamLineupEntry);
}

// ── Call-ups (mig 309) ───────────────────────────────────────────────────────────────────────
// A call-up is a roster row with status 'callup' — NOT on the roster, and excluded from every
// `status === 'active'` read in the portal for free. These four functions are the whole of how one
// reaches a game. Everything else about a call-up is deliberately absent.

/**
 * The call-ups linked to ONE game, in the roster's own order.
 *
 * ⚠ THIS IS THE NARROW HOLE. The lineup routes admit `active ∪ thisEvent'sCallUps` and nothing
 * else — never the pool, never "all non-active rows". A caller that widens this re-opens the
 * clutter the feature exists to prevent (plan §4.1) and lets another game's call-up into this
 * game's lineup.
 */
export async function getRepCallUpsForEvent(eventId: string): Promise<RepRosterPlayer[]> {
  const { data: links, error: linkErr } = await supabaseAdmin
    .from('rep_team_call_up_appearances')
    .select('player_id')
    .eq('event_id', eventId);
  if (linkErr) throw linkErr;
  const ids = (links ?? []).map((l: any) => l.player_id as string);
  if (ids.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .in('id', ids)
    .eq('status', 'callup')          // a row demoted out of 'callup' stops being offered, link or not
    .order('player_last_name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepRosterPlayer);
}

/**
 * Everyone called up this season, with the games each has been linked to — the "Call up a player"
 * sheet. Two reads (players → their links), counted in JS; the sheet is a handful of rows.
 */
export async function getRepCallUpPool(programYearId: string): Promise<RepCallUpPoolEntry[]> {
  const { data: players, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .eq('program_year_id', programYearId)
    .eq('status', 'callup')
    .order('player_first_name', { ascending: true });
  if (error) throw error;
  const rows = (players ?? []).map(mapRepRosterPlayer);
  if (rows.length === 0) return [];

  const { data: links, error: linkErr } = await supabaseAdmin
    .from('rep_team_call_up_appearances')
    .select('player_id')
    .eq('program_year_id', programYearId);
  if (linkErr) throw linkErr;

  const counts = new Map<string, number>();
  for (const l of links ?? []) {
    const id = (l as any).player_id as string;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return rows.map(player => ({ player, gamesCalledUp: counts.get(player.id) ?? 0 }));
}

/**
 * Link a call-up to a game. Idempotent by the unique index — calling it twice is not an error,
 * which is what lets the sheet show a tick for someone already called up without a pre-read race.
 */
export async function linkRepCallUpToEvent(
  fields: Omit<RepTeamCallUpAppearance, 'id' | 'createdAt'> & { createdBy?: string | null },
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_call_up_appearances')
    .upsert({
      event_id: fields.eventId,
      player_id: fields.playerId,
      program_year_id: fields.programYearId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      created_by: fields.createdBy ?? null,
    }, { onConflict: 'event_id,player_id', ignoreDuplicates: true });
  if (error) throw error;
}

/**
 * Take a call-up off ONE game. Their saved entry and their other games are untouched — and so is
 * any lineup row they already hold, which the caller clears first (see the event call-ups route).
 */
export async function unlinkRepCallUpFromEvent(eventId: string, playerId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_call_up_appearances')
    .delete()
    .eq('event_id', eventId)
    .eq('player_id', playerId);
  if (error) throw error;
}

/**
 * Take ONE player out of a saved lineup and close the gap their batting slot leaves.
 *
 * ⚠⚠ **A TARGETED DELETE, NOT `replaceRepTeamLineupEntries`, AND THE DIFFERENCE IS A WIPED LINEUP.**
 * That helper deletes every row for the lineup and then re-inserts the survivors. It is correct for
 * the builder's save, where the client holds the rows and a failure reads as "Lineup save failed"
 * and retries. It was badly wrong here: if the re-insert failed for any transient reason, the
 * coach's ENTIRE saved lineup was gone, the handler answered "Could not take that call-up off this
 * game", and the screen still showed twelve rows — so nothing on the client knew to rewrite it, and
 * the emptiness only surfaced when someone opened Game-Day Mode at the field. Found by `/review`.
 *
 * ⚠ The renumber is not tidying either. Copying the survivors' batting orders verbatim left a GAP
 * (1, 2, 4, 5) that the lineup PUT happily accepts — it only rejects duplicates and out-of-range —
 * so the gap reached the printed card and the bench console, and reappeared as a silent change the
 * next time the builder reopened and renumbered on load.
 */
export async function removePlayerFromSavedLineup(lineupId: string, playerId: string): Promise<void> {
  const { error: delErr } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .delete()
    .eq('lineup_id', lineupId)
    .eq('player_id', playerId);
  if (delErr) throw delErr;

  const { data: rest, error: readErr } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .select('id, batting_order')
    .eq('lineup_id', lineupId)
    .not('batting_order', 'is', null)
    .order('batting_order', { ascending: true });
  if (readErr) throw readErr;

  // Only the rows whose slot actually moved are written — a no-gap lineup writes nothing.
  const updates = (rest ?? [])
    .map((row, i) => ({ id: row.id as string, want: i + 1, has: row.batting_order as number }))
    .filter(r => r.want !== r.has);
  for (const u of updates) {
    const { error } = await supabaseAdmin
      .from('rep_team_lineup_entries')
      .update({ batting_order: u.want, updated_at: new Date().toISOString() })
      .eq('id', u.id);
    if (error) throw error;
  }
}

/**
 * How many games a call-up has been linked to. Read before removing one from the list, because
 * that count is what decides whether removal is offered at all.
 */
export async function countRepCallUpAppearances(playerId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('rep_team_call_up_appearances')
    .select('id', { count: 'exact', head: true })
    .eq('player_id', playerId);
  if (error) throw error;
  return count ?? 0;
}

/**
 * Remove a call-up from the list.
 *
 * ⚠⚠ **ONLY EVER CALL THIS FOR A CALL-UP WITH NO GAMES, and the caller must have checked.**
 * Twenty-odd tables reference `rep_roster_players` and almost all of them cascade — including
 * `rep_team_lineup_entries`. Deleting a call-up who has played would take their lineup row with
 * them, so a card printed last month would stop matching the card printed today and the batting
 * order would gain a hole. **An archive that quietly drops a player who was on the field rewrites
 * the season, which is the one thing it must never do.**
 *
 * This is why the product does not offer removal after the first game rather than soft-deleting:
 * a call-up who has played is part of the season's record, the way a departed player is, and the
 * count beside their name is information a coach wants (several leagues cap borrowed appearances).
 * A call-up added by mistake — a typo, someone who never came — has no games, and removing THEM
 * touches nothing. If a coach wants a name gone after calling them up, they take them off that
 * game first, which returns the count to zero through the ordinary door.
 *
 * The `status = 'callup'` filter is a second lock: this can never be pointed at a roster player.
 */
export async function deleteRepCallUp(playerId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_roster_players')
    .delete()
    .eq('id', playerId)
    .eq('status', 'callup');
  if (error) throw error;
}

// All SAVED lineups (header + entries) for a program year — the season-analytics roll-up source.
// Two bulk reads (lineups → their entries), grouped in JS.
export async function getRepTeamSeasonLineups(programYearId: string): Promise<{
  eventId: string; lineupMode: string; inningCount: number;
  entries: { playerId: string; battingOrder: number | null; inningPositions: Record<string, string> }[];
}[]> {
  const { data: lineups, error: lErr } = await supabaseAdmin
    .from('rep_team_lineups')
    .select('id, event_id, lineup_mode, inning_count')
    .eq('program_year_id', programYearId);
  if (lErr) throw lErr;
  if (!lineups || lineups.length === 0) return [];

  const { data: entries, error: eErr } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .select('lineup_id, player_id, batting_order, inning_positions')
    .in('lineup_id', lineups.map(l => l.id));
  if (eErr) throw eErr;

  const byLineup = new Map<string, { playerId: string; battingOrder: number | null; inningPositions: Record<string, string> }[]>();
  for (const e of entries ?? []) {
    const arr = byLineup.get(e.lineup_id as string) ?? [];
    arr.push({
      playerId: e.player_id as string,
      battingOrder: (e.batting_order ?? null) as number | null,
      inningPositions: (e.inning_positions ?? {}) as Record<string, string>,
    });
    byLineup.set(e.lineup_id as string, arr);
  }
  return lineups.map(l => ({
    eventId: l.event_id as string,
    lineupMode: l.lineup_mode as string,
    inningCount: l.inning_count as number,
    entries: byLineup.get(l.id as string) ?? [],
  }));
}

// Game event ids in a program year whose SAVED lineup disagrees with attendance — used to badge the
// schedule list without probing each game. "Mismatch" = the event has a lineup AND either a player
// marked coming (attending/late) is missing from the lineup, or a player in the lineup is marked
// absent. Three bulk reads (lineups → entries → attendance), reconciled in JS.
export async function getRepTeamLineupAttendanceMismatchEventIds(programYearId: string): Promise<string[]> {
  const { data: lineups, error: lErr } = await supabaseAdmin
    .from('rep_team_lineups')
    .select('id, event_id')
    .eq('program_year_id', programYearId);
  if (lErr) throw lErr;
  if (!lineups || lineups.length === 0) return [];
  const eventByLineup = new Map<string, string>(lineups.map(l => [l.id as string, l.event_id as string]));

  const { data: entries, error: eErr } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .select('lineup_id, player_id')
    .in('lineup_id', lineups.map(l => l.id));
  if (eErr) throw eErr;
  const entryPlayersByEvent = new Map<string, Set<string>>();
  for (const row of entries ?? []) {
    const eventId = eventByLineup.get(row.lineup_id as string);
    if (!eventId) continue;
    let set = entryPlayersByEvent.get(eventId);
    if (!set) { set = new Set<string>(); entryPlayersByEvent.set(eventId, set); }
    set.add(row.player_id as string);
  }

  const { data: attendance, error: aErr } = await supabaseAdmin
    .from('rep_team_event_attendance')
    .select('event_id, player_id, status')
    .eq('program_year_id', programYearId);
  if (aErr) throw aErr;
  const attByEvent = new Map<string, { playerId: string; status: string }[]>();
  for (const a of attendance ?? []) {
    let arr = attByEvent.get(a.event_id as string);
    if (!arr) { arr = []; attByEvent.set(a.event_id as string, arr); }
    arr.push({ playerId: a.player_id as string, status: a.status as string });
  }

  const mismatch: string[] = [];
  for (const [eventId, entrySet] of entryPlayersByEvent) {
    const att = attByEvent.get(eventId) ?? [];
    const bad = att.some(({ playerId, status }) =>
      ((status === 'attending' || status === 'late') && !entrySet.has(playerId)) ||
      (status === 'absent' && entrySet.has(playerId)),
    );
    if (bad) mismatch.push(eventId);
  }
  return mismatch;
}

// Per-event honest readiness (within a program year): Not started / Draft / Ready / Needs review —
// replaces the old "any nonblank cell = set" boolean (F02). Ready means a coach actually marked it
// ready AND nothing has proven a conflict since; Draft covers everything in between. Bulk (two
// queries + in-memory analysis) so list surfaces can badge every game without per-game probes.
// Beside the badge, the count of innings still needing a decision (D11): a Ready lineup may carry
// open innings the coach means to fill at the field, and the chip says so ("Ready · 3 open").
// And each lineup's inning count, which the builder's Copy from list prints beside every game.
export async function getRepTeamLineupReadinessByEvent(
  programYearId: string,
  fieldPositions: string[],
): Promise<{ statusByEvent: Record<string, LineupBadge>; openInningsByEvent: Record<string, number>; inningsByEvent: Record<string, number> }> {
  const { data: lineups, error: lErr } = await supabaseAdmin
    .from('rep_team_lineups')
    .select('id, event_id, inning_count, status')
    .eq('program_year_id', programYearId);
  if (lErr) throw lErr;
  if (!lineups || lineups.length === 0) return { statusByEvent: {}, openInningsByEvent: {}, inningsByEvent: {} };

  const { data: entries, error: eErr } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .select('lineup_id, player_id, inning_positions')
    .in('lineup_id', lineups.map(l => l.id));
  if (eErr) throw eErr;

  const entriesByLineup = new Map<string, { playerId: string; inningPositions: Record<string, string> }[]>();
  for (const row of entries ?? []) {
    const arr = entriesByLineup.get(row.lineup_id as string) ?? [];
    arr.push({
      playerId: row.player_id as string,
      inningPositions: (row.inning_positions ?? {}) as Record<string, string>,
    });
    entriesByLineup.set(row.lineup_id as string, arr);
  }

  const statusByEvent: Record<string, LineupBadge> = {};
  const openInningsByEvent: Record<string, number> = {};
  const inningsByEvent: Record<string, number> = {};
  for (const l of lineups) {
    const rows = entriesByLineup.get(l.id as string) ?? [];
    const analysis = analyzeLineup(rows, l.inning_count as number, fieldPositions);
    statusByEvent[l.event_id as string] = deriveLineupBadge(analysis, (l.status as 'draft' | 'ready') ?? 'draft');
    openInningsByEvent[l.event_id as string] = inningsNeedingDecision(analysis).length;
    inningsByEvent[l.event_id as string] = l.inning_count as number;
  }
  return { statusByEvent, openInningsByEvent, inningsByEvent };
}

// The dedicated "mark ready" write path — the ONLY place status ever becomes 'ready'. The caller
// (the lineup route's PATCH handler) re-checks eligibility against freshly-read data immediately
// before calling this; this function does not re-validate, so it must never be reachable directly
// from a request body.
export async function markRepTeamLineupReady(lineupId: string, userId: string): Promise<RepTeamLineup> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineups')
    .update({ status: 'ready', ready_at: new Date().toISOString(), ready_by: userId })
    .eq('id', lineupId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamLineup(data);
}

export async function upsertRepTeamLineup(fields: {
  eventId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  lineupMode: RepLineupMode;
  inningCount: number;
  notes?: string | null;
  rulesOverride?: LineupRulesOverride | null;
  updatedBy?: string | null;
  /** D11d: true once game time has arrived — the save is the game, not a reopened plan, so a
   *  Ready lineup stays Ready. The caller decides from the event's clock; this never guesses. */
  keepReadiness?: boolean;
}): Promise<RepTeamLineup> {
  const payload: Record<string, unknown> = {
    event_id: fields.eventId,
    program_year_id: fields.programYearId,
    team_id: fields.teamId,
    org_id: fields.orgId,
    lineup_mode: fields.lineupMode,
    inning_count: fields.inningCount,
    notes: fields.notes?.trim() || null,
    updated_by: fields.updatedBy ?? null,
    updated_at: new Date().toISOString(),
  };
  // This is the ordinary save path — every call here is a coach-initiated change to the header
  // or (via the same PUT) the grid, so BEFORE game time it drops a Ready lineup back to Draft
  // (plan §7: "every assignment, order, mode, inning-count... edit clears readiness atomically").
  // At or after game time (`keepReadiness`, D11d) the three columns are left out of the payload,
  // so an upsert onto the existing row keeps whatever it holds and a first insert takes the
  // column defaults (draft). Only markRepTeamLineupReady sets 'ready'.
  if (!fields.keepReadiness) {
    payload.status = 'draft';
    payload.ready_at = null;
    payload.ready_by = null;
  }
  // Only touch rules_override when the caller provides it, so a plain grid save preserves the
  // per-game cap override rather than clearing it (upsert SETs only the columns in the payload).
  if (fields.rulesOverride !== undefined) payload.rules_override = fields.rulesOverride;
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineups')
    .upsert(payload, { onConflict: 'event_id' })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamLineup(data);
}

export async function replaceRepTeamLineupEntries(
  lineupId: string,
  entries: {
    playerId: string;
    battingOrder?: number | null;
    starter?: boolean;
    inningPositions?: Record<string, string>;
    notes?: string | null;
  }[],
): Promise<RepTeamLineupEntry[]> {
  const { error: deleteError } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .delete()
    .eq('lineup_id', lineupId);
  if (deleteError) throw deleteError;

  if (entries.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from('rep_team_lineup_entries')
    .insert(entries.map(entry => ({
      lineup_id: lineupId,
      player_id: entry.playerId,
      batting_order: entry.battingOrder ?? null,
      starter: entry.starter ?? true,
      inning_positions: entry.inningPositions ?? {},
      notes: entry.notes?.trim() || null,
      updated_at: new Date().toISOString(),
    })))
    .select();
  if (error) throw error;
  return (data ?? []).map(mapRepTeamLineupEntry);
}

// ── Rep team lineup TEMPLATES (mig 159) ───────────────────────────────────────
// Named, reusable "base start" lineups (Phase 4). Single table; `entries` is a jsonb
// snapshot keyed by player_id (remapped to the current roster on load — see Finding #29).

/** Coerce the stored/sent jsonb into clean template entries (defensive on read AND write). */
function normalizeTemplateEntries(raw: unknown): RepTeamLineupTemplateEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: RepTeamLineupTemplateEntry[] = [];
  for (const e of raw) {
    if (!e || typeof e !== 'object') continue;
    const o = e as Record<string, unknown>;
    const playerId = typeof o.playerId === 'string' ? o.playerId : '';
    if (!playerId) continue;
    const battingOrder = typeof o.battingOrder === 'number' && Number.isFinite(o.battingOrder)
      ? o.battingOrder : null;
    const starter = o.starter !== false;
    const ipRaw = o.inningPositions && typeof o.inningPositions === 'object' && !Array.isArray(o.inningPositions)
      ? o.inningPositions as Record<string, unknown> : {};
    const inningPositions: Record<string, string> = {};
    for (const [k, v] of Object.entries(ipRaw)) if (typeof v === 'string' && v) inningPositions[k] = v;
    out.push({ playerId, battingOrder, starter, inningPositions });
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRepTeamLineupTemplate(r: any): RepTeamLineupTemplate {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    programYearId: r.program_year_id,
    name: r.name,
    lineupMode: r.lineup_mode,
    inningCount: r.inning_count,
    entries: normalizeTemplateEntries(r.entries),
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTeamLineupTemplates(
  teamId: string,
  programYearId: string,
): Promise<RepTeamLineupTemplate[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineup_templates')
    .select('*')
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamLineupTemplate);
}

export async function createRepTeamLineupTemplate(fields: {
  orgId: string;
  teamId: string;
  programYearId: string;
  name: string;
  lineupMode: RepLineupMode;
  inningCount: number;
  entries: RepTeamLineupTemplateEntry[];
  createdBy?: string | null;
}): Promise<RepTeamLineupTemplate> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineup_templates')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      program_year_id: fields.programYearId,
      name: fields.name.trim(),
      lineup_mode: fields.lineupMode,
      inning_count: fields.inningCount,
      entries: normalizeTemplateEntries(fields.entries),
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamLineupTemplate(data);
}

/**
 * Scoped delete — team AND SEASON.
 *
 * ⚠ THE SEASON IS NOT DECORATION HERE (2026-08-15). `rep_team_lineup_templates` is keyed by
 * program year, so `id + team_id` alone reaches a FINISHED season's template from a live-season
 * write route: a coach on 2027 could delete a template belonging to 2026 by pasting its id. The
 * team check reads as tight, which is exactly why it survived — it is the same reasoning that
 * already let an archived fundraiser be renamed (mig-237 build), fixed there and left standing in
 * three siblings.
 */
export async function deleteRepTeamLineupTemplate(id: string, teamId: string, programYearId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_lineup_templates')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId);
  if (error) throw error;
}

/** Scoped partial update — team AND SEASON, for the reason written over the delete above. Only
 *  provided fields are written; returns null if the row doesn't exist, isn't this team's, isn't
 *  this season's, or if nothing was provided. */
export async function updateRepTeamLineupTemplate(id: string, teamId: string, programYearId: string, fields: {
  name?: string;
  lineupMode?: RepLineupMode;
  inningCount?: number;
  entries?: RepTeamLineupTemplateEntry[];
}): Promise<RepTeamLineupTemplate | null> {
  const patch: Record<string, unknown> = {};
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.lineupMode !== undefined) patch.lineup_mode = fields.lineupMode;
  if (fields.inningCount !== undefined) patch.inning_count = fields.inningCount;
  if (fields.entries !== undefined) patch.entries = normalizeTemplateEntries(fields.entries);
  if (Object.keys(patch).length === 0) return null;
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineup_templates')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamLineupTemplate(data) : null;
}

// Coach Tags (Coach Tags & Player Awards, Phase 1 — game tags; 'expense' reserved for Phase 3)

function mapRepTeamTag(r: any): RepTeamTag {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    kind: r.kind,
    name: r.name,
    // Degrades to null pre-migration (303) — a library read on a database without the column
    // must not throw, and "unlinked" is the honest reading of "the column isn't there".
    userId: r.user_id ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Link a 'staff' tag to a person, or unlink it (mig 303). Scoped by team_id like every other tag
 * write here, so the club's shared words (team_id NULL) can never be made into a person — the
 * CHECK constraint refuses it too, and this is the sentence rather than the 23514.
 *
 * ⚠ The caller proves the person is on THIS team's staff this season before calling — the column
 * is a bare FK to auth.users and would happily hold a stranger. Returns null when no team row
 * matched (a 404 for the route), and throws the partial-unique 23505 when this person already IS
 * another of the team's words (one person per tag per team).
 */
export async function setRepTeamTagUser(id: string, teamId: string, userId: string | null): Promise<RepTeamTag | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .update({ user_id: userId })
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('kind', 'staff')
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamTag(data) : null;
}

/**
 * Is this tag id one this team may actually use — its own, or the club's shared set?
 *
 * ⚠ Every write that accepts a tag id from a client must pass through here. RLS on the link tables
 * is reached through the tagged THING (a drill, a template), not through the tag, so nothing at the
 * database layer stops a route from linking one club's drill to another club's tag. This is that
 * check, and it is why the id is proved rather than trusted.
 */
/** Does `tagId` belong to this org's `kind` vocabulary, and is it usable by this team (its own, or
 *  the club's shared set)? The one check every write that accepts a client-supplied tag id runs
 *  before trusting it — never inferred from the id alone. */
export async function isTeamTagOfKind(
  tagId: string, orgId: string, teamId: string, kind: RepTagKind,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .select('id, team_id')
    .eq('id', tagId)
    .eq('org_id', orgId)
    .eq('kind', kind)
    .maybeSingle();
  // ⚠ Check `error` before believing an empty result — a select naming a column that does not exist
  // returns {data:null}, which reads exactly like "no such tag".
  if (error) throw error;
  if (!data) return false;
  return data.team_id === null || data.team_id === teamId;
}

export async function isTeamFocusTag(tagId: string, orgId: string, teamId: string): Promise<boolean> {
  return isTeamTagOfKind(tagId, orgId, teamId, 'focus');
}

export async function getRepTeamTags(teamId: string, kind: RepTagKind = 'game'): Promise<RepTeamTag[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .select('*')
    .eq('team_id', teamId)
    .eq('kind', kind)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamTag);
}

export async function createRepTeamTag(fields: {
  orgId: string;
  teamId: string;
  kind: RepTagKind;
  name: string;
  createdBy?: string | null;
  /** 'staff' only (mig 303): mint the word already linked to a person — the picker's "pick a
   *  person" path. The caller proves the person is on the team's staff. */
  userId?: string | null;
}): Promise<RepTeamTag> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      kind: fields.kind,
      name: fields.name.trim(),
      created_by: fields.createdBy ?? null,
      ...(fields.userId ? { user_id: fields.userId } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamTag(data);
}

/** Scoped rename (team_id guards against cross-team edits even if RLS is bypassed). */
export async function renameRepTeamTag(id: string, teamId: string, name: string): Promise<RepTeamTag | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .update({ name: name.trim() })
    .eq('id', id)
    .eq('team_id', teamId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamTag(data) : null;
}

/** Scoped delete. Drops the tag's `rep_team_event_tags` links via FK cascade with NO re-pointing —
 *  merging (below) is the history-preserving path; this is for a tag that was never really used. */
/** Returns true if a row was actually deleted, false on a no-op (wrong id, or a cross-team id
 *  scoped out by the team_id match) — so the route can 404 instead of a false-success `{ok:true}`. */
export async function deleteRepTeamTag(id: string, teamId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Atomically re-points every event-tag link from the loser tag to the winner, then deletes the
 *  loser (Postgres function `merge_rep_team_tags` — migration 181). Both tags must belong to
 *  `teamId`, checked here so a cross-team id can't even reach the RPC (the function itself also
 *  guards same-team/same-kind as a defense-in-depth backstop). */
export async function mergeRepTeamTags(
  winnerId: string,
  loserId: string,
  teamId: string,
  beforeDestructive?: () => Promise<void>,
): Promise<void> {
  const [winner, loser] = await Promise.all([
    supabaseAdmin.from('rep_team_tags').select('id, team_id').eq('id', winnerId).maybeSingle(),
    supabaseAdmin.from('rep_team_tags').select('id, team_id').eq('id', loserId).maybeSingle(),
  ]);
  if (winner.error) throw winner.error;
  if (loser.error) throw loser.error;
  if (!winner.data || winner.data.team_id !== teamId) throw new Error('Tag not found');
  if (!loser.data || loser.data.team_id !== teamId) throw new Error('Tag not found');

  // ⚠⚠ THE LAST SAFE MOMENT — after both ids are proved to be this team's, before anything is
  // destroyed. `merge_rep_team_tags` DELETEs the loser row, so work that must not outlive a
  // failure (re-pointing ids that live inside jsonb, with no FK to carry them) belongs HERE and not
  // after the call. Run afterwards, a throw leaves the merge committed and the ids dangling while
  // the coach is told "Merge failed"; run here, a throw leaves the loser tag alive and every plan
  // untouched, so the coach can simply try again. The sibling DELETE route has always ordered it
  // this way — merge was the odd one out.
  if (beforeDestructive) await beforeDestructive();

  const { error } = await supabaseAdmin.rpc('merge_rep_team_tags', {
    p_winner_tag_id: winnerId,
    p_loser_tag_id: loserId,
  });
  if (error) throw error;
}

/** event_id -> tag_id[] for a set of events (e.g. a team's whole season) — one query instead of
 *  per-event lookups, mirroring the lineup-flag batching on the events GET. */
export async function getRepTeamEventTagsMap(eventIds: string[]): Promise<Record<string, string[]>> {
  if (eventIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_event_tags')
    .select('event_id, tag_id')
    .in('event_id', eventIds);
  if (error) throw error;
  const map: Record<string, string[]> = {};
  for (const row of data ?? []) {
    (map[row.event_id] ??= []).push(row.tag_id);
  }
  return map;
}

/**
 * The tags on a set of events, resolved to `{id, name}` and narrowed to ONE kind.
 *
 * ⚠ `rep_team_event_tags` is shared by game tags and a practice plan's own tags (mig 221), told
 * apart ONLY by the tag's `kind`. A caller that skips the narrowing gets a practice list carrying
 * game tags and a game list carrying practice tags — which is why the filter lives here rather
 * than being re-derived by each surface.
 *
 * Names, not just ids, because every consumer renders them: the looking-back list, its filter
 * chips and the read-only past plan. One query for a whole season, like `getRepTeamEventTagsMap`.
 */
export async function getRepTeamEventTagsByKind(
  eventIds: string[], kind: RepTagKind,
): Promise<Record<string, { id: string; name: string }[]>> {
  if (eventIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_event_tags')
    .select('event_id, rep_team_tags!inner(id, name, kind)')
    .in('event_id', eventIds)
    .eq('rep_team_tags.kind', kind);
  if (error) throw error;
  const map: Record<string, { id: string; name: string }[]> = {};
  for (const row of (data ?? []) as any[]) {
    const tag = row.rep_team_tags;
    if (!tag?.id || !tag?.name) continue;
    (map[row.event_id] ??= []).push({ id: tag.id, name: tag.name });
  }
  // A stable order so two loads of the same practice never re-shuffle its chips.
  for (const list of Object.values(map)) list.sort((a, b) => a.name.localeCompare(b.name));
  return map;
}

// ⚠ THERE IS DELIBERATELY NO UNSCOPED `setRepTeamEventTags` ANY MORE (removed 2026-08-02).
//
// It replaced EVERY tag row on an event, which was complete and correct while game tags were the
// only kind in `rep_team_event_tags`. Migration 221 put a practice plan's own 'focus' tags in that
// same table, and the old writer instantly became a footgun: any caller saving a game's tags on an
// event that also carried focus tags would silently delete them, and nothing would fail.
//
// It was still dormant when this was written — the schedule form only sends `tagIds` for
// game-shaped event types — but that was a property of one form, not a guard. Deleting the
// function is the guard: `setRepTeamEventTagsOfKind` below is the only way to write these rows,
// and it cannot touch a kind it was not asked about.

/**
 * Replace only the tags OF ONE KIND on an event, leaving the others untouched.
 *
 * ⚠ **This exists because `setRepTeamEventTags` above deletes every link on the event**, which was
 * complete when game tags were the only kind and stopped being so in mig 221: a practice plan's
 * own tags are rows in the same table. Saving a plan's tags through the unscoped writer would
 * silently delete the game tags on the same event — a coach's schedule filters quietly emptying
 * because they tagged a practice "Hitting".
 *
 * Read-then-narrow rather than a join-delete, because PostgREST cannot filter a DELETE on a joined
 * table: the links are read with their kinds, only this kind's are removed, and the new set goes
 * in. Both queries are keyed on one event, so the set is tiny.
 *
 * The caller must have already proved every id belongs to this team's library of that kind.
 */
export async function setRepTeamEventTagsOfKind(
  eventId: string, kind: RepTagKind, tagIds: string[],
): Promise<void> {
  const { data: existing, error: readError } = await supabaseAdmin
    .from('rep_team_event_tags')
    .select('tag_id, rep_team_tags!inner(id, kind)')
    .eq('event_id', eventId)
    .eq('rep_team_tags.kind', kind);
  if (readError) throw readError;

  const have = new Set((existing ?? []).map((r: any) => r.tag_id));
  const toRemove = [...have].filter(id => !tagIds.includes(id));
  const toAdd = tagIds.filter(id => !have.has(id));

  // ⚠ The two writes touch DISJOINT tag ids on the same event, so neither depends on the other's
  // result — swapping one tag for another is one round trip, not two. Sequencing them bought
  // nothing but latency on the commonest edit.
  const [removed, added] = await Promise.all([
    toRemove.length
      ? supabaseAdmin.from('rep_team_event_tags').delete().eq('event_id', eventId).in('tag_id', toRemove)
      : Promise.resolve({ error: null }),
    /**
     * ⚠ **UPSERT, not INSERT — this write races itself.** The tag picker saves on every click with
     * no debounce, so two quick taps produce two overlapping requests that each read the same
     * "before" state and each conclude the first tag is new. A plain multi-row insert then hits the
     * (event_id, tag_id) primary key on the duplicate and **the whole statement fails** — so the
     * coach's SECOND tag is dropped too, by a conflict that had nothing to do with it.
     *
     * Ignoring the duplicate makes the write idempotent, which is what a replace-on-save should
     * have been all along: re-adding a tag that is already there is not an error, it is a no-op.
     */
    toAdd.length
      ? supabaseAdmin
          .from('rep_team_event_tags')
          .upsert(toAdd.map(tagId => ({ event_id: eventId, tag_id: tagId })), {
            onConflict: 'event_id,tag_id', ignoreDuplicates: true,
          })
      : Promise.resolve({ error: null }),
  ]);
  if (removed.error) throw removed.error;
  if (added.error) throw added.error;
}

// ── Tag library + org-authored shared tags (Coach Tags & Player Awards, Phase 3) ──

/** The full tag library a team sees for a kind: its OWN tags (team_id = teamId) plus the org's
 *  shared, admin-authored tags (team_id NULL, org_id = orgId). The picker/report consumers use this;
 *  the create-cap check keeps using getRepTeamTags (team-only) so shared tags don't eat a team's cap. */
export async function getRepTeamTagLibrary(teamId: string, kind: RepTagKind, orgId: string): Promise<RepTeamTag[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .select('*')
    .eq('kind', kind)
    .or(`team_id.eq.${teamId},and(team_id.is.null,org_id.eq.${orgId})`)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamTag);
}

/**
 * Team-scoped usage counts for a tag library (One Tag Idiom P0, COACH_TAGGING_PLAN.md
 * 2026-09-01): how many of THIS TEAM's records wear each tag — the number that makes the
 * manager's delete sentence honest ("It's on 12 records") and merge a real choice. The unit is
 * the tagged RECORD, never the link row.
 *
 * ⚠⚠ Every parent join re-asserts team_id (the check-then-act rule). An org-shared tag's links
 * span every team in the club, so `.in('tag_id', …)` alone would quietly count the neighbours'
 * records into this team's manager.
 *
 * ⚠ `rep_team_event_tags` holds TWO kinds' links (mig 221: game tags on games, a practice plan's
 * focus tags on practices) — `tag_id` decides which, so the `.in(tagIds)` filter keeps each
 * kind's count to its own library.
 */
export async function getRepTeamTagUsageCounts(
  teamId: string,
  kind: RepTagKind,
  tagIds: string[],
): Promise<Record<string, number>> {
  if (tagIds.length === 0) return {};

  // ⚠ staff/equipment ids live inside plan jsonb (no FK) and are counted by the walk the merge
  // itself uses — countTeamPlanTagUsage in lib/rep-practice-plan-tag-repoint.ts. That module is
  // `server-only` and THIS one is imported by client components (e.g. RulesAdmin), so the
  // dispatch lives at the call site (lib/coach-tag-routes.ts), never here.
  if (kind === 'staff' || kind === 'equipment') {
    throw new Error('staff/equipment usage counts come from countTeamPlanTagUsage — see lib/rep-practice-plan-tag-repoint.ts');
  }

  const counts: Record<string, number> = {};
  const tally = (rows: Array<{ tag_id: string }> | null) => {
    for (const r of rows ?? []) counts[r.tag_id] = (counts[r.tag_id] ?? 0) + 1;
  };

  if (kind === 'game' || kind === 'focus') {
    const { data, error } = await supabaseAdmin
      .from('rep_team_event_tags')
      .select('tag_id, rep_team_events!inner(team_id)')
      .eq('rep_team_events.team_id', teamId)
      .in('tag_id', tagIds);
    if (error) throw error;
    tally(data);
  }

  if (kind === 'expense') {
    const [expenses, fundraisers] = await Promise.all([
      supabaseAdmin
        .from('rep_team_expense_tags')
        .select('tag_id, rep_team_expenses!inner(team_id)')
        .eq('rep_team_expenses.team_id', teamId)
        .in('tag_id', tagIds),
      supabaseAdmin
        .from('rep_team_fundraiser_tags')
        .select('tag_id, rep_fundraisers!inner(team_id)')
        .eq('rep_fundraisers.team_id', teamId)
        .in('tag_id', tagIds),
    ]);
    if (expenses.error) throw expenses.error;
    if (fundraisers.error) throw fundraisers.error;
    tally(expenses.data);
    tally(fundraisers.data);
  }

  if (kind === 'focus') {
    const [drills, templates, circuits, goals] = await Promise.all([
      supabaseAdmin
        .from('rep_team_drill_tags')
        .select('tag_id, rep_team_drills!inner(team_id)')
        .eq('rep_team_drills.team_id', teamId)
        .in('tag_id', tagIds),
      supabaseAdmin
        .from('rep_team_plan_template_tags')
        .select('tag_id, rep_team_plan_templates!inner(team_id)')
        .eq('rep_team_plan_templates.team_id', teamId)
        .in('tag_id', tagIds),
      supabaseAdmin
        .from('rep_team_circuit_tags')
        .select('tag_id, rep_team_circuits!inner(team_id)')
        .eq('rep_team_circuits.team_id', teamId)
        .in('tag_id', tagIds),
      supabaseAdmin
        .from('rep_player_development_goals')
        .select('tag_id')
        .eq('team_id', teamId)
        .in('tag_id', tagIds),
    ]);
    if (drills.error) throw drills.error;
    if (templates.error) throw templates.error;
    if (circuits.error) throw circuits.error;
    if (goals.error) throw goals.error;
    tally(drills.data);
    tally(templates.data);
    tally(circuits.data);
    tally(goals.data as Array<{ tag_id: string }> | null);
  }

  return counts;
}

/** Org-authored shared tags of a kind (team_id NULL) — the admin Shared Library screen. */
export async function getOrgSharedTags(orgId: string, kind: RepTagKind): Promise<RepTeamTag[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .select('*')
    .eq('org_id', orgId)
    .is('team_id', null)
    .eq('kind', kind)
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamTag);
}

export async function createOrgSharedTag(fields: {
  orgId: string; kind: RepTagKind; name: string; createdBy?: string | null;
}): Promise<RepTeamTag> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .insert({
      org_id: fields.orgId,
      team_id: null,
      kind: fields.kind,
      name: fields.name.trim(),
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamTag(data);
}

/** Scoped rename of a shared tag (org_id + team_id IS NULL guards against touching a team tag). */
export async function renameOrgSharedTag(id: string, orgId: string, name: string): Promise<RepTeamTag | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .update({ name: name.trim(), updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('org_id', orgId)
    .is('team_id', null)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamTag(data) : null;
}

/** Scoped delete of a shared tag. Returns true if a row was removed (false → 404). Any expense/event
 *  links drop via FK cascade (un-sharing an unused-ish tag; merge is the history-preserving path). */
export async function deleteOrgSharedTag(id: string, orgId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .delete()
    .eq('id', id)
    .eq('org_id', orgId)
    .is('team_id', null)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Atomic merge of two shared tags (both team_id NULL, same org, same kind) — same RPC as the team
 *  path (migration 184 made it re-point expense links too and treat NULL=NULL as same-scope). */
export async function mergeOrgSharedTags(winnerId: string, loserId: string, orgId: string): Promise<void> {
  const [winner, loser] = await Promise.all([
    supabaseAdmin.from('rep_team_tags').select('id, org_id, team_id').eq('id', winnerId).maybeSingle(),
    supabaseAdmin.from('rep_team_tags').select('id, org_id, team_id').eq('id', loserId).maybeSingle(),
  ]);
  if (winner.error) throw winner.error;
  if (loser.error) throw loser.error;
  if (!winner.data || winner.data.org_id !== orgId || winner.data.team_id !== null) throw new Error('Tag not found');
  if (!loser.data || loser.data.org_id !== orgId || loser.data.team_id !== null) throw new Error('Tag not found');

  const { error } = await supabaseAdmin.rpc('merge_rep_team_tags', {
    p_winner_tag_id: winnerId,
    p_loser_tag_id: loserId,
  });
  if (error) throw error;
}

// ── Expense tags (Coach Tags & Player Awards, Phase 3) — mirrors the event-tag helpers ──

/** expense_id -> tag_id[] for a set of expenses (one query, mirrors getRepTeamEventTagsMap). */
export async function getRepTeamExpenseTagsMap(expenseIds: string[]): Promise<Record<string, string[]>> {
  if (expenseIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_expense_tags')
    .select('expense_id, tag_id')
    .in('expense_id', expenseIds);
  if (error) throw error;
  const map: Record<string, string[]> = {};
  for (const row of data ?? []) {
    (map[row.expense_id] ??= []).push(row.tag_id);
  }
  return map;
}

/** Replace-on-save: sets the full tag set for one expense (delete then insert). Caller must have
 *  validated tagIds belong to this team's expense-tag library (this function trusts its input). */
export async function setRepTeamExpenseTags(expenseId: string, tagIds: string[]): Promise<void> {
  const { error: delError } = await supabaseAdmin.from('rep_team_expense_tags').delete().eq('expense_id', expenseId);
  if (delError) throw delError;
  if (tagIds.length === 0) return;
  const { error: insError } = await supabaseAdmin
    .from('rep_team_expense_tags')
    .insert(tagIds.map(tagId => ({ expense_id: expenseId, tag_id: tagId })));
  if (insError) throw insError;
}

// ── Fundraising tags (migration 239) — the SAME money vocabulary, on money coming IN ──
//
// ⚠ Deliberately the `expense` tag kind, not a new one. A coach who tags a cost "Winter dome" has
// to be able to tag the sponsor who paid for it with that same label, or the money-tag report ends
// up with two vocabularies that look like one. The junction table differs only because the FK has
// to point at a different parent (the mig-184 finding, arriving a second time).

/** fundraiser_id -> tag_id[] for a set of records (one query, mirrors the expense map). */
export async function getRepTeamFundraiserTagsMap(fundraiserIds: string[]): Promise<Record<string, string[]>> {
  if (fundraiserIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_fundraiser_tags')
    .select('fundraiser_id, tag_id')
    .in('fundraiser_id', fundraiserIds);
  if (error) throw error;
  const map: Record<string, string[]> = {};
  for (const row of data ?? []) {
    (map[row.fundraiser_id] ??= []).push(row.tag_id);
  }
  return map;
}

/** Replace-on-save: the full tag set for one fundraiser or sponsor. Caller must have validated
 *  that every id belongs to this team's money-tag library (this function trusts its input). */
export async function setRepTeamFundraiserTags(fundraiserId: string, tagIds: string[]): Promise<void> {
  const { error: delError } = await supabaseAdmin
    .from('rep_team_fundraiser_tags').delete().eq('fundraiser_id', fundraiserId);
  if (delError) throw delError;
  if (tagIds.length === 0) return;
  const { error: insError } = await supabaseAdmin
    .from('rep_team_fundraiser_tags')
    .insert(tagIds.map(tagId => ({ fundraiser_id: fundraiserId, tag_id: tagId })));
  if (insError) throw insError;
}

// Player Awards (Coach Tags & Player Awards, Phase 2)

function mapRepTeamAwardType(r: any): RepTeamAwardType {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    emoji: r.emoji ?? null,
    sortOrder: r.sort_order,
    isActive: r.is_active,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

const STARTER_AWARD_TYPES: { name: string; emoji: string }[] = [
  { name: 'MVP', emoji: '🏆' },
  { name: 'Best Hitter', emoji: '💪' },
  { name: 'Hustle Award', emoji: '🔥' },
];

export async function getRepTeamAwardTypes(
  teamId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamAwardType[]> {
  let q = supabaseAdmin.from('rep_team_award_types').select('*').eq('team_id', teamId);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  const { data, error } = await q.order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamAwardType);
}

export async function createRepTeamAwardType(fields: {
  orgId: string; teamId: string; name: string; emoji?: string | null; createdBy?: string | null;
}): Promise<RepTeamAwardType> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_award_types')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      name: fields.name.trim(),
      emoji: fields.emoji?.trim() || null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamAwardType(data);
}

/** Scoped update — bundles rename + icon change as one "Edit" action, and doubles as
 *  retire/restore via isActive. team_id guards against cross-team edits even if RLS is
 *  bypassed. Never a delete — award types are only ever soft-retired (migration 182). */
export async function updateRepTeamAwardType(
  id: string, teamId: string,
  fields: { name?: string; emoji?: string | null; isActive?: boolean },
): Promise<RepTeamAwardType | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.emoji !== undefined) patch.emoji = fields.emoji?.trim() || null;
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;
  const { data, error } = await supabaseAdmin
    .from('rep_team_award_types')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamAwardType(data) : null;
}

// ── Award-type library + org-authored shared award types (Phase 3) ──

/** The full award-type library a team sees: its OWN types plus the org's shared, admin-authored
 *  types (team_id NULL). Shared types are always active-only (a retired shared type is gone for
 *  everyone); team types honor includeRetired for the team's own manager modal.
 *
 *  ⚠ This is the list of what a team can OFFER. Never name an award already given from it — a retired
 *  club award is not here. Use `getRepAwardTypesByIds` with the ids the awards hold. */
export async function getRepTeamAwardTypeLibrary(
  teamId: string, orgId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamAwardType[]> {
  const [teamTypes, orgTypes] = await Promise.all([
    getRepTeamAwardTypes(teamId, { includeRetired: opts?.includeRetired }),
    getOrgSharedAwardTypes(orgId, { includeRetired: false }),
  ]);
  // Shared first so they head the picker, then the team's own.
  return [...orgTypes, ...teamTypes];
}

/** The award types behind awards ALREADY GIVEN, by the ids those awards hold — retired or not, the
 *  team's own or the club's, so a past award always keeps its name (Coach Awards and Goals Stage 2,
 *  defect 2, 2026-12-07: a retired club-wide award read as just "Award"). Pass only ids read off the
 *  caller's own award rows; it does not scope by team. */
export async function getRepAwardTypesByIds(ids: readonly string[]): Promise<RepTeamAwardType[]> {
  const unique = Array.from(new Set(ids));
  if (unique.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('rep_team_award_types').select('*').in('id', unique);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamAwardType);
}

export async function getOrgSharedAwardTypes(
  orgId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamAwardType[]> {
  let q = supabaseAdmin.from('rep_team_award_types').select('*').eq('org_id', orgId).is('team_id', null);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  const { data, error } = await q.order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamAwardType);
}

export async function createOrgSharedAwardType(fields: {
  orgId: string; name: string; emoji?: string | null; createdBy?: string | null;
}): Promise<RepTeamAwardType> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_award_types')
    .insert({
      org_id: fields.orgId,
      team_id: null,
      name: fields.name.trim(),
      emoji: fields.emoji?.trim() || null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamAwardType(data);
}

/** Scoped update of a shared award type (org_id + team_id IS NULL) — rename/icon/retire/restore,
 *  same bundled shape as updateRepTeamAwardType. */
export async function updateOrgSharedAwardType(
  id: string, orgId: string,
  fields: { name?: string; emoji?: string | null; isActive?: boolean },
): Promise<RepTeamAwardType | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.emoji !== undefined) patch.emoji = fields.emoji?.trim() || null;
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;
  const { data, error } = await supabaseAdmin
    .from('rep_team_award_types')
    .update(patch)
    .eq('id', id)
    .eq('org_id', orgId)
    .is('team_id', null)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamAwardType(data) : null;
}

/** Team-scoped, ALL-TIME usage count per award type (own or shared) — the honesty prerequisite
 *  for the remove dialog: "does ANY record depend on this chip", not "this season". Unlike the
 *  game/money/focus tag counter, `rep_player_awards` already carries its own `team_id` column
 *  (a first-class record, not a join table), so a shared type's count is re-asserted to THIS
 *  team's awards with a plain filter rather than an inner join through a parent table. */
export async function getRepTeamAwardTypeUsageCounts(
  teamId: string, typeIds: string[],
): Promise<Record<string, number>> {
  if (typeIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('award_type_id')
    .eq('team_id', teamId)
    .in('award_type_id', typeIds);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const r of data ?? []) counts[r.award_type_id] = (counts[r.award_type_id] ?? 0) + 1;
  return counts;
}

/** Scoped hard delete — only ever called once the route has confirmed zero usage; the FK
 *  RESTRICT on rep_player_awards.award_type_id (migration 182) is the backstop that turns an
 *  in-use attempt into a 23503 rather than a silent no-op. Returns false on a no-op (wrong id,
 *  or a cross-team id scoped out by the team_id match). */
export async function deleteRepTeamAwardType(id: string, teamId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_award_types')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Proves BOTH ids belong to the caller's team (check-then-act — a shared, org-authored type is
 *  never merged from a team route) before calling `merge_rep_team_award_types` (migration 289),
 *  which collapses R5 collisions, re-points the rest, and deletes the loser type. */
export async function mergeRepTeamAwardTypes(
  winnerId: string, loserId: string, teamId: string,
): Promise<{ moved: number; dropped: number }> {
  const { data: owned, error: ownedErr } = await supabaseAdmin
    .from('rep_team_award_types')
    .select('id')
    .eq('team_id', teamId)
    .in('id', [winnerId, loserId]);
  if (ownedErr) throw ownedErr;
  if ((owned ?? []).length !== 2) {
    throw new Error('Both award types must belong to your team');
  }
  const { data, error } = await supabaseAdmin
    .rpc('merge_rep_team_award_types', { p_winner: winnerId, p_loser: loserId, p_team: teamId })
    .single();
  if (error) throw error;
  const row = data as { moved: number; dropped: number };
  return { moved: row.moved, dropped: row.dropped };
}

export interface AwardTypeMergePreview {
  moved: number;
  dropped: number;
  collisions: { playerName: string; occasionLabel: string }[];
}

/** The merge confirm's preview — same `{ moved, dropped }` shape and the SAME collision rule
 *  (`sameAwardOccasion`, R5) the `merge_rep_team_award_types` RPC applies, computed here in JS
 *  rather than a second hand-written SQL derivation, so a dialog can state the consequence
 *  BEFORE the coach taps Merge. Read-only — never call before the ownership proof the route's
 *  caller (mergeRepTeamAwardTypes) already does for the real merge. */
export async function previewMergeRepTeamAwardTypes(
  winnerId: string, loserId: string, teamId: string,
): Promise<AwardTypeMergePreview> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('id, player_id, award_type_id, event_id, tournament_label, awarded_at, created_at')
    .eq('team_id', teamId)
    .in('award_type_id', [winnerId, loserId]);
  if (error) throw error;
  const rows = (data ?? []) as {
    id: string; player_id: string; award_type_id: string;
    event_id: string | null; tournament_label: string | null; awarded_at: string; created_at: string;
  }[];
  const loserAwards = rows.filter(r => r.award_type_id === loserId);
  const winnerAwards = rows.filter(r => r.award_type_id === winnerId);
  const toMergeAward = (r: typeof rows[number]) => ({
    id: r.id, playerId: r.player_id, eventId: r.event_id,
    tournamentLabel: r.tournament_label, awardedAt: r.awarded_at,
  });
  const pairedCollisions = resolveAwardTypeMergeCollisions(
    loserAwards.map(toMergeAward), winnerAwards.map(toMergeAward),
  );
  const loserById = new Map(loserAwards.map(l => [l.id, l]));

  // An award can be tied to any event (2026-09-25), so a collision reads the event's kind — "for the
  // Sep 21 practice", "for Team pizza night" — never "game" for everything.
  const collidingEventIds = [...new Set(pairedCollisions
    .map(pair => loserById.get(pair.loserAwardId)?.event_id)
    .filter((id): id is string => !!id))];
  const eventsRes = collidingEventIds.length > 0
    ? await supabaseAdmin.from('rep_team_events').select('id, event_type, name').in('id', collidingEventIds)
    : { data: [] as { id: string; event_type: string; name: string }[], error: null };
  if (eventsRes.error) throw eventsRes.error;
  const eventById = new Map((eventsRes.data ?? []).map(e => [e.id, { eventType: e.event_type, name: e.name }]));

  const collisions: { playerId: string; occasionLabel: string }[] = [];
  for (const pair of pairedCollisions) {
    const l = loserById.get(pair.loserAwardId);
    if (!l) continue;
    const shortDate = formatStoredDate(l.awarded_at, { withYear: false });
    collisions.push({
      playerId: l.player_id,
      occasionLabel: describeDatedAwardOccasion(
        { eventId: l.event_id, tournamentLabel: l.tournament_label },
        l.event_id ? (eventById.get(l.event_id) ?? null) : null,
        shortDate,
      ),
    });
  }

  const playerIds = [...new Set(collisions.map(c => c.playerId))];
  const players = playerIds.length > 0 ? await getRepRosterPlayersByIds(playerIds, teamId) : [];
  const nameById = new Map(players.map(p => [p.id, formatPlayerFirstLast(p) || 'A player']));

  return {
    moved: loserAwards.length,
    dropped: collisions.length,
    collisions: collisions.map(c => ({
      playerName: nameById.get(c.playerId) ?? 'A player',
      occasionLabel: c.occasionLabel,
    })),
  };
}

function mapRepPlayerAward(r: any): RepPlayerAward {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    playerId: r.player_id,
    awardTypeId: r.award_type_id,
    eventId: r.event_id ?? null,
    tournamentLabel: r.tournament_label ?? null,
    awardedAt: r.awarded_at,
    note: r.note ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTeamPlayerAwards(teamId: string): Promise<RepPlayerAward[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('*')
    .eq('team_id', teamId)
    .order('awarded_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerAward);
}

/** Team awards joined with the award type (incl. retired, so history still resolves a name/
 *  emoji) and the player's display name, plus the opponent for event-linked awards — the
 *  single fetch Insights › Awards needs (By player + Full history). */
/**
 * ⚠⚠ AWARDS ARE TEAM-SCOPED, NOT SEASON-SCOPED — apply this to anything showing ONE season.
 *
 * `rep_player_awards` has no `program_year_id` column and needs none: `player_id` points at a
 * `rep_roster_players` row, and rollover mints a NEW roster row per player per season, so a
 * player id already belongs to exactly one year. But the lookups above filter by `team_id`, which
 * spans every season the team has ever had. A screen that shows one season must therefore narrow
 * by that season's ROSTER, and the narrowing is invisible when it is missing: every row renders,
 * the counts add up, and a second-year team is quietly told last year's awards are this
 * year's.
 *
 * That is exactly what the "Who's earning it?" report did until 2026-08-16 — it printed "N awards
 * given this season" over every award the team had ever handed out. Season Wrapped had the
 * narrowing right from the start; this exists so the reason lives beside the getter that needs it
 * rather than in one caller that happened to remember.
 */
export function scopeAwardsToSeasonRoster<T extends { playerId: string }>(
  awards: T[],
  seasonRoster: { id: string }[],
): T[] {
  const rosterIds = new Set(seasonRoster.map(p => p.id));
  return awards.filter(a => rosterIds.has(a.playerId));
}

export async function getRepTeamPlayerAwardsHydrated(teamId: string): Promise<RepPlayerAward[]> {
  const awards = await getRepTeamPlayerAwards(teamId);
  if (awards.length === 0) return [];

  const playerIds = Array.from(new Set(awards.map(a => a.playerId)));
  const eventIds = Array.from(new Set(awards.map(a => a.eventId).filter((id): id is string => !!id)));
  const [types, playersRes, eventsRes] = await Promise.all([
    getRepAwardTypesByIds(awards.map(a => a.awardTypeId)),
    supabaseAdmin.from('rep_roster_players').select('id, player_first_name, player_last_name').in('id', playerIds),
    eventIds.length
      ? supabaseAdmin.from('rep_team_events').select('id, event_type, name, opponent').in('id', eventIds)
      : Promise.resolve({ data: [] as { id: string; event_type: string; name: string; opponent: string | null }[], error: null }),
  ]);
  if (playersRes.error) throw playersRes.error;
  if (eventsRes.error) throw eventsRes.error;

  const typeById = new Map(types.map(t => [t.id, t]));
  const nameById = new Map((playersRes.data ?? []).map(p =>
    [p.id, [p.player_first_name, p.player_last_name].filter(Boolean).join(' ')]));
  // Any event can carry an award (2026-09-25) — the label is the event's, not only an opponent.
  const eventById = new Map((eventsRes.data ?? []).map(e => [e.id, { eventType: e.event_type, name: e.name, opponent: e.opponent }]));

  return awards.map(a => ({
    ...a,
    awardType: typeById.get(a.awardTypeId),
    playerName: nameById.get(a.playerId) ?? 'Unknown player',
    occasionLabel: awardOccasionLabel(a.eventId ? (eventById.get(a.eventId) ?? null) : null, a.tournamentLabel),
    eventType: a.eventId ? (eventById.get(a.eventId)?.eventType ?? null) : null,
  }));
}

export async function getRepPlayerAwardsForPlayer(playerId: string): Promise<RepPlayerAward[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('*')
    .eq('player_id', playerId)
    .order('awarded_at', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerAward);
}

/** event_id -> award count for a set of events (schedule list's trophy badge) — mirrors
 *  getRepTeamEventTagsMap's batching. */
export async function getRepEventAwardCountsMap(eventIds: string[]): Promise<Record<string, number>> {
  if (eventIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('event_id')
    .in('event_id', eventIds);
  if (error) throw error;
  const map: Record<string, number> = {};
  for (const row of data ?? []) {
    if (!row.event_id) continue;
    map[row.event_id] = (map[row.event_id] ?? 0) + 1;
  }
  return map;
}

export async function createRepPlayerAward(fields: {
  orgId: string; teamId: string; playerId: string; awardTypeId: string;
  eventId?: string | null; tournamentLabel?: string | null; awardedAt: string;
  note?: string | null; createdBy?: string | null;
}): Promise<RepPlayerAward> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      player_id: fields.playerId,
      award_type_id: fields.awardTypeId,
      event_id: fields.eventId ?? null,
      // Mutually exclusive by construction (see rep_player_awards gotcha 1) — enforced here,
      // not just by the give-award route's own if/else, so any future caller can't accidentally
      // persist both at once.
      tournament_label: fields.eventId ? null : (fields.tournamentLabel?.trim() || null),
      awarded_at: fields.awardedAt,
      note: fields.note?.trim() || null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerAward(data);
}

/**
 * R5 (owner, 2026-09-11): a player holds a given award ONCE PER OCCASION — the game for a
 * game-linked award, or the date + label for a general one (the rule stated as a pure predicate
 * in `lib/rep-award-occasion.ts:sameAwardOccasion` — this is that same rule as a SQL filter,
 * since a DB query can't call a JS function; keep the two in sync by hand if either changes).
 * This is the APP-LEVEL half of the rule (migration 289 adds the two partial unique indexes that
 * make it airtight against a race); Give and Edit both call this before writing.
 * `excludeAwardId` lets Edit check without tripping over the very row it is updating.
 */
export async function findRepPlayerAwardCollision(
  teamId: string,
  playerId: string,
  awardTypeId: string,
  occasion: { eventId: string | null; tournamentLabel: string | null; awardedAt: string },
  excludeAwardId?: string,
): Promise<boolean> {
  let query = supabaseAdmin
    .from('rep_player_awards')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId)
    .eq('player_id', playerId)
    .eq('award_type_id', awardTypeId);

  if (occasion.eventId) {
    query = query.eq('event_id', occasion.eventId);
  } else {
    // NULL-correct: two general awards with no label collide with each other, not with a
    // labelled one — `.eq('tournament_label', null)` would never match (PostgREST needs `.is()`
    // for NULL), which is exactly the branch that matters most here.
    query = query.is('event_id', null).eq('awarded_at', occasion.awardedAt);
    query = occasion.tournamentLabel
      ? query.eq('tournament_label', occasion.tournamentLabel)
      : query.is('tournament_label', null);
  }

  if (excludeAwardId) query = query.neq('id', excludeAwardId);

  const { count, error } = await query;
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** Scoped read — the PATCH route's "what does this award currently say" step, kept separate
 *  from `updateRepPlayerAward` so checking never itself writes `updated_at`. */
export async function getRepPlayerAwardById(id: string, teamId: string): Promise<RepPlayerAward | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .select('*')
    .eq('id', id)
    .eq('team_id', teamId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerAward(data) : null;
}

/**
 * Fix a mis-given award without a delete-and-redo. Scoped by `team_id`; `eventId` is never in
 * `fields` — which game an award is FOR is not editable (see the plan's architectural decisions;
 * a wrong game is remove-and-re-give, the same as a tag on the wrong event). Caller has already
 * run `findRepPlayerAwardCollision` (R5) before calling this.
 */
export async function updateRepPlayerAward(
  id: string,
  teamId: string,
  fields: { playerId?: string; awardTypeId?: string; tournamentLabel?: string | null; note?: string | null },
): Promise<RepPlayerAward | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.playerId !== undefined) patch.player_id = fields.playerId;
  if (fields.awardTypeId !== undefined) patch.award_type_id = fields.awardTypeId;
  if (fields.tournamentLabel !== undefined) patch.tournament_label = fields.tournamentLabel?.trim() || null;
  if (fields.note !== undefined) patch.note = fields.note?.trim() || null;

  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerAward(data) : null;
}

/** Scoped delete — undoes a mis-click. Returns true if a row was actually deleted, false on a
 *  no-op (wrong id, or a cross-team id scoped out by the team_id match). */
export async function deleteRepPlayerAward(id: string, teamId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_awards')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

export interface RepPlayerAwardsSummary {
  total: number;
  /** One row per award the player holds: how many times, and the day it was LAST given (YYYY-MM-DD).
   *  Newest first (Stage 2, A3: the player page reads Award / Last given / Times). */
  byType: { awardTypeId: string; name: string; emoji: string | null; count: number; lastAwardedAt: string }[];
}

/** No program-year filter needed — playerId itself is season-scoped (rollover mints a new
 *  player_id each season), so every award returned here already belongs to this season. */
export async function getRepPlayerAwardsSummary(playerId: string): Promise<RepPlayerAwardsSummary> {
  const awards = await getRepPlayerAwardsForPlayer(playerId);
  if (awards.length === 0) return { total: 0, byType: [] };

  const types = await getRepAwardTypesByIds(awards.map(a => a.awardTypeId));
  const typeById = new Map(types.map(t => [t.id, t]));

  // The awards arrive newest first (day, then save), so the first one met of each type is its last
  // given, and the types come out newest first — the order of the player's own season, not of how
  // many (Stage 2, A2's rule). Do not re-sort.
  const counts = new Map<string, { count: number; last: string }>();
  for (const a of awards) {
    const held = counts.get(a.awardTypeId);
    if (held) held.count += 1;
    else counts.set(a.awardTypeId, { count: 1, last: a.awardedAt });
  }

  const byType = Array.from(counts.entries())
    .map(([awardTypeId, { count, last }]) => {
      const t = typeById.get(awardTypeId);
      return { awardTypeId, name: t?.name ?? 'Award', emoji: t?.emoji ?? null, count, lastAwardedAt: last };
    });

  return { total: awards.length, byType };
}

// Player Development (roadmap Phase 3, slice 3A — migration 189)

function mapRepTeamMeasurableType(r: any): RepTeamMeasurableType {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    // The definition (mig 293). A legacy row reads test · record only · one attempt · last · no method.
    kind: r.kind ?? 'test',
    unit: r.unit ?? null,
    aim: r.aim ?? 'record',
    rangeFrom: r.range_from == null ? null : Number(r.range_from),
    rangeTo: r.range_to == null ? null : Number(r.range_to),
    method: r.method ?? null,
    attemptsPerSession: r.attempts_per_session ?? 1,
    headline: r.headline ?? 'last',
    descriptors: Array.isArray(r.descriptors) ? r.descriptors : [],
    forPositions: Array.isArray(r.for_positions) ? r.for_positions : [],
    sortOrder: r.sort_order,
    isActive: r.is_active,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** The definition's columns, from the reader's shape — one mapping for create and update. */
function measurableDefinitionColumns(fields: Partial<MeasurableTypeCreateFields>): Record<string, unknown> {
  const cols: Record<string, unknown> = {};
  if (fields.kind !== undefined) cols.kind = fields.kind;
  if (fields.name !== undefined) cols.name = fields.name.trim();
  if (fields.unit !== undefined) cols.unit = fields.unit == null ? null : fields.unit.trim();
  if (fields.aim !== undefined) cols.aim = fields.aim;
  if (fields.rangeFrom !== undefined) cols.range_from = fields.rangeFrom;
  if (fields.rangeTo !== undefined) cols.range_to = fields.rangeTo;
  if (fields.method !== undefined) cols.method = fields.method;
  if (fields.attemptsPerSession !== undefined) cols.attempts_per_session = fields.attemptsPerSession;
  if (fields.headline !== undefined) cols.headline = fields.headline;
  if (fields.descriptors !== undefined) cols.descriptors = fields.descriptors;
  if (fields.forPositions !== undefined) cols.for_positions = fields.forPositions;
  return cols;
}

/** NOT seeded (unlike award types) — measurables are deliberately coach-defined per team,
 *  sport-neutral by construction. The empty library renders an honest invitation instead. */
export async function getRepTeamMeasurableTypes(
  teamId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamMeasurableType[]> {
  let q = supabaseAdmin.from('rep_team_measurable_types').select('*').eq('team_id', teamId);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  const { data, error } = await q.order('sort_order', { ascending: true }).order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamMeasurableType);
}

export async function createRepTeamMeasurableType(fields: MeasurableTypeCreateFields & {
  orgId: string; teamId: string; createdBy?: string | null;
}): Promise<RepTeamMeasurableType> {
  const cols = measurableDefinitionColumns(fields);
  // Written only when set (the column's default is "everyone"), so defining a metric still works on a
  // database that has not received the column yet.
  if (!fields.forPositions?.length) delete cols.for_positions;
  const { data, error } = await supabaseAdmin
    .from('rep_team_measurable_types')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      created_by: fields.createdBy ?? null,
      ...cols,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamMeasurableType(data);
}

/** One definition by id, team-scoped — the editor's read and the patch route's "current". */
export async function getRepTeamMeasurableType(id: string, teamId: string): Promise<RepTeamMeasurableType | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_measurable_types').select('*').eq('id', id).eq('team_id', teamId).maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamMeasurableType(data) : null;
}

/** Does any result point at this definition? The unit is fixed once one does. Team-scoped like
 *  every sibling read, so a foreign id can never answer — even from a caller that forgot to check. */
export async function repTeamMeasurableTypeHasReadings(typeId: string, teamId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin
    .from('rep_player_measurables').select('id', { count: 'exact', head: true })
    .eq('measurable_type_id', typeId).eq('team_id', teamId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/**
 * Does ANY record point at this definition — a result, an observation, or a session's not-assessed
 * mark? Delete is offered only when nothing does (the three RESTRICT FKs refuse it otherwise, but
 * the sheet must know before it draws the button).
 */
export async function repTeamMeasurableTypeHasRecords(typeId: string, teamId: string): Promise<boolean> {
  const counts = await Promise.all((['rep_player_measurables', 'rep_player_observations', 'rep_evaluation_not_assessed'] as const).map(async table => {
    const { count, error } = await supabaseAdmin
      .from(table).select('id', { count: 'exact', head: true })
      .eq('measurable_type_id', typeId).eq('team_id', teamId);
    if (error) throw error;
    return count ?? 0;
  }));
  return counts.some(n => n > 0);
}

/**
 * The same two answers for EVERY definition of a team at once, so the Metrics tab can hand them to the
 * definition sheet before it opens (the sheet then paints complete instead of settling a moment later).
 * `hasReadings` = a result exists (fixes the unit); `hasRecords` = a result, an observation or a
 * not-assessed mark exists (no Delete). Paged: one read stops silently at the service's 1,000-row cap.
 */
export async function repTeamMeasurableTypeRecordFlags(teamId: string): Promise<Record<string, { hasReadings: boolean; hasRecords: boolean }>> {
  const idsIn = async (table: 'rep_player_measurables' | 'rep_player_observations' | 'rep_evaluation_not_assessed') => {
    const rows = await fetchAll<{ measurable_type_id: string }>((from, to) => supabaseAdmin
      .from(table).select('id, measurable_type_id').eq('team_id', teamId).order('id', { ascending: true }).range(from, to));
    return new Set(rows.map(r => r.measurable_type_id));
  };
  const [readings, observations, notAssessed] = await Promise.all([
    idsIn('rep_player_measurables'), idsIn('rep_player_observations'), idsIn('rep_evaluation_not_assessed'),
  ]);
  const out: Record<string, { hasReadings: boolean; hasRecords: boolean }> = {};
  for (const id of new Set([...readings, ...observations, ...notAssessed])) {
    out[id] = { hasReadings: readings.has(id), hasRecords: true };
  }
  return out;
}

/** Scoped update — any field of the definition, retire/restore. team_id guards cross-team edits
 *  even if RLS is bypassed. A unit edit reaches here only on a test WITHOUT results (the route
 *  refuses it otherwise — once a result exists the unit is fixed, and a new unit is a new test). */
export async function updateRepTeamMeasurableType(
  id: string, teamId: string,
  fields: Partial<MeasurableTypeCreateFields> & { isActive?: boolean },
): Promise<RepTeamMeasurableType | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString(), ...measurableDefinitionColumns(fields) };
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;
  const { data, error } = await supabaseAdmin
    .from('rep_team_measurable_types')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamMeasurableType(data) : null;
}

/**
 * Delete a definition nothing points at (owner, 2026-09-15: a test defined by mistake, with no
 * results, is simply gone — one that HAS records is retired, never deleted). The three RESTRICT
 * FKs (results, observations, not-assessed marks) refuse a delete of one with records: that
 * surfaces as 23503 for the route to map, so a record landing between the route's check and this
 * delete is never lost. Returns false when no row matched on this team.
 *
 * A session that PLANNED the test (`scope_metric_ids` / `scope_attempts` — a snapshot of intent,
 * not a FK) drops it from its plan: nothing was recorded against it, and a plan that kept naming
 * a test that no longer exists would count it "unrecorded" for ever.
 *
 * ⚠ THE PLANS GO FIRST, AND EACH WRITE IS A COMPARE-AND-SWAP (/review 2026-09-15). Two deletes
 * touching the same plan in the same instant would otherwise read the same list and the second
 * write would put the first's test back — a dangling id nothing could ever remove. The update is
 * predicated on the list as it was read; a miss re-reads and tries again. And the plans are
 * stripped BEFORE the row goes: a strip that fails leaves the definition standing and the request
 * failing loudly, where a delete that succeeded and a strip that failed would leave the phantom
 * behind a 500 nobody can retry (the next attempt reads "not found").
 *
 * A goal that is shown by this definition is not a record against it: the foreign key unlinks it
 * (mig 610, SET NULL), and the confirm says so.
 */
export const PLAN_CHANGED_WHILE_DELETING = 'plan_changed_while_deleting';

export async function deleteRepTeamMeasurableType(id: string, teamId: string): Promise<boolean> {
  let settled = false;
  for (let round = 0; round < 5 && !settled; round += 1) {
    const { data: sessions, error } = await supabaseAdmin
      .from('rep_team_evaluation_sessions').select('id, scope_metric_ids, scope_attempts')
      .eq('team_id', teamId).contains('scope_metric_ids', [id]);
    if (error) throw error;
    settled = true;
    for (const s of sessions ?? []) {
      const before = s.scope_metric_ids as string[];
      const attempts = s.scope_attempts && typeof s.scope_attempts === 'object' ? { ...(s.scope_attempts as Record<string, unknown>) } : null;
      if (attempts) delete attempts[id];
      const { data: hit, error: writeError } = await supabaseAdmin
        .from('rep_team_evaluation_sessions')
        .update({ scope_metric_ids: before.filter(m => m !== id), scope_attempts: attempts, updated_at: new Date().toISOString() })
        .eq('id', s.id).eq('team_id', teamId)
        .filter('scope_metric_ids', 'eq', `{${before.join(',')}}`)
        .select('id');
      if (writeError) throw writeError;
      if (!hit || hit.length === 0) settled = false;
    }
  }
  if (!settled) throw new Error(PLAN_CHANGED_WHILE_DELETING);

  const { data, error } = await supabaseAdmin
    .from('rep_team_measurable_types').delete().eq('id', id).eq('team_id', teamId).select('id');
  if (error) throw error;
  return !!data && data.length > 0;
}

function mapRepPlayerMeasurable(r: any): RepPlayerMeasurable {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    playerId: r.player_id,
    measurableTypeId: r.measurable_type_id,
    value: Number(r.value),
    unit: r.unit,
    recordedOn: r.recorded_on,
    note: r.note ?? null,
    sessionId: r.session_id ?? null,
    // Every attempt is recorded (mig 295); a row from before then reads attempt 1 — the truth.
    attemptNo: r.attempt_no ?? 1,
    correctedFrom: r.corrected_from == null ? null : Number(r.corrected_from),
    correctedAt: r.corrected_at ?? null,
    correctedBy: r.corrected_by ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** No program-year filter needed — playerId itself is season-scoped (rollover mints a new
 *  player_id each season; same reasoning as awards). Newest-first for the entry log. */
export async function getRepPlayerMeasurablesForPlayer(playerId: string): Promise<RepPlayerMeasurable[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .select('*')
    .eq('player_id', playerId)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerMeasurable);
}

export async function createRepPlayerMeasurable(fields: {
  orgId: string; teamId: string; playerId: string; measurableTypeId: string;
  value: number; unit: string; recordedOn: string; note?: string | null;
  sessionId?: string | null; attemptNo?: number; createdBy?: string | null;
}): Promise<RepPlayerMeasurable> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      player_id: fields.playerId,
      measurable_type_id: fields.measurableTypeId,
      value: fields.value,
      unit: fields.unit.trim(),
      recorded_on: fields.recordedOn,
      note: fields.note?.trim() || null,
      session_id: fields.sessionId ?? null,
      // The attempt within its result — a session's, or the day's outside one (re-evaluation stage 3
      // E7, 2026-09-15: the bench-side sheet writes attempts 1..N on one date; until then a
      // session-less row was forced to 1 here, which is why "the route accepts it" was not enough).
      attempt_no: fields.attemptNo ?? 1,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerMeasurable(data);
}

/**
 * Correct a saved reading's value (plan §9, mig 295): the ORIGINAL value is kept on the row
 * (`corrected_from`, set only the first time) and the last corrector / time are stamped. ONE
 * statement, so the original can never be lost between a read and a write: the coalesce runs in
 * the database against the row's current value.
 *
 * Scoped by team + player like the delete (awards precedent). Returns null when no row matched.
 * ⚠ Only the VALUE is correctable — the attempt, the test, the session and the date belong to the
 * record's identity; a wrong one is removed and re-entered, never rewritten in place.
 */
export async function correctRepPlayerMeasurable(
  id: string, teamId: string, playerId: string, fields: { value: number; note?: string | null; correctedBy: string | null },
): Promise<RepPlayerMeasurable | null> {
  // Supabase's update API cannot express `corrected_from = coalesce(corrected_from, value)` in one
  // statement, so the original is read and the write is guarded on the value it read: a
  // concurrent correction that changed the value in between makes this one match zero rows, and
  // the caller reloads rather than overwriting the other coach's original.
  const { data: current, error: readError } = await supabaseAdmin
    .from('rep_player_measurables')
    .select('*')
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .maybeSingle();
  if (readError) throw readError;
  if (!current) return null;
  // "Corrected" means the VALUE changed after saving. The same value again (a note-only edit, a
  // retry) is not a correction and must not stamp one — the original would then read as itself.
  const valueChanged = fields.value !== current.value;
  const note = fields.note === undefined ? undefined : (fields.note?.trim() || null);
  const noteChanged = note !== undefined && note !== (current.note ?? null);
  if (!valueChanged && !noteChanged) return mapRepPlayerMeasurable(current);
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (valueChanged) {
    patch.value = fields.value;
    patch.corrected_from = current.corrected_from ?? current.value;
    patch.corrected_at = new Date().toISOString();
    patch.corrected_by = fields.correctedBy;
  }
  if (noteChanged) patch.note = note;
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .update(patch)
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .eq('value', current.value)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerMeasurable(data) : null;
}

/** Scoped delete — undoes a mis-entry. team_id + player_id guard directly in the query
 *  (awards-route precedent) so callers never need an ownership pre-fetch. */
export async function deleteRepPlayerMeasurable(id: string, teamId: string, playerId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('player_id', playerId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

function mapRepPlayerDevelopmentGoal(r: any): RepPlayerDevelopmentGoal {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    playerId: r.player_id,
    focusArea: r.focus_area,
    note: r.note ?? null,
    status: r.status as RepDevelopmentGoalStatus,
    // ⚠ ONE optional grouping tag (mig 221). The focus area itself stays FREE TEXT in `focusArea`
    // above — the tag never replaces the coach's specific words. NULL renders at FULL strength in
    // the focus rail: absence of data must not read as absence of need.
    tagId: r.tag_id ?? null,
    tagName: r.rep_team_tags?.name ?? null,
    success: r.success ?? null,
    reviewOn: r.review_on ?? null,
    // Null on every goal written before mig 295 — not recorded, so not claimed.
    origin: r.origin ?? null,
    // The test or skill the goal is shown by (mig 610) — or null. Never read as a grade.
    shownByTypeId: r.shown_by_type_id ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** ONE goal, proved to be this team's and this player's by the query — the ownership check the
 *  review, observation-evidence and status routes share (never "fetch every goal to find one"). */
export async function getRepPlayerDevelopmentGoal(id: string, teamId: string, playerId: string): Promise<RepPlayerDevelopmentGoal | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    .select('*, rep_team_tags(name)')
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerDevelopmentGoal(data) : null;
}

/** Oldest-first so the card reads as a stable list (new goals append at the bottom). */
export async function getRepPlayerDevelopmentGoalsForPlayer(playerId: string): Promise<RepPlayerDevelopmentGoal[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    // The tag name rides along on every read — the focus rail renders it, and fetching it per goal
    // is how a roster-sized list turns into N+1 queries.
    .select('*, rep_team_tags(name)')
    .eq('player_id', playerId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDevelopmentGoal);
}

export async function createRepPlayerDevelopmentGoal(fields: {
  orgId: string; teamId: string; playerId: string; focusArea: string;
  note?: string | null; status?: RepDevelopmentGoalStatus; tagId?: string | null;
  success?: string | null; reviewOn?: string | null; origin?: RepDevelopmentGoalOrigin | null;
  shownByTypeId?: string | null;
  createdBy?: string | null;
}): Promise<RepPlayerDevelopmentGoal> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      player_id: fields.playerId,
      focus_area: fields.focusArea.trim(),
      note: fields.note?.trim() || null,
      status: fields.status ?? 'working',
      tag_id: fields.tagId ?? null,
      success: fields.success?.trim() || null,
      review_on: fields.reviewOn ?? null,
      // Every writer says where the goal came from (mig 295); a caller that does not is a bug the
      // screen shows as "no origin", never as a guess.
      origin: fields.origin ?? null,
      // The route proved it is this team's own definition, active (mig 610's composite FK holds it too).
      shown_by_type_id: fields.shownByTypeId ?? null,
      created_by: fields.createdBy ?? null,
    })
    .select('*, rep_team_tags(name)')
    .single();
  if (error) throw error;
  return mapRepPlayerDevelopmentGoal(data);
}

/** Scoped update — edit text/note or move the status pill. team_id + player_id guard
 *  cross-team AND cross-player edits directly in the query (awards-route precedent), so
 *  callers never need a separate ownership pre-fetch. */
export async function updateRepPlayerDevelopmentGoal(
  id: string, teamId: string, playerId: string,
  fields: {
    focusArea?: string; note?: string | null; status?: RepDevelopmentGoalStatus;
    tagId?: string | null; success?: string | null; reviewOn?: string | null;
    shownByTypeId?: string | null;
  },
): Promise<RepPlayerDevelopmentGoal | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  // Explicit null = "No test or skill" (mig 610).
  if (fields.shownByTypeId !== undefined) patch.shown_by_type_id = fields.shownByTypeId;
  if (fields.focusArea !== undefined) patch.focus_area = fields.focusArea.trim();
  if (fields.note !== undefined) patch.note = fields.note?.trim() || null;
  if (fields.status !== undefined) patch.status = fields.status;
  if (fields.success !== undefined) patch.success = fields.success?.trim() || null;
  if (fields.reviewOn !== undefined) patch.review_on = fields.reviewOn;
  // Explicit null clears it back to "the coach hasn't said" — which the rail shows at full strength.
  if (fields.tagId !== undefined) patch.tag_id = fields.tagId ?? null;
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('player_id', playerId)
    .select('*, rep_team_tags(name)')
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerDevelopmentGoal(data) : null;
}

// ── Tryout development baselines (Tryout Insights Phase 2 — migration 223) ──
//
// ONE frozen tryout snapshot per rostered player per season, written once by an explicit coach
// act in the seeding walkthrough. There is deliberately NO update and NO delete helper: a
// baseline is a record of what the tryout said, not a working document (R4), and the unique
// index refuses a second one. Removing the roster row removes it by cascade.

function mapRepPlayerTryoutBaseline(r: any): RepPlayerTryoutBaseline {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    programYearId: r.program_year_id,
    rosterPlayerId: r.roster_player_id,
    tryoutRegistrationId: r.tryout_registration_id ?? null,
    snapshot: r.snapshot as RepTryoutBaselineSnapshot,
    seededBy: r.seeded_by ?? null,
    seededAt: r.seeded_at,
  };
}

/** Every baseline already set for one season — the walkthrough's "✓ baseline set" state. */
export async function getRepPlayerTryoutBaselines(programYearId: string): Promise<RepPlayerTryoutBaseline[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_tryout_baselines')
    .select('*')
    .eq('program_year_id', programYearId);
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerTryoutBaseline);
}

/** ONE player's baseline, for the context card on their development page. */
export async function getRepPlayerTryoutBaseline(rosterPlayerId: string): Promise<RepPlayerTryoutBaseline | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_tryout_baselines')
    .select('*')
    .eq('roster_player_id', rosterPlayerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerTryoutBaseline(data) : null;
}

/**
 * Seed one. Returns null when a baseline already exists for this player+season — the unique
 * index is the guard, and `ignoreDuplicates` turns a race between two open walkthroughs into a
 * quiet "already set" instead of a 500. ⚠ It must stay an INSERT: an upsert that overwrote would
 * silently rewrite a snapshot the coach already chose focus areas from (R4).
 */
export async function createRepPlayerTryoutBaseline(fields: {
  orgId: string; teamId: string; programYearId: string; rosterPlayerId: string;
  tryoutRegistrationId?: string | null;
  snapshot: RepTryoutBaselineSnapshot;
  seededBy?: string | null;
}): Promise<RepPlayerTryoutBaseline | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_tryout_baselines')
    .upsert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      program_year_id: fields.programYearId,
      roster_player_id: fields.rosterPlayerId,
      tryout_registration_id: fields.tryoutRegistrationId ?? null,
      snapshot: fields.snapshot,
      seeded_by: fields.seededBy ?? null,
    }, { onConflict: 'roster_player_id,program_year_id', ignoreDuplicates: true })
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerTryoutBaseline(data) : null;
}

// ── The drill library (Practice Plans Phase 2 — migration 218) ──
//
// ONE table holds two things (owner ruling 2026-08-01, "both now"):
//   · team_id SET  → a team's own private drill.
//   · team_id NULL → an ORG-AUTHORED shared drill, offered to every team in the club.
// The mig-184 shape (shared tags / shared award types), adopted up front rather than retro-fitted.
//
// ⚠ Never hard-deleted anywhere below — "retire" is `is_active = false`, which is what keeps every
// practice plan the drill already sits in working untouched.

/**
 * ONE select string for every drill read, so a surface can never quietly fetch a drill without its
 * tags and then render an empty chip row that looks like "this drill has no tags".
 */
const DRILL_SELECT = '*, rep_team_drill_tags(rep_team_tags(id, name))';

function mapRepTeamDrill(r: any): RepTeamDrill {
  return {
    id: r.id,
    orgId: r.org_id,
    // NULL is meaningful here, not missing: it IS the org-shared marker.
    teamId: r.team_id ?? null,
    name: r.name,
    // Tags arrive through the join table (mig 221). Coerced rather than trusted: a link row whose
    // tag was deleted mid-flight would otherwise render as `undefined` in a chip list.
    tags: Array.isArray(r.rep_team_drill_tags)
      ? r.rep_team_drill_tags.map((l: any) => l?.rep_team_tags).filter((t: any) => t && t.id && t.name)
      : [],
    usualMinutes: r.usual_minutes ?? null,
    description: r.description ?? null,
    goal: r.goal ?? null,
    // Stored as jsonb arrays; a hand-rolled row could hold something else, so both are coerced
    // rather than trusted — every reader treats these as plain string lists.
    coachingPoints: Array.isArray(r.coaching_points) ? r.coaching_points.filter((p: unknown) => typeof p === 'string') : [],
    setup: r.setup ?? null,
    equipment: Array.isArray(r.equipment) ? r.equipment.filter((e: unknown) => typeof e === 'string') : [],
    equipmentTagIds: Array.isArray(r.equipment_tag_ids) ? r.equipment_tag_ids.filter((e: unknown) => typeof e === 'string') : [],
    isActive: r.is_active,
    sortOrder: r.sort_order,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * Every drill a team's coach may pick from: the team's own PLUS the org's shared set, in one read.
 *
 * ⚠ Deliberately one query rather than two — the picker shows a single list, and fetching the two
 * halves separately invited them to disagree about `includeRetired` (the club's retired drills
 * quietly leaking into a coach's picker is exactly the bug that shape produces).
 */
export async function getDrillsForTeam(
  orgId: string, teamId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamDrill[]> {
  /**
   * ⚠ `.or()` takes a STRING that PostgREST parses as filter syntax, so an id containing a comma
   * or a dot would not be escaped — it would be read as more filter. Every caller today proves the
   * team id against the viewer's coaching assignments first, so nothing hostile can reach here;
   * this guard is so that stays true even if a future caller forgets. Refused at the source rather
   * than trusted from outside, because the failure mode (reading another team's drills inside the
   * same org) is silent.
   */
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(teamId)) {
    throw new Error('getDrillsForTeam: teamId must be a uuid');
  }
  let q = supabaseAdmin
    .from('rep_team_drills')
    .select(DRILL_SELECT)
    .eq('org_id', orgId)
    .or(`team_id.eq.${teamId},team_id.is.null`);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  const { data, error } = await q.order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamDrill);
}

/** The org's shared set alone — what the admin shared-library screen manages. */
export async function getOrgSharedDrills(
  orgId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamDrill[]> {
  let q = supabaseAdmin.from('rep_team_drills').select(DRILL_SELECT).eq('org_id', orgId).is('team_id', null);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  const { data, error } = await q.order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamDrill);
}

type DrillWriteFields = {
  name: string;
  /** Tag ids. `undefined` leaves the links alone; `[]` clears them. Written after the row lands. */
  tagIds?: string[] | null;
  usualMinutes?: number | null;
  description?: string | null;
  goal?: string | null;
  coachingPoints?: string[] | null;
  setup?: string | null;
  equipment?: string[] | null;
  equipmentTagIds?: string[] | null;
};

function drillWritePatch(fields: Partial<DrillWriteFields>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.usualMinutes !== undefined) patch.usual_minutes = fields.usualMinutes ?? null;
  if (fields.description !== undefined) patch.description = fields.description?.trim() || null;
  if (fields.goal !== undefined) patch.goal = fields.goal?.trim() || null;
  if (fields.coachingPoints !== undefined) patch.coaching_points = fields.coachingPoints ?? [];
  if (fields.setup !== undefined) patch.setup = fields.setup?.trim() || null;
  if (fields.equipment !== undefined) patch.equipment = fields.equipment ?? [];
  if (fields.equipmentTagIds !== undefined) patch.equipment_tag_ids = fields.equipmentTagIds ?? [];
  return patch;
}


/**
 * Kit ids proved against the team's 'equipment' library — own AND org-shared rows — before a
 * drill write trusts them (mig 272; the same reason `syncDrillTags` proves focus ids: RLS polices
 * the DRILL, so an arbitrary uuid would link across clubs unseen). ⚠ Team-scoped, deliberately
 * TIGHTER than `syncDrillTags`' org-wide check: another team's private equipment tag is not this
 * team's to reference. A SHARED drill (teamId null) carries no team kit ids at all — forced empty.
 * Invalid ids are dropped, never written.
 */
async function proveDrillEquipmentTagIds(
  orgId: string,
  teamId: string | null,
  ids: string[],
): Promise<string[]> {
  if (teamId === null || ids.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_tags')
    .select('id')
    .eq('org_id', orgId)
    .eq('kind', 'equipment')
    .or(`team_id.eq.${teamId},team_id.is.null`)
    .in('id', ids);
  if (error) throw error;
  const valid = new Set((data ?? []).map(t => t.id));
  return ids.filter(id => valid.has(id));
}

/**
 * Replace a drill's tag links.
 *
 * ⚠ Delete-then-insert rather than a diff: the set is at most `MAX_TAGS_PER_ITEM`, so a diff buys
 * nothing and is one more place for the "removed tag stayed linked" bug to live.
 *
 * ⚠ The tag ids are NOT trusted from the caller's word alone — they are proved to belong to this
 * drill's org (and to the 'focus' vocabulary) first. A drill route that accepted an arbitrary uuid
 * would let one club link its drills to another's tags, which RLS on the join table cannot catch
 * because the join is policed through the DRILL, not the tag.
 */
async function syncDrillTags(drillId: string, orgId: string, tagIds: string[]): Promise<void> {
  await supabaseAdmin.from('rep_team_drill_tags').delete().eq('drill_id', drillId);
  if (!tagIds.length) return;
  const { data: valid, error: tagErr } = await supabaseAdmin
    .from('rep_team_tags')
    .select('id')
    .eq('org_id', orgId)
    .eq('kind', 'focus')
    .in('id', tagIds);
  if (tagErr) throw tagErr;
  const rows = (valid ?? []).map(t => ({ drill_id: drillId, tag_id: t.id }));
  if (!rows.length) return;
  const { error } = await supabaseAdmin.from('rep_team_drill_tags').insert(rows);
  if (error) throw error;
}

/** Create a drill. `teamId: null` mints an ORG-SHARED one — only the admin route ever passes that. */
export async function createRepTeamDrill(fields: DrillWriteFields & {
  orgId: string; teamId: string | null; createdBy?: string | null;
}): Promise<RepTeamDrill> {
  const provenKit = fields.equipmentTagIds !== undefined
    ? await proveDrillEquipmentTagIds(fields.orgId, fields.teamId, fields.equipmentTagIds ?? [])
    : undefined;
  const { data, error } = await supabaseAdmin
    .from('rep_team_drills')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      ...drillWritePatch({ ...fields, equipmentTagIds: provenKit }),
      created_by: fields.createdBy ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  await syncDrillTags(data.id, fields.orgId, fields.tagIds ?? []);
  // Re-read so the caller gets the tags it just wrote, rather than a row that claims none.
  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_drills').select(DRILL_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamDrill(full);
}

/**
 * Scoped update — rename, re-categorise, retire or restore.
 *
 * ⚠ `teamId` scopes the write IN THE QUERY. Passing `null` targets the org's shared set and
 * therefore requires `orgId` too, so an admin of one org can never reach another's shared drill,
 * and a coach's route (which always passes a real team id) can never touch a shared row at all.
 */
export async function updateRepTeamDrill(
  id: string,
  scope: { orgId: string; teamId: string | null },
  fields: Partial<DrillWriteFields> & { isActive?: boolean },
): Promise<RepTeamDrill | null> {
  const provenKit = fields.equipmentTagIds !== undefined
    ? await proveDrillEquipmentTagIds(scope.orgId, scope.teamId, fields.equipmentTagIds ?? [])
    : undefined;
  const patch: Record<string, unknown> = {
    ...drillWritePatch({ ...fields, equipmentTagIds: provenKit }),
    updated_at: new Date().toISOString(),
  };
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;

  let q = supabaseAdmin.from('rep_team_drills').update(patch).eq('id', id).eq('org_id', scope.orgId);
  q = scope.teamId === null ? q.is('team_id', null) : q.eq('team_id', scope.teamId);
  const { data, error } = await q.select('id').maybeSingle();
  if (error) throw error;
  if (!data) return null;

  // ⚠ Only when the caller actually said so. `undefined` means "not editing tags" — a retire/restore
  // must not silently strip a drill's vocabulary.
  if (fields.tagIds !== undefined) await syncDrillTags(data.id, scope.orgId, fields.tagIds ?? []);

  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_drills').select(DRILL_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamDrill(full);
}

/**
 * Every practice plan this team has ever written, ACROSS SEASONS, newest first.
 *
 * ⚠ **This is the one deliberate cross-season read in the whole feature** (owner ruling
 * 2026-08-01). It exists for two jobs, both of which are reads of the team's own records feeding a
 * live-season instrument, and neither of which writes anything into a finished season:
 *   1. **"used 8x"** — counting how often a drill has actually been picked.
 *   2. **"Add drills from a past season"** — the import that turns a coach's own history into
 *      their starting library instead of a blank screen.
 *
 * Team-scoped rather than season-scoped precisely because a team is PERMANENT and only its program
 * year turns over — which is also why a team's drill library needs no import to survive a season
 * rollover, and why what actually needed rescuing was the plans.
 *
 * Capped, like `getRepTeamEventsWithPracticePlans`: an unbounded read grows with every practice a
 * team has ever run.
 */
export async function getRepTeamPracticePlansAcrossSeasons(
  teamId: string, opts?: { limit?: number },
): Promise<{ eventId: string; name: string; startsAt: string | null; programYearId: string | null; plan: PracticePlan | null }[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .select('id, name, starts_at, program_year_id, practice_plan')
    .eq('team_id', teamId)
    .not('practice_plan', 'is', null)
    .order('starts_at', { ascending: false })
    .limit(opts?.limit ?? 400);
  if (error) throw error;
  return (data ?? []).map(r => ({
    eventId: r.id,
    name: r.name,
    startsAt: r.starts_at ?? null,
    programYearId: r.program_year_id ?? null,
    plan: parsePracticePlan(r.practice_plan),
  }));
}

/**
 * ⚠ **`rep_team_events.program_year_id` is NOT NULL** — verified against the dev AND prod column
 * snapshots on 2026-08-16, not inferred from a migration (the dictionary rule). Both helpers below
 * therefore exclude a season with a plain `.neq`, which is the shape a first draft avoided out of
 * a NULL-safety worry the schema does not permit. Anything that made the column nullable would
 * have to revisit both.
 */

/** How many past plans the check below looks at before it answers yes without knowing. */
const PAST_PLAN_PROBE = 10;

/**
 * Does this team have a practice plan from any season OTHER than the one given? (P3 C2.)
 *
 * ⚠ **Exists so a door appears exactly when it can deliver.** "Start this plan from…" is offered
 * only when there is something to start from, and until C2 that meant a template or another
 * practice THIS season — so the coach the third source exists for (first practice of a brand-new
 * season, no templates yet) would never have seen the button at all.
 *
 * ⚠ **It runs on the everyday plan screen, so it must cost almost nothing** — the first draft selected
 * up to 400 rows and reduced them in JS, which is a great deal of wire and parse for a true/false on
 * the screen a head coach opens most (`/simplify` 2026-08-16). It reads the blocks of a handful of
 * rows, never the whole plans `getPastSeasonPracticePlans` below hands its pickers.
 *
 * ⚠ A plan with nothing in its blocks does not count (Practice plans Stage 1, Session 1B, 2026-12-30): this answer also
 * decides who sees the example outline, and a goal typed and abandoned last year is not something to start from. If every
 * row read were an empty plan and there are more, it says yes: a door over a short list is a smaller fault than a hidden
 * one over plans that exist.
 */
export async function hasRepTeamPastSeasonPracticePlans(
  teamId: string, excludeProgramYearId: string,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .select('blocks:practice_plan->blocks')
    .eq('team_id', teamId)
    .not('practice_plan->blocks->0', 'is', null)
    .neq('program_year_id', excludeProgramYearId)
    .limit(PAST_PLAN_PROBE);
  if (error) throw error;
  const rows = (data ?? []) as { blocks: unknown }[];
  return rows.length === PAST_PLAN_PROBE || rows.some(r => planHasContent(parsePracticePlan({ blocks: r.blocks })));
}

/**
 * Every practice plan this team wrote in a season OTHER than its live one, newest first — the one
 * read behind all three "start from what you already did" surfaces.
 *
 * ⚠ **Extracted on 2026-08-16 (`/simplify`) because the identical fetch-then-filter had been
 * written THREE times**: the drill import, the plan-template import, and P3 C2's practice picker.
 * Each did `Promise.all([getActiveRepProgramYear, getRepTeamPracticePlansAcrossSeasons])` and then
 * dropped the live year in JS, each carrying its own copy of the reasoning for doing so. Three
 * copies of a rule is three places for it to drift; the fourth caller (P4's money book is the next
 * candidate) now inherits it instead of copying it.
 *
 * ⚠ **The exclusion moved INTO the query, and that is a fix, not a tidy-up.** The shared read is
 * `ORDER BY starts_at DESC` under a row cap, and a live season's practices are by definition the
 * newest — so filtering afterwards let this year's plans consume the cap and silently push genuinely
 * old seasons out of the answer. A team deep into a busy season could therefore lose the oldest
 * practices from an import list that claims to hold everything. Excluding first spends the whole
 * cap on rows the caller will actually see.
 *
 * ⚠ **The LIVE season is excluded for a product reason, not a technical one**, and every caller
 * shares it: this season's practice is already offered by its own surface ("Save as template…",
 * "Save to my drills…", the picker's *Another practice* tab), and offering the same night twice
 * lets a coach copy it twice under slightly different words. A team with NO active year sees
 * everything it has ever run — the right answer for exactly the coach most likely to be looking
 * back, which is why a missing active year means "no exclusion" rather than "no rows".
 *
 * ⚠ **It resolves the active year ITSELF, and that costs a round trip the callers used to overlap.**
 * Deliberate: the exclusion can only move into the query if the query knows what to exclude, and
 * the alternative — every caller resolving the year and passing it — is the same three-way
 * duplication in a new coat. All three callers are user-initiated PICKERS ("Add from a past
 * season", the copy dialog's third tab), not page loads, so one extra ~30ms hop buys a rule with
 * one home and a cap that is no longer spent on rows nobody sees.
 */
export async function getPastSeasonPracticePlans(
  teamId: string, opts?: { limit?: number },
): Promise<{ eventId: string; name: string; startsAt: string | null; programYearId: string | null; plan: PracticePlan | null }[]> {
  const activeYear = await getActiveRepProgramYear(teamId);
  let q = supabaseAdmin
    .from('rep_team_events')
    .select('id, name, starts_at, program_year_id, practice_plan')
    .eq('team_id', teamId)
    .not('practice_plan', 'is', null);
  if (activeYear) q = q.neq('program_year_id', activeYear.id);
  const { data, error } = await q
    .order('starts_at', { ascending: false })
    .limit(opts?.limit ?? 400);
  if (error) throw error;
  return (data ?? []).map(r => ({
    eventId: r.id,
    name: r.name,
    startsAt: r.starts_at ?? null,
    programYearId: r.program_year_id ?? null,
    plan: parsePracticePlan(r.practice_plan),
  }));
}

/**
 * "Practices you've run" — one season's practices that carry a plan OR a recap, newest first
 * (Practice Plans Phase 3, the Development report's third section).
 *
 * ⚠ **Either, not both.** A coach who wrote no plan but sat down afterwards and said how it went
 * has produced exactly the record this section exists to show, and a plan-only filter would drop
 * it. The reverse is the everyday case: a plan with no recap, which the list states honestly as
 * "Nothing written down for this one" rather than hiding.
 *
 * ⚠ Practices only. The recap is written from the practice screen, but the filter is stated here
 * so a later writer on another event type can never leak into a page headed "Practices you've run".
 *
 * Season-scoped, and capped like its siblings: an unbounded read grows with every practice a team
 * has ever held. ⚠ **The cap is never silent** — the read asks for one row more than it returns and
 * says whether the season held more (`truncated`), so no caller can print a list headed "the
 * practices you ran" that quietly stops short (/simplify 2026-09-12: two callers had each grown
 * their own copy of the "+1 → slice → compare" dance).
 */
export async function getRepTeamPracticesWithPlanOrRecap(
  programYearId: string, opts?: { limit?: number },
): Promise<{ rows: RepTeamEvent[]; truncated: boolean }> {
  const limit = opts?.limit ?? 200;
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .select(REP_EVENT_SELECT)
    .eq('program_year_id', programYearId)
    .eq('event_type', 'practice')
    /**
     * ⚠ **A CANCELLED PRACTICE DID NOT HAPPEN.** This feeds a section headed "Practices you've
     * run" — the ONE surface in this feature licensed to describe reality — so a practice the
     * coach planned and then called off (rained out, rink closed) must not appear under it.
     * Cancelling only flips `status`; it never clears the plan or the recap, so without this the
     * record would assert a night that never took place. That is the "planned quietly becomes
     * done" trap §4 exists to prevent, and it is the SAME shape a /review pass already fixed for
     * cancelled games elsewhere in this file.
     */
    .neq('status', 'cancelled')
    // No caller input reaches this filter string — see getDrillsForTeam for why that matters.
    .or('practice_plan.not.is.null,practice_recap.not.is.null')
    .order('starts_at', { ascending: false })
    .limit(limit + 1);
  if (error) throw error;
  const all = (data ?? []).map(mapRepTeamEvent);
  return { rows: all.slice(0, limit), truncated: all.length > limit };
}

// ── Plan templates (Practice Plans Phase 3 — migration 221) ──────────────────
//
// ⚠ TEAM-scoped and deliberately NOT year-scoped. `rep_team_lineup_templates` (mig 159) is keyed
// (team_id, program_year_id) and copying that shape would strand every coach's templates each
// autumn; a team is PERMANENT and only its program year turns over, so these cross a rollover with
// nothing to import. That difference IS the archive ruling.
//
// ⚠ `team_id` is NOT NULL here, unlike a drill's — club-wide templates were never asked for and are
// not built. If that is ever ruled in, mig 184's nullable-team_id widening is the precedented path,
// but it is an owner decision, not a build-time one.
//
// ⚠ Never hard-deleted — "retire" is `is_active = false`, which keeps the usage history readable.

/** ONE select for every template read, so no surface can fetch a template without its tags. */
const PLAN_TEMPLATE_SELECT = '*, rep_team_plan_template_tags(rep_team_tags(id, name))';

function mapRepTeamPlanTemplate(r: any): RepTeamPlanTemplate {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    /**
     * ⚠ `planToTemplateShape` on READ as well as on write — TWO layers, not one.
     *
     * Sanitising alone (what an event's plan does) only guarantees the shape is well-formed. A
     * template carries the stricter invariant that it holds NO PEOPLE, and enforcing that at the
     * write boundary alone trusts that every row was written by this app: a row that acquired
     * players by any other route — a direct session, a hand-rolled insert, a policy that turns out
     * to be looser than the code assumed — would be read straight back out and rendered.
     *
     * This is idempotent and already calls the sanitiser first, so it is strictly stronger than
     * what it replaced and costs nothing on a row that was written correctly.
     */
    plan: planToTemplateShape(r.plan),
    tags: Array.isArray(r.rep_team_plan_template_tags)
      ? r.rep_team_plan_template_tags.map((l: any) => l?.rep_team_tags).filter((t: any) => t && t.id && t.name)
      : [],
    isActive: r.is_active,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTeamPlanTemplates(
  teamId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamPlanTemplate[]> {
  let q = supabaseAdmin.from('rep_team_plan_templates').select(PLAN_TEMPLATE_SELECT).eq('team_id', teamId);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  // ⚠ By NAME, never by use. A "most used first" library quietly tells a coach which of their own
  // ideas is best — the instinct §4 applies to children, applied one level out.
  const { data, error } = await q.order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamPlanTemplate);
}

/**
 * How many plans ONE template has started, and when the most recent was.
 *
 * ⚠ A targeted read, deliberately NOT `getRepTeamPracticePlansAcrossSeasons` + `countTemplateUses`.
 * That pair is right for the LIST route, which answers the question for every template in one walk;
 * reusing it to answer it for ONE template makes the server pull up to 400 events with their full
 * plan jsonb and parse every one to produce a single integer and a date. The filter belongs in the
 * database, where the id already is.
 *
 * ⚠ `starts_at` descending with `limit(1)` gives "last planned" without reading the rest — and the
 * count comes from `head: true`, which fetches no rows at all.
 */
export async function getRepTeamPlanTemplateUsage(
  templateId: string, teamId: string,
): Promise<{ planCount: number; lastPlannedAt: string | null }> {
  const scoped = () => supabaseAdmin
    .from('rep_team_events')
    .select('starts_at', { count: 'exact', head: false })
    .eq('team_id', teamId)
    // The plan's provenance lives in its jsonb; `->>` compares it as text, and the id is a uuid
    // this caller already resolved, never raw client input.
    .eq('practice_plan->>templateId', templateId);

  const { data, error, count } = await scoped().order('starts_at', { ascending: false }).limit(1);
  if (error) throw error;
  return { planCount: count ?? 0, lastPlannedAt: data?.[0]?.starts_at ?? null };
}

export async function getRepTeamPlanTemplateById(
  id: string, teamId: string,
): Promise<RepTeamPlanTemplate | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_plan_templates')
    .select(PLAN_TEMPLATE_SELECT)
    .eq('id', id)
    .eq('team_id', teamId)
    .maybeSingle();
  // ⚠ Check `error` before believing an empty result — a select naming a column that does not
  // exist returns {data: null}, which reads exactly like "no such template".
  if (error) throw error;
  return data ? mapRepTeamPlanTemplate(data) : null;
}

/**
 * Replace a template's tag links.
 *
 * ⚠ The tag ids are PROVED to belong to this org's 'focus' vocabulary rather than trusted. RLS on
 * the join table is reached through the TEMPLATE, not the tag, so nothing at the database layer
 * stops a route from linking one club's template to another club's tag — the same hole
 * `syncDrillTags` closes for drills.
 */
async function syncPlanTemplateTags(
  templateId: string, orgId: string, teamId: string, tagIds: string[],
): Promise<void> {
  await supabaseAdmin.from('rep_team_plan_template_tags').delete().eq('template_id', templateId);
  if (!tagIds.length) return;
  const { data: valid, error: tagErr } = await supabaseAdmin
    .from('rep_team_tags')
    .select('id, team_id')
    .eq('org_id', orgId)
    .eq('kind', 'focus')
    .in('id', tagIds);
  if (tagErr) throw tagErr;
  /**
   * ⚠ **THIS TEAM'S OWN TAGS, or the club's SHARED ones — the same rule `isTeamFocusTag` applies.**
   *
   * Proving only org + kind is not enough: a coach who once held another team in this org has seen
   * that team's tag ids, and could submit one here. Nothing at the database layer stops it, because
   * this join table is policed through the TEMPLATE, not the tag — so the other team's word would
   * appear inside this team's library with no error anywhere.
   *
   * `team_id === null` is the club's shared vocabulary, which every team may legitimately use.
   */
  const rows = (valid ?? [])
    .filter(t => t.team_id === null || t.team_id === teamId)
    .map(t => ({ template_id: templateId, tag_id: t.id }));
  if (!rows.length) return;
  const { error } = await supabaseAdmin.from('rep_team_plan_template_tags').insert(rows);
  if (error) throw error;
}

export async function createRepTeamPlanTemplate(fields: {
  orgId: string;
  teamId: string;
  name: string;
  plan: PracticePlan;
  tagIds?: string[] | null;
  createdBy?: string | null;
}): Promise<RepTeamPlanTemplate> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_plan_templates')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      name: fields.name.trim(),
      plan: fields.plan,
      created_by: fields.createdBy ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  await syncPlanTemplateTags(data.id, fields.orgId, fields.teamId, fields.tagIds ?? []);
  // Re-read so the caller gets the tags it just wrote, rather than a row that claims none.
  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_plan_templates').select(PLAN_TEMPLATE_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamPlanTemplate(full);
}

/** Scoped update — rename, re-tag, rewrite the shape, retire or restore. */
export async function updateRepTeamPlanTemplate(
  id: string,
  scope: { orgId: string; teamId: string },
  fields: { name?: string; plan?: PracticePlan; tagIds?: string[] | null; isActive?: boolean },
): Promise<RepTeamPlanTemplate | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.plan !== undefined) patch.plan = fields.plan;
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;

  const { data, error } = await supabaseAdmin
    .from('rep_team_plan_templates')
    .update(patch)
    .eq('id', id)
    .eq('org_id', scope.orgId)
    .eq('team_id', scope.teamId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  // ⚠ Only when the caller actually said so. `undefined` means "not editing tags" — a retire or a
  // rename must not silently strip a template's vocabulary.
  if (fields.tagIds !== undefined) await syncPlanTemplateTags(data.id, scope.orgId, scope.teamId, fields.tagIds ?? []);

  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_plan_templates').select(PLAN_TEMPLATE_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamPlanTemplate(full);
}

// ── Circuits (practices re-evaluation stage 4 · L9 — migration 302) ──
//
// A saved block WITH STATIONS — the third size of reusable thing, shaped like the plan-template
// table one block down: team-scoped and NOT year-scoped (the archive ruling), team_id NOT NULL,
// ONE block's jsonb, retire never delete, one active name per team. Rules live in
// `lib/rep-circuits.ts`; the seam with drills and templates is the design (its header).

/** ONE select for every circuit read, so no surface can fetch a circuit without its tags. */
const CIRCUIT_SELECT = '*, rep_team_circuit_tags(rep_team_tags(id, name))';

function mapRepTeamCircuit(r: any): RepTeamCircuit {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    // ⚠ `blockToCircuitShape` on READ as well as on write — the template's two-layer rule: the
    // stricter invariant (NO PEOPLE) is enforced where the row is read, not only where this app
    // writes it. Idempotent, and it runs the sanitiser first.
    block: blockToCircuitShape(r.block),
    tags: Array.isArray(r.rep_team_circuit_tags)
      ? r.rep_team_circuit_tags.map((l: any) => l?.rep_team_tags).filter((t: any) => t && t.id && t.name)
      : [],
    isActive: r.is_active,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepTeamCircuits(
  teamId: string, opts?: { includeRetired?: boolean },
): Promise<RepTeamCircuit[]> {
  let q = supabaseAdmin.from('rep_team_circuits').select(CIRCUIT_SELECT).eq('team_id', teamId);
  if (!opts?.includeRetired) q = q.eq('is_active', true);
  // ⚠ By NAME, never by use — the library must not quietly rank a coach's own ideas.
  const { data, error } = await q.order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamCircuit);
}

export async function getRepTeamCircuitById(
  id: string, teamId: string,
): Promise<RepTeamCircuit | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_circuits')
    .select(CIRCUIT_SELECT)
    .eq('id', id)
    .eq('team_id', teamId)
    .maybeSingle();
  // ⚠ Check `error` before believing an empty result — a select naming a column that does not
  // exist returns {data: null}, which reads exactly like "no such circuit".
  if (error) throw error;
  return data ? mapRepTeamCircuit(data) : null;
}

/**
 * How many plans ONE circuit has been placed on, and when the most recent was — a targeted read
 * (the template's `getRepTeamPlanTemplateUsage` idiom), not the library-wide walk the list route
 * uses. The provenance is a key on a BLOCK inside the plan's jsonb, so the filter is a containment
 * on `blocks`; the id is a uuid this caller already resolved, never raw client input.
 */
export async function getRepTeamCircuitUsage(
  circuitId: string, teamId: string,
): Promise<{ planCount: number; lastPlannedAt: string | null }> {
  const { data, error, count } = await supabaseAdmin
    .from('rep_team_events')
    .select('starts_at', { count: 'exact', head: false })
    .eq('team_id', teamId)
    .contains('practice_plan', { blocks: [{ circuitId }] })
    .order('starts_at', { ascending: false })
    .limit(1);
  if (error) throw error;
  return { planCount: count ?? 0, lastPlannedAt: data?.[0]?.starts_at ?? null };
}

/**
 * Replace a circuit's tag links. ⚠ The tag ids are PROVED to belong to this org's 'focus'
 * vocabulary and to THIS team (or the club's shared set) rather than trusted — the same hole
 * `syncPlanTemplateTags` closes for templates, for the same reason.
 */
async function syncCircuitTags(
  circuitId: string, orgId: string, teamId: string, tagIds: string[],
): Promise<void> {
  await supabaseAdmin.from('rep_team_circuit_tags').delete().eq('circuit_id', circuitId);
  if (!tagIds.length) return;
  const { data: valid, error: tagErr } = await supabaseAdmin
    .from('rep_team_tags')
    .select('id, team_id')
    .eq('org_id', orgId)
    .eq('kind', 'focus')
    .in('id', tagIds);
  if (tagErr) throw tagErr;
  const rows = (valid ?? [])
    .filter(t => t.team_id === null || t.team_id === teamId)
    .map(t => ({ circuit_id: circuitId, tag_id: t.id }));
  if (!rows.length) return;
  const { error } = await supabaseAdmin.from('rep_team_circuit_tags').insert(rows);
  if (error) throw error;
}

export async function createRepTeamCircuit(fields: {
  orgId: string;
  teamId: string;
  name: string;
  block: PracticePlanBlock;
  tagIds?: string[] | null;
  createdBy?: string | null;
}): Promise<RepTeamCircuit> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_circuits')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      name: fields.name.trim(),
      block: fields.block,
      created_by: fields.createdBy ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  await syncCircuitTags(data.id, fields.orgId, fields.teamId, fields.tagIds ?? []);
  // Re-read so the caller gets the tags it just wrote, rather than a row that claims none.
  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_circuits').select(CIRCUIT_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamCircuit(full);
}

/** Scoped update — rename, re-tag, rewrite the shape, retire or restore. */
export async function updateRepTeamCircuit(
  id: string,
  scope: { orgId: string; teamId: string },
  fields: { name?: string; block?: PracticePlanBlock; tagIds?: string[] | null; isActive?: boolean },
): Promise<RepTeamCircuit | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.block !== undefined) patch.block = fields.block;
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;

  const { data, error } = await supabaseAdmin
    .from('rep_team_circuits')
    .update(patch)
    .eq('id', id)
    .eq('org_id', scope.orgId)
    .eq('team_id', scope.teamId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  // ⚠ Only when the caller actually said so. `undefined` means "not editing tags" — a retire or a
  // rename must not silently strip a circuit's vocabulary.
  if (fields.tagIds !== undefined) await syncCircuitTags(data.id, scope.orgId, scope.teamId, fields.tagIds ?? []);

  const { data: full, error: readErr } = await supabaseAdmin
    .from('rep_team_circuits').select(CIRCUIT_SELECT).eq('id', data.id).single();
  if (readErr) throw readErr;
  return mapRepTeamCircuit(full);
}

// ── Places (Arrival & Places, migration 307) ──
// A per-team book of the places the team goes. Shaped like the tag book: the team's own rows,
// counts and last-used from the events that link to each, one name per team case-insensitively.

const PLACE_SELECT = 'id, org_id, team_id, name, address, field_number, note, created_by, created_at, updated_at';

function mapRepTeamPlace(r: any): RepTeamPlace {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    address: r.address ?? null,
    fieldNumber: r.field_number ?? null,
    note: r.note ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * The team's book, MOST RECENTLY USED FIRST (the picker's order — a place the team was at last
 * week is the one it is most likely typing), then by name for the never-used. `count` and
 * `lastUsedAt` come from the events linked to each place, in one pass over the team's link column.
 */
export async function getRepTeamPlaces(teamId: string): Promise<RepTeamPlace[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_places').select(PLACE_SELECT).eq('team_id', teamId);
  if (error) throw error;
  const places = (data ?? []).map(mapRepTeamPlace);
  if (!places.length) return [];
  const { data: links, error: linkErr } = await supabaseAdmin
    .from('rep_team_events')
    .select('place_id, starts_at')
    .eq('team_id', teamId)
    .not('place_id', 'is', null);
  if (linkErr) throw linkErr;
  const count: Record<string, number> = {};
  const last: Record<string, string> = {};
  for (const l of links ?? []) {
    const id = l.place_id as string;
    count[id] = (count[id] ?? 0) + 1;
    if (!last[id] || (l.starts_at ?? '') > last[id]) last[id] = l.starts_at;
  }
  return places
    .map(p => ({ ...p, count: count[p.id] ?? 0, lastUsedAt: last[p.id] ?? null }))
    .sort((a, b) => {
      if (a.lastUsedAt && b.lastUsedAt) return b.lastUsedAt.localeCompare(a.lastUsedAt);
      if (a.lastUsedAt) return -1;
      if (b.lastUsedAt) return 1;
      return a.name.localeCompare(b.name);
    });
}

export async function getRepTeamPlaceById(id: string, teamId: string): Promise<RepTeamPlace | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_places').select(PLACE_SELECT).eq('id', id).eq('team_id', teamId).maybeSingle();
  // ⚠ Check `error` before believing an empty result (the circuit helper's lesson).
  if (error) throw error;
  return data ? mapRepTeamPlace(data) : null;
}

export async function createRepTeamPlace(fields: {
  orgId: string; teamId: string; name: string;
  address?: string | null; fieldNumber?: string | null; note?: string | null; createdBy?: string | null;
}): Promise<RepTeamPlace> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_places')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      name: fields.name.trim(),
      address: fields.address?.trim() || null,
      field_number: fields.fieldNumber?.trim() || null,
      note: fields.note?.trim() || null,
      created_by: fields.createdBy ?? null,
    })
    .select(PLACE_SELECT)
    .single();
  if (error) throw error;
  return mapRepTeamPlace(data);
}

/** Scoped update — the caller has already proved the place is this team's. */
export async function updateRepTeamPlace(
  id: string, teamId: string,
  fields: { name?: string; address?: string | null; fieldNumber?: string | null; note?: string | null },
): Promise<RepTeamPlace | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.name !== undefined) patch.name = fields.name.trim();
  if (fields.address !== undefined) patch.address = fields.address?.trim() || null;
  if (fields.fieldNumber !== undefined) patch.field_number = fields.fieldNumber?.trim() || null;
  if (fields.note !== undefined) patch.note = fields.note?.trim() || null;
  const { data, error } = await supabaseAdmin
    .from('rep_team_places').update(patch).eq('id', id).eq('team_id', teamId).select(PLACE_SELECT).maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamPlace(data) : null;
}

/**
 * The offer a place edit makes (D6): rewrite the NAME and ADDRESS copy on the team's UPCOMING events
 * at this place. The diamond is per-game (a park has six) and is never rewritten; past events keep
 * what they had — the record of where the team WAS is not edited from the book.
 */
export async function updateUpcomingEventsForPlace(
  placeId: string, teamId: string, fields: { location: string; locationAddress: string | null },
): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .update({ location: fields.location, location_address: fields.locationAddress, updated_at: new Date().toISOString() })
    .eq('team_id', teamId)
    .eq('place_id', placeId)
    .gte('starts_at', new Date().toISOString())
    .select('id');
  if (error) throw error;
  return data?.length ?? 0;
}

/** How many of the team's events, and how many still to come, are linked to a place. */
export async function getRepTeamPlaceUsage(placeId: string, teamId: string): Promise<{ total: number; upcoming: number }> {
  const now = new Date().toISOString();
  const { count: total, error } = await supabaseAdmin
    .from('rep_team_events').select('id', { count: 'exact', head: true }).eq('team_id', teamId).eq('place_id', placeId);
  if (error) throw error;
  const { count: upcoming, error: upErr } = await supabaseAdmin
    .from('rep_team_events').select('id', { count: 'exact', head: true }).eq('team_id', teamId).eq('place_id', placeId).gte('starts_at', now);
  if (upErr) throw upErr;
  return { total: total ?? 0, upcoming: upcoming ?? 0 };
}

/** Removing a place leaves its events' text alone — the FK sets their link to null (mig 307). */
export async function deleteRepTeamPlace(id: string, teamId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_places').delete().eq('id', id).eq('team_id', teamId).select('id').maybeSingle();
  if (error) throw error;
  return !!data;
}

// ── Evaluation Sessions (slice 3B — migration 190) ──

function mapRepTeamEvaluationSession(r: any): RepTeamEvaluationSession {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    programYearId: r.program_year_id,
    sessionDate: r.session_date,
    eventId: r.event_id ?? null,
    note: r.note ?? null,
    // The scope (mig 295) — null on every session created before it: no scope was stated.
    scopeMetricIds: Array.isArray(r.scope_metric_ids) ? r.scope_metric_ids : null,
    scopePlayerIds: Array.isArray(r.scope_player_ids) ? r.scope_player_ids : null,
    // The count per test (mig 298) — null on every session created before it: no count claimed.
    scopeAttempts: r.scope_attempts && typeof r.scope_attempts === 'object' && !Array.isArray(r.scope_attempts) ? r.scope_attempts : null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Sessions for one season, newest-first, with DERIVED stats (players/tests/readings touched)
 *  aggregated from the entries — a session never stores its own counts (dictionary gotcha 1). */
export async function getRepTeamEvaluationSessions(programYearId: string): Promise<RepTeamEvaluationSession[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('session_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  const sessions = (data ?? []).map(mapRepTeamEvaluationSession);
  if (sessions.length === 0) return sessions;

  const ids = sessions.map(s => s.id);
  const eventIds = [...new Set(sessions.map(s => s.eventId).filter((id): id is string => !!id))];
  // Five reads: one per kind of record a cell can hold — a result, a "not assessed" mark, an
  // observation — the ACTIVE roster, and the linked events' names (the list's "at Team practice 5 ›"
  // caption, C5/C10). The counts come from the first; the derived completeness needs all three
  // record reads, because an in-scope cell is "unrecorded" only when it holds NONE of them — and
  // the roster because a scoped player who has since left the team is never counted. ⚠ The rule
  // itself lives in lib/development-session-view.ts (`accountedCellKeys` + `scopeCompleteness`),
  // where the session page, the chips and the review read it — this reader must never grow a
  // second copy of what counts as a record (stage 2 closed exactly that defect).
  const [{ data: entryRows, error: entriesError }, { data: naRows, error: naError }, { data: obsRows, error: obsError }, { data: activeRows, error: activeError }, { data: eventRows, error: eventsError }] = await Promise.all([
    supabaseAdmin.from('rep_player_measurables').select('session_id, player_id, measurable_type_id').in('session_id', ids),
    supabaseAdmin.from('rep_evaluation_not_assessed').select('session_id, player_id, measurable_type_id').in('session_id', ids),
    supabaseAdmin.from('rep_player_observations').select('session_id, player_id, measurable_type_id').in('session_id', ids),
    supabaseAdmin.from('rep_roster_players').select('id').eq('program_year_id', programYearId).eq('status', 'active'),
    eventIds.length > 0
      ? supabaseAdmin.from('rep_team_events').select('id, name').in('id', eventIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[], error: null }),
  ]);
  if (entriesError) throw entriesError;
  if (naError) throw naError;
  if (obsError) throw obsError;
  if (activeError) throw activeError;
  if (eventsError) throw eventsError;
  const activeIds = new Set((activeRows ?? []).map((r: { id: string }) => r.id));
  const eventName = new Map((eventRows ?? []).map((e: { id: string; name: string }) => [e.id, e.name]));

  type CellRow = { session_id: string | null; player_id: string; measurable_type_id: string };
  const bySession = <R extends CellRow>(rows: R[] | null) => {
    const m = new Map<string, R[]>();
    for (const row of rows ?? []) {
      if (!row.session_id) continue;
      const list = m.get(row.session_id) ?? [];
      list.push(row);
      m.set(row.session_id, list);
    }
    return m;
  };
  const asCell = (r: CellRow) => ({ playerId: r.player_id, measurableTypeId: r.measurable_type_id });
  const entriesBy = bySession(entryRows), marksBy = bySession(naRows), obsBy = bySession(obsRows);
  return sessions.map(s => {
    const entries = entriesBy.get(s.id) ?? [];
    const accounted = accountedCellKeys(entries.map(asCell), (marksBy.get(s.id) ?? []).map(asCell), (obsBy.get(s.id) ?? []).map(asCell));
    const done = scopeCompleteness(s, accounted, activeIds);
    return {
      ...s,
      eventName: s.eventId ? (eventName.get(s.eventId) ?? null) : null,
      playerCount: new Set(entries.map(e => e.player_id)).size,
      typeCount: new Set(entries.map(e => e.measurable_type_id)).size,
      entryCount: entries.length,
      unrecordedCount: done?.unrecorded ?? null,
      scopeCellCount: done?.total ?? null,
    };
  });
}

export async function createRepTeamEvaluationSession(fields: {
  orgId: string; teamId: string; programYearId: string; sessionDate: string;
  note?: string | null; createdBy?: string | null; eventId?: string | null;
  /** Both or neither (the table's CHECK) — the route has already proved every id is this team's, and every count 1..5 on a test in the plan. */
  scope?: { metricIds: string[]; playerIds: string[]; attempts?: Record<string, number> | null } | null;
}): Promise<RepTeamEvaluationSession> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      program_year_id: fields.programYearId,
      session_date: fields.sessionDate,
      event_id: fields.eventId ?? null,
      note: fields.note?.trim() || null,
      scope_metric_ids: fields.scope ? fields.scope.metricIds : null,
      scope_player_ids: fields.scope ? fields.scope.playerIds : null,
      scope_attempts: fields.scope ? (fields.scope.attempts ?? null) : null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamEvaluationSession(data);
}

/**
 * Scoped single-session read — team AND SEASON.
 *
 * ⚠ `id + team_id` was NOT enough (2026-08-15). Sessions are keyed by program year, so the pair
 * reached a finished season's session from a live-season route — and this lookup is the gate every
 * write on the session run screen passes through, so the whole PATCH/DELETE surface inherited it.
 * A closed season's evaluation could be re-dated (which RE-STAMPS every reading in it) or deleted
 * outright. Narrower than the archived-fundraiser defect only because no archive door hands out a
 * past session id — which is a property of today's navigation, not of this query.
 */
export async function getRepTeamEvaluationSession(
  id: string, teamId: string, programYearId: string,
): Promise<RepTeamEvaluationSession | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .select('*')
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvaluationSession(data) : null;
}

export async function updateRepTeamEvaluationSession(
  id: string, teamId: string, programYearId: string,
  fields: {
    sessionDate?: string; note?: string | null; eventId?: string | null;
    /** A whole plan replaces the whole plan (both lists and the counts; the CHECKs). */
    scope?: { metricIds: string[]; playerIds: string[]; attempts?: Record<string, number> | null };
  },
): Promise<RepTeamEvaluationSession | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.sessionDate !== undefined) patch.session_date = fields.sessionDate;
  if (fields.note !== undefined) patch.note = fields.note?.trim() || null;
  if (fields.eventId !== undefined) patch.event_id = fields.eventId;
  if (fields.scope !== undefined) {
    patch.scope_metric_ids = fields.scope.metricIds;
    patch.scope_player_ids = fields.scope.playerIds;
    patch.scope_attempts = fields.scope.attempts ?? null;
  }
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .update(patch)
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamEvaluationSession(data) : null;
}

/**
 * Re-stamp every reading collected in one session onto a new date (D10 · plan §10.1).
 *
 * ⚠ THE TRAP THIS CLOSES. Each reading is stamped with the session's date **at the moment it is
 * typed** (the entry write copies `session.sessionDate` into `recorded_on`). That was invisible
 * while the date couldn't change. The realistic order of events is: open a session → start typing
 * Tuesday's numbers → notice the header says today → correct it. If the date change only moved the
 * header, every reading already entered would keep the WRONG day, the session would disagree with
 * its own contents, and the per-player trend lines would plot on the wrong date — precisely the
 * failure this whole feature exists to prevent.
 *
 * Safe and honest: a session's results are by definition all from that one sitting. Results
 * logged individually from a player profile carry no `session_id` and are never touched by this
 * (the `.eq('session_id', …)` filter is what guarantees it). Setting the date back moves them
 * back, so the operation is fully reversible.
 *
 * ⚠ ALSO called when a linked PRACTICE's day changes (re-evaluation stage 2, C10, 2026-09-15 —
 * reversing §10.2 ruling 1 on its reason): a session is created AT the practice, so a practice
 * whose date changes after results were taken is a date correction, and the results follow. The
 * two-statement move lives in `lib/development-session-move.ts`; both the session PATCH and the
 * events PATCH call it, never this alone.
 *
 * @returns how many results moved.
 */
export async function restampRepSessionMeasurables(
  sessionId: string, teamId: string, recordedOn: string,
): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .update({ recorded_on: recordedOn, updated_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length;
}

/** The observations recorded in a session are dated by it too — they move with the results (C12 /review, 2026-09-15). */
export async function restampRepSessionObservations(
  sessionId: string, teamId: string, observedOn: string,
): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .update({ observed_on: observedOn, updated_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length;
}

/** Evaluation sessions recorded at one event — the practice's "Recorded here" section (§10.2).
 *  This is the ONE surface in the feature allowed to say something happened, and it earns that
 *  because a coach typed real numbers into it. */
export async function getRepTeamEvaluationSessionsForEvent(
  eventId: string, teamId: string, programYearId: string,
): Promise<RepTeamEvaluationSession[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .select('*')
    .eq('event_id', eventId)
    .eq('team_id', teamId)
    // The season, stated here rather than inherited from whoever resolved the event.
    .eq('program_year_id', programYearId)
    .order('session_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamEvaluationSession);
}

/** Deleting a session degrades its entries to singles via ON DELETE SET NULL — readings
 *  are never erased (dictionary gotcha 1). */
export async function deleteRepTeamEvaluationSession(
  id: string, teamId: string, programYearId: string,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_evaluation_sessions')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/**
 * Drop a test from a session's plan AND its results (re-evaluation stage 2, C9 — the coach chose
 * "delete them too" over keep, which is the default): every result and every not-assessed mark
 * saved in THIS session under the named metrics. Observations are never deleted this way (a
 * written note about a child stays with the player — it may be evidence on a goal review). The
 * route has already proved the ids are outside the new plan. Returns how many results went.
 */
export async function deleteRepSessionRecordsForMetrics(sessionId: string, teamId: string, metricIds: string[]): Promise<number> {
  if (metricIds.length === 0) return 0;
  // Two tables, no dependency between the deletes — one round trip.
  const [{ data, error }, { error: markError }] = await Promise.all([
    supabaseAdmin.from('rep_player_measurables').delete().eq('session_id', sessionId).eq('team_id', teamId).in('measurable_type_id', metricIds).select('id'),
    supabaseAdmin.from('rep_evaluation_not_assessed').delete().eq('session_id', sessionId).eq('team_id', teamId).in('measurable_type_id', metricIds),
  ]);
  if (error) throw error;
  if (markError) throw markError;
  return (data ?? []).length;
}

/** How many results each of these sessions holds — one grouped read, for a confirm that names the count. */
export async function countRepSessionMeasurables(sessionIds: string[], teamId: string): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (sessionIds.length === 0) return counts;
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .select('session_id')
    .eq('team_id', teamId)
    .in('session_id', sessionIds);
  if (error) throw error;
  for (const r of data ?? []) if (r.session_id) counts.set(r.session_id, (counts.get(r.session_id) ?? 0) + 1);
  return counts;
}

/** Every result collected in one session (the run screen's resume state). team_id scoping
 *  is belt-and-suspenders on top of the composite FK — the file's own cross-team rule. */
export async function getRepSessionMeasurables(sessionId: string, teamId: string): Promise<RepPlayerMeasurable[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .select('*')
    .eq('session_id', sessionId)
    .eq('team_id', teamId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerMeasurable);
}

// ── Not assessed · observations · goal reviews (development lifecycle Phase 2, mig 295) ──────────

function mapRepEvaluationNotAssessed(r: any): RepEvaluationNotAssessed {
  return {
    id: r.id, sessionId: r.session_id, playerId: r.player_id, measurableTypeId: r.measurable_type_id,
    reason: r.reason ?? null, createdBy: r.created_by ?? null, createdAt: r.created_at,
  };
}

export async function getRepSessionNotAssessed(sessionId: string, teamId: string): Promise<RepEvaluationNotAssessed[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_evaluation_not_assessed')
    .select('*')
    .eq('session_id', sessionId)
    .eq('team_id', teamId);
  if (error) throw error;
  return (data ?? []).map(mapRepEvaluationNotAssessed);
}

/**
 * Every "not assessed" mark on these players, each with the DATE of the session that made it — the
 * Coverage report's cell reads "Not assessed · Jun 10" when nothing was recorded since (Phase 3,
 * F12). One read: the session embeds through the only FK between the two tables (composite, mig 295).
 * Scoped by the ids alone, like its sibling per-player reads — the caller passes the working
 * season's roster, and the mark's composite (player_id, team_id) FK keeps a mark on this team.
 */
export async function getRepTeamNotAssessedForPlayers(
  playerIds: string[],
): Promise<{ playerId: string; measurableTypeId: string; sessionId: string; sessionDate: string }[]> {
  if (playerIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_evaluation_not_assessed')
    .select('player_id, measurable_type_id, session_id, rep_team_evaluation_sessions!inner(session_date)')
    .in('player_id', playerIds);
  if (error) throw error;
  return (data ?? []).map((m: any) => ({
    playerId: m.player_id as string,
    measurableTypeId: m.measurable_type_id as string,
    sessionId: m.session_id as string,
    sessionDate: m.rep_team_evaluation_sessions.session_date as string,
  }));
}

/** Mark once — a second mark of the same cell is the same mark (the unique), returned as it stands. */
export async function markRepSessionNotAssessed(fields: {
  orgId: string; teamId: string; sessionId: string; playerId: string; measurableTypeId: string;
  reason?: string | null; createdBy?: string | null;
}): Promise<RepEvaluationNotAssessed> {
  const { data, error } = await supabaseAdmin
    .from('rep_evaluation_not_assessed')
    .upsert({
      org_id: fields.orgId, team_id: fields.teamId, session_id: fields.sessionId,
      player_id: fields.playerId, measurable_type_id: fields.measurableTypeId,
      reason: fields.reason?.trim() || null, created_by: fields.createdBy ?? null,
    }, { onConflict: 'session_id,player_id,measurable_type_id' })
    .select()
    .single();
  if (error) throw error;
  return mapRepEvaluationNotAssessed(data);
}

export async function unmarkRepSessionNotAssessed(
  sessionId: string, teamId: string, playerId: string, measurableTypeId: string,
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_evaluation_not_assessed')
    .delete()
    .eq('session_id', sessionId).eq('team_id', teamId)
    .eq('player_id', playerId).eq('measurable_type_id', measurableTypeId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

function mapRepPlayerObservation(r: any): RepPlayerObservation {
  return {
    id: r.id, orgId: r.org_id, teamId: r.team_id, playerId: r.player_id,
    measurableTypeId: r.measurable_type_id, observedOn: r.observed_on,
    note: r.note ?? null, descriptor: r.descriptor ?? null,
    goalId: r.goal_id ?? null, sessionId: r.session_id ?? null,
    createdBy: r.created_by ?? null, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

/** ONE observation, team + player scoped in the query. */
export async function getRepPlayerObservation(id: string, teamId: string, playerId: string): Promise<RepPlayerObservation | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .select('*')
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerObservation(data) : null;
}

/** Newest-first, like readings — the timeline reads down from the latest. */
export async function getRepPlayerObservationsForPlayer(playerId: string): Promise<RepPlayerObservation[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .select('*')
    .eq('player_id', playerId)
    .order('observed_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerObservation);
}

/** Every observation recorded in one session (the skill chip's rows). */
export async function getRepSessionObservations(sessionId: string, teamId: string): Promise<RepPlayerObservation[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .select('*')
    .eq('session_id', sessionId)
    .eq('team_id', teamId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerObservation);
}

/** Team-wide observations for the players given (the Players view's "latest observation"). */
export async function getRepTeamObservationsForPlayers(playerIds: string[]): Promise<RepPlayerObservation[]> {
  if (playerIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .select('*')
    .in('player_id', playerIds)
    .order('observed_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerObservation);
}

/** `metric_kind` is the FK's second half — always 'skill'; the database refuses a test's id. */
export async function createRepPlayerObservation(fields: {
  orgId: string; teamId: string; playerId: string; measurableTypeId: string; observedOn: string;
  note: string | null; descriptor: string | null; goalId?: string | null; sessionId?: string | null;
  createdBy?: string | null;
}): Promise<RepPlayerObservation> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .insert({
      org_id: fields.orgId, team_id: fields.teamId, player_id: fields.playerId,
      measurable_type_id: fields.measurableTypeId, metric_kind: 'skill',
      observed_on: fields.observedOn, note: fields.note?.trim() || null, descriptor: fields.descriptor?.trim() || null,
      goal_id: fields.goalId ?? null, session_id: fields.sessionId ?? null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerObservation(data);
}

/** Scoped update (team + player in the query, awards precedent). `updated_at` is app-side. */
export async function updateRepPlayerObservation(
  id: string, teamId: string, playerId: string,
  fields: { observedOn?: string; note?: string | null; descriptor?: string | null; goalId?: string | null },
): Promise<RepPlayerObservation | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.observedOn !== undefined) patch.observed_on = fields.observedOn;
  if (fields.note !== undefined) patch.note = fields.note?.trim() || null;
  if (fields.descriptor !== undefined) patch.descriptor = fields.descriptor?.trim() || null;
  if (fields.goalId !== undefined) patch.goal_id = fields.goalId;
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .update(patch)
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerObservation(data) : null;
}

export async function deleteRepPlayerObservation(id: string, teamId: string, playerId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_observations')
    .delete()
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

function mapRepDevelopmentGoalReview(r: any): RepDevelopmentGoalReview {
  return {
    id: r.id, goalId: r.goal_id, playerId: r.player_id, reviewedOn: r.reviewed_on,
    status: r.status as RepDevelopmentGoalStatus, note: r.note ?? null, nextReviewOn: r.next_review_on ?? null,
    evidenceMeasurableIds: Array.isArray(r.evidence_measurable_ids) ? r.evidence_measurable_ids : [],
    evidenceObservationIds: Array.isArray(r.evidence_observation_ids) ? r.evidence_observation_ids : [],
    // The result the sheet showed, a copy (mig 610) — its CHECK keeps the four all-or-none.
    shown: r.shown_type_id
      ? { typeId: r.shown_type_id, typeName: r.shown_type_name, result: r.shown_result, on: r.shown_on }
      : null,
    createdBy: r.created_by ?? null, createdAt: r.created_at,
  };
}

/** Every review on every goal of one player, newest-first — one read for the whole timeline. */
export async function getRepDevelopmentGoalReviewsForPlayer(playerId: string): Promise<RepDevelopmentGoalReview[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .select('*')
    .eq('player_id', playerId)
    .order('reviewed_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepDevelopmentGoalReview);
}

/**
 * APPEND a review and move the goal's status (and next review date) in the same step — the goal's
 * `status` is the latest review's (dictionary gotcha 5).
 * ⚠ Two statements, no transaction: the review is written FIRST, so a failure on the goal update
 * leaves a review whose status the goal does not yet show — the honest direction (the event exists;
 * the summary lags one reload) rather than a status with no event behind it.
 */
export async function appendRepDevelopmentGoalReview(fields: {
  orgId: string; teamId: string; playerId: string; goalId: string; reviewedOn: string;
  status: RepDevelopmentGoalStatus; note?: string | null; nextReviewOn?: string | null;
  evidenceMeasurableIds?: string[]; evidenceObservationIds?: string[]; createdBy?: string | null;
  /** Worked out by the review route from the goal's named test (mig 610) — never from a request body. */
  shown?: RepDevelopmentGoalReviewShown | null;
}): Promise<{ review: RepDevelopmentGoalReview; goal: RepPlayerDevelopmentGoal | null }> {
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .insert({
      org_id: fields.orgId, team_id: fields.teamId, player_id: fields.playerId, goal_id: fields.goalId,
      reviewed_on: fields.reviewedOn, status: fields.status, note: fields.note?.trim() || null,
      next_review_on: fields.nextReviewOn ?? null,
      evidence_measurable_ids: fields.evidenceMeasurableIds ?? [],
      evidence_observation_ids: fields.evidenceObservationIds ?? [],
      shown_type_id: fields.shown?.typeId ?? null,
      shown_type_name: fields.shown?.typeName ?? null,
      shown_result: fields.shown?.result ?? null,
      shown_on: fields.shown?.on ?? null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  const goal = await updateRepPlayerDevelopmentGoal(fields.goalId, fields.teamId, fields.playerId, {
    status: fields.status,
    ...(fields.nextReviewOn !== undefined ? { reviewOn: fields.nextReviewOn } : {}),
  });
  return { review: mapRepDevelopmentGoalReview(data), goal };
}

/** ONE review, team + player scoped (the observations precedent). */
export async function getRepDevelopmentGoalReview(id: string, teamId: string, playerId: string): Promise<RepDevelopmentGoalReview | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .select('*')
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepDevelopmentGoalReview(data) : null;
}

/**
 * The goal's status pill is the LATEST remaining review's, full stop — re-run after an edit or a
 * delete could have changed which review that is. No review left = back to 'working' (mig 295's own
 * default). ⚠ The next-review DATE is not recomputed here (owner ruling 2026-12-08): it moves only
 * when a coach enters one, so a correction passes its own `datePatch` and a removal passes none.
 */
async function recomputeRepPlayerDevelopmentGoalFromReviews(
  goalId: string, teamId: string, playerId: string, datePatch: { reviewOn?: string | null } = {},
): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .select('status')
    .eq('goal_id', goalId).eq('team_id', teamId).eq('player_id', playerId)
    .order('reviewed_on', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  await updateRepPlayerDevelopmentGoal(goalId, teamId, playerId, {
    status: (data?.status as RepDevelopmentGoalStatus | undefined) ?? 'working',
    ...datePatch,
  });
}

/**
 * Correct a review in place (owner ruling 2026-09-16 — this is the coach's own working record, not
 * an audit log a mistake should have to live in forever) — then recompute the goal's status/pill
 * from whichever review is now the latest, since editing may have moved it. The goal's next-review
 * date takes this review's only when the coach CHANGED it here.
 * ⚠ Two statements, no transaction, same accepted shape as the append path (`appendRep…Review`
 * above): if the recompute throws after the review itself saved, the correction stands and the
 * pill lags until the next write touches this goal — never a lost edit, at worst a stale summary.
 * A changed DATE lost that way is not retried (the review already holds it); the coach sets it on the goal.
 */
export async function updateRepDevelopmentGoalReview(
  id: string, teamId: string, playerId: string,
  fields: {
    reviewedOn: string; status: RepDevelopmentGoalStatus; note: string | null; nextReviewOn: string | null;
    evidenceMeasurableIds: string[]; evidenceObservationIds: string[];
  },
): Promise<{ review: RepDevelopmentGoalReview; goal: RepPlayerDevelopmentGoal | null } | null> {
  const existing = await getRepDevelopmentGoalReview(id, teamId, playerId);
  if (!existing) return null;
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .update({
      reviewed_on: fields.reviewedOn, status: fields.status, note: fields.note?.trim() || null,
      next_review_on: fields.nextReviewOn,
      evidence_measurable_ids: fields.evidenceMeasurableIds, evidence_observation_ids: fields.evidenceObservationIds,
    })
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select('goal_id')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const goalId = data.goal_id as string;
  await recomputeRepPlayerDevelopmentGoalFromReviews(
    goalId, teamId, playerId, goalDatePatchAfterReviewEdit(existing.nextReviewOn, fields.nextReviewOn),
  );
  const [review, goal] = await Promise.all([
    getRepDevelopmentGoalReview(id, teamId, playerId),
    getRepPlayerDevelopmentGoal(goalId, teamId, playerId),
  ]);
  return review ? { review, goal } : null;
}

/**
 * Remove a mistaken review, then recompute the goal's status/pill from whatever is now latest.
 * ⚠ No transaction across the delete and the recompute (same accepted shape as the write paths
 * above): if the recompute throws, the review is already gone and the pill lags until the next
 * write — never a review that "comes back", at worst a stale summary.
 */
export async function deleteRepDevelopmentGoalReview(
  id: string, teamId: string, playerId: string,
): Promise<{ goal: RepPlayerDevelopmentGoal | null } | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_development_goal_reviews')
    .delete()
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select('goal_id')
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const goalId = data.goal_id as string;
  await recomputeRepPlayerDevelopmentGoalFromReviews(goalId, teamId, playerId);
  // The delete and the recompute are the write; this last read is only a convenience snapshot
  // for the caller's optimistic UI. If IT throws, the removal already succeeded — surfacing that
  // as a failed delete (/review 2026-09-16) would be worse than the caller just keeping its local
  // goal state one read stale until the next load.
  const goal = await getRepPlayerDevelopmentGoal(goalId, teamId, playerId).catch(() => null);
  return { goal };
}

/**
 * The org-membership display names for a set of users, in one read — "entered by" on a reading,
 * "written by" on a goal, an observation and a review (every record names who wrote it, owner
 * ruling 2026-09-11). Unset names are simply absent; the caller picks the fallback.
 */
// ── Player notes (mig 296) — the general note on the player's Notes tab ─────────────────────────
function mapRepPlayerNote(r: Record<string, unknown>): RepPlayerNote {
  return {
    id: r.id as string, orgId: r.org_id as string, teamId: r.team_id as string, playerId: r.player_id as string,
    notedOn: r.noted_on as string, body: r.body as string,
    goalId: (r.goal_id as string | null) ?? null, eventId: (r.event_id as string | null) ?? null,
    createdBy: (r.created_by as string | null) ?? null,
    createdAt: r.created_at as string, updatedAt: r.updated_at as string,
  };
}

/** Newest first — the timeline reads down from the latest, like observations. */
export async function getRepPlayerNotesForPlayer(playerId: string): Promise<RepPlayerNote[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_notes')
    .select('*')
    .eq('player_id', playerId)
    .order('noted_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(r => mapRepPlayerNote(r as Record<string, unknown>));
}

/** ONE note, team + player scoped in the query (the observations precedent). */
export async function getRepPlayerNote(id: string, teamId: string, playerId: string): Promise<RepPlayerNote | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_notes')
    .select('*')
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerNote(data as Record<string, unknown>) : null;
}

export async function createRepPlayerNote(fields: {
  orgId: string; teamId: string; playerId: string; notedOn: string; body: string;
  goalId?: string | null; eventId?: string | null; createdBy?: string | null;
}): Promise<RepPlayerNote> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_notes')
    .insert({
      org_id: fields.orgId, team_id: fields.teamId, player_id: fields.playerId,
      noted_on: fields.notedOn, body: fields.body.trim(),
      goal_id: fields.goalId ?? null, event_id: fields.eventId ?? null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerNote(data as Record<string, unknown>);
}

/** Scoped update; `updated_at` is app-side (the repo's convention — no trigger). */
export async function updateRepPlayerNote(
  id: string, teamId: string, playerId: string,
  fields: { notedOn?: string; body?: string; goalId?: string | null; eventId?: string | null },
): Promise<RepPlayerNote | null> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.notedOn !== undefined) patch.noted_on = fields.notedOn;
  if (fields.body !== undefined) patch.body = fields.body.trim();
  if (fields.goalId !== undefined) patch.goal_id = fields.goalId;
  if (fields.eventId !== undefined) patch.event_id = fields.eventId;
  const { data, error } = await supabaseAdmin
    .from('rep_player_notes')
    .update(patch)
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerNote(data as Record<string, unknown>) : null;
}

export async function deleteRepPlayerNote(id: string, teamId: string, playerId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_notes')
    .delete()
    .eq('id', id).eq('team_id', teamId).eq('player_id', playerId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/**
 * How the portal names a person, in order of who gets to decide: **the club's word for them, then
 * their own.**
 *
 * ⚠⚠ **THE SECOND HALF WAS MISSING, AND IT IS THE HALF THAT COVERS THE HEAD COACH** (owner report
 * 2026-09-22). `organization_members.display_name` is written on exactly two paths — accepting an
 * invitation, and an admin typing a name on the members screen. Somebody who **signed up and made
 * the org or the team themselves** travels neither, so their membership row has been blank since
 * the day they created it. Every attribution line in the coach portal read from that column alone,
 * so the result was backwards: an invited assistant was named, and the head coach who owns the team
 * came out as "a coach". Signup has captured their real name the whole time (`/api/auth/signup`,
 * `/api/auth/coach-signup` both write `full_name` + `display_name` into the account) — nothing
 * asked it. Now it does.
 *
 * ⚠ Order matters and is not arbitrary. The membership name wins because it is what the CLUB calls
 * this person in this org — an admin may have set it deliberately, and the same account can be
 * "Rob" in one club and "Coach Cowan" in another. The account name is the fallback, never the
 * override.
 *
 * ⚠ The account read costs one call per user, so only the ids still unnamed pay for it: a club that
 * names its members on the members screen stays at the single query it has always been.
 */
export async function getOrgMemberDisplayNames(orgId: string, userIds: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('organization_members')
    .select('user_id, display_name')
    .eq('organization_id', orgId)
    .in('user_id', ids);
  if (error) throw error;
  const out: Record<string, string> = {};
  const isMember = new Set<string>();
  for (const row of data ?? []) {
    const id = row.user_id as string;
    isMember.add(id);
    const named = (row.display_name as string | null)?.trim();
    if (named) out[id] = named;
  }
  /**
   * ⚠⚠ **ONLY A CURRENT MEMBER FALLS THROUGH TO THEIR OWN NAME — THE ORG FILTER IS STILL THE
   * BOUNDARY** (adversarial review, 2026-09-22).
   *
   * The first cut of this fallback asked the account for ANY id the membership read did not name,
   * which quietly deleted a deliberate behaviour: **removal un-names you.** Taking a coach off a
   * team revokes their team membership and then DELETES their `organization_members` row once they
   * hold no other seat in the org (`cleanupOrphanedGuestOrgMembership`), and the admin members
   * screen deletes it outright. The old org-scoped read returned nothing for them, which is exactly
   * why the notes tab could promise that a departed coach "reads as 'a coach' rather than as
   * nobody". An ungated account lookup has no org filter at all, so it would have put the real name
   * of someone the club removed back onto every record they ever wrote — sometimes the very person
   * removed after an incident.
   *
   * Gating on membership costs the fix nothing, which is what makes this the right shape rather
   * than a compromise: the head coach this whole change exists for **has a row — it is merely
   * blank** (dev: 20 of 21 active head coaches and all 36 assistants hold one; the single exception
   * is a seeded fixture). "Has a row, no name" is the bug. "Has no row" is a person the org let go,
   * and the caller's own "a coach" is the honest answer for them.
   */
  /**
   * ⚖ **AMENDED BY CLOSE MY ACCOUNT §6.4 (owner ruling 2026-12-14): a removed person now reads as the name the CLUB last
   * knew them by** — kept on the account (app_metadata, which the person cannot edit) at the moment the club removed them,
   * or at a closed account's day-14 wipe. That is the club's own word, frozen at removal, so the self-asserted concern above
   * does not reach it. A person removed before that change has no kept name and still reads as the caller's words ("a coach"):
   * their own account name is self-asserted (review 2026-12-14), so the concern above still holds for it. One rule for every record reader:
   * `recordPersonName` in lib/kept-names.ts.
   */
  const lookups = ids.filter(id => !out[id]);
  if (lookups.length > 0) {
    for (const [id, facts] of await getAccountDisplayNames(lookups, orgId)) {
      const name = recordPersonName({ isMember: isMember.has(id), clubName: null, keptName: facts.kept, accountName: facts.name });
      if (name) out[id] = name;
    }
  }
  return out;
}

/**
 * A person's name as their own ACCOUNT holds it — what signup asked them for.
 *
 * ⚠ Reads the three keys signup actually writes, in the order it writes them, and rebuilds from
 * first + last only when neither whole-name key is there (an account created before the signup
 * routes started storing `full_name`, and the platform-admin editor which writes `display_name`
 * alone). A key present but blank counts as absent — `''` is not a name.
 *
 * ⚠⚠ **THIS TIER IS SELF-ASSERTED — the one before it is not** (adversarial review, 2026-09-22).
 * `organization_members.display_name` is written only by an invitation acceptance or an admin
 * typing it, so the club vouches for it. `user_metadata` is the account holder's OWN namespace:
 * signup fills it, but the holder can also rewrite it from the browser with their own session, and
 * no app-layer route sees that call. So a name from here is "what this person calls themselves",
 * never "who the club says this is" — which is fine for a byline and is why the club's word
 * outranks it, but means the value is untrusted input and is cleaned before it is handed back.
 * Control characters (including the bidi overrides that let a string render as something else) are
 * stripped, runs of whitespace collapse, and the result is capped at the same 60 characters the
 * members screen caps a typed display name at.
 */
export function nameFromAccountMetadata(metadata: unknown): string | null {
  const md = (metadata ?? {}) as Record<string, unknown>;
  const pick = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
  const raw = pick(md.full_name) || pick(md.display_name) || `${pick(md.first_name)} ${pick(md.last_name)}`.trim();
  // eslint-disable-next-line no-control-regex
  const clean = raw.replace(/[ --​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return clean || null;
}

/**
 * Account names for the given users — one admin read each, in parallel.
 *
 * ⚠ **Best-effort on purpose.** These names are display-only attribution. An account that cannot be
 * read (deleted, or a transient auth hiccup) simply stays unnamed, and the caller's own fallback —
 * "a coach" on a record, the email's local part in the practice picker — says so honestly. Throwing
 * here would take down a notes tab over a byline.
 *
 * ⚠⚠ **AND THAT PROMISE NEEDS A CLOCK, NOT JUST A `catch`** (adversarial review, 2026-09-22). The
 * notes and development reads were pure Postgres before this fallback existed; they now depend on
 * the auth API for a byline. A `catch` covers auth being DOWN — a refused connection throws, or the
 * client hands back a null user, and the page degrades instantly. It does nothing for auth being
 * SLOW: an endpoint that accepts the connection and then stalls has no deadline of its own worth
 * relying on, the `await` below holds the whole request behind it, and a page whose every figure
 * was already sitting in Postgres 504s over a name. The race gives the promise teeth — past the
 * deadline the lookup resolves to nothing at all, exactly as a failure does, and the byline falls
 * back. Parallel calls share one wall-clock deadline, so the ceiling is the timeout, not N × it.
 *
 * ⚠ A miss here is invisible by design (the byline just reads "a coach"), so a whole-service outage
 * would otherwise leave no trace anywhere. One line is logged per BATCH — never per user, which on
 * a wide list would be a log flood — so an outage shows up as a repeated warning rather than as a
 * silent portal-wide loss of names nobody can explain.
 */
const ACCOUNT_NAME_LOOKUP_TIMEOUT_MS = 1500;

async function getAccountDisplayNames(userIds: string[], orgId: string): Promise<Map<string, { name: string | null; kept: string | null }>> {
  const found = new Map<string, { name: string | null; kept: string | null }>();
  let missed = 0;
  const deadline = new Promise<null>(resolve => setTimeout(() => resolve(null), ACCOUNT_NAME_LOOKUP_TIMEOUT_MS).unref?.());
  await Promise.all(userIds.map(async userId => {
    try {
      const res = await Promise.race([supabaseAdmin.auth.admin.getUserById(userId), deadline]);
      if (!res) { missed++; return; } // past the deadline — leave the caller's fallback to name them
      const name = nameFromAccountMetadata(res.data.user?.user_metadata);
      const kept = keptNameFor(res.data.user?.app_metadata, orgId);
      if (name || kept) found.set(userId, { name, kept });
    } catch { missed++; /* display-only: an unreadable account is left for the caller's fallback */ }
  }));
  if (missed > 0) {
    console.warn(`[names] ${missed}/${userIds.length} account name lookup(s) failed or timed out; those bylines fall back`);
  }
  return found;
}

/** Team-wide season measurables for the board (players are already season-scoped rows). */
export async function getRepTeamMeasurablesForPlayers(playerIds: string[]): Promise<RepPlayerMeasurable[]> {
  if (playerIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_player_measurables')
    .select('*')
    .in('player_id', playerIds)
    .order('recorded_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerMeasurable);
}

/** Team-wide season goals for the board. */
export async function getRepTeamDevelopmentGoalsForPlayers(playerIds: string[]): Promise<RepPlayerDevelopmentGoal[]> {
  if (playerIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    .select('*, rep_team_tags(name)')
    .in('player_id', playerIds)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDevelopmentGoal);
}

/**
 * The date of each goal's LATEST review, for Coverage › Current focus's "Last reviewed" column (Coach Awards and Goals
 * Stage 3, L4). Team-scoped and limited to the season's roster rows the caller already read, so a goal from another
 * season or team never answers. A status change is a review (it appends one), so it counts here too.
 * ⚠ Paged and chunked: a season of reviews can pass the 1,000-row cap, and a capped read would show "Not reviewed yet"
 * for a goal that was reviewed. Goals with no review are simply absent from the map.
 */
export async function getRepTeamLatestGoalReviewDates(teamId: string, playerIds: string[]): Promise<Map<string, string>> {
  const rows = await fetchAllIn<{ goal_id: string; reviewed_on: string }>(playerIds, (chunk, from, to) => supabaseAdmin
    .from('rep_development_goal_reviews')
    .select('goal_id, reviewed_on')
    .eq('team_id', teamId)
    .in('player_id', chunk)
    .order('id', { ascending: true })
    .range(from, to));
  const latest = new Map<string, string>();
  for (const r of rows) {
    const was = latest.get(r.goal_id);
    if (!was || r.reviewed_on > was) latest.set(r.goal_id, r.reviewed_on);
  }
  return latest;
}

/** Scoped delete — undoes a mis-entry (archiving is status='parked', not delete). */
export async function deleteRepPlayerDevelopmentGoal(id: string, teamId: string, playerId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_development_goals')
    .delete()
    .eq('id', id)
    .eq('team_id', teamId)
    .eq('player_id', playerId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

// ── Returning-player continuity links (slice 3C — migration 191, DBA Finding #31) ──

function mapRepPlayerContinuityLink(r: any): RepPlayerContinuityLink {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    currentRosterId: r.current_roster_id ?? null,
    currentRegistrationId: r.current_registration_id ?? null,
    priorRosterId: r.prior_roster_id ?? null,
    priorRegistrationId: r.prior_registration_id ?? null,
    status: r.status as RepContinuityStatus,
    confidence: r.confidence,
    decidedBy: r.decided_by ?? null,
    decidedAt: r.decided_at ?? null,
    carryStatus: r.carry_status ?? null,
    carryDecidedBy: r.carry_decided_by ?? null,
    carryDecidedAt: r.carry_decided_at ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Every link (any status) for a team — pairs are few (one per plausible identity match),
 *  so the callers filter in JS. Rejected rows are tombstones and MUST be included. */
export async function getRepTeamContinuityLinks(teamId: string): Promise<RepPlayerContinuityLink[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_continuity_links')
    .select('*')
    .eq('team_id', teamId);
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerContinuityLink);
}

/** Insert fresh SUGGESTED pairs — one bulk round trip on the happy path. PostgREST's
 *  ignoreDuplicates can't arbitrate on the EXPRESSION-based pair-unique index (on_conflict
 *  only accepts plain columns; its default arbiter is the PK, which never collides here),
 *  so a concurrent scan racing the same pair surfaces as a raw 23505 on the bulk insert.
 *  On that rare race the whole batch rolls back and we retry per-row, swallowing each
 *  pair-level 23505 — the existing lifecycle row (any status, incl. the rejected tombstone)
 *  governs. Returns only the rows actually inserted. */
export async function suggestContinuityLinksBulk(rows: {
  orgId: string; teamId: string;
  currentRosterId?: string | null; currentRegistrationId?: string | null;
  priorRosterId?: string | null; priorRegistrationId?: string | null;
  confidence: 'high' | 'possible';
}[], opts?: {
  /** Season-roll minting (3D): the roll copied the row itself, so the pair is factual
   *  provenance — insert already CONFIRMED with the rolling coach as the decider. */
  status: 'confirmed'; decidedBy: string;
}): Promise<RepPlayerContinuityLink[]> {
  if (rows.length === 0) return [];
  const payload = rows.map(f => ({
    org_id: f.orgId,
    team_id: f.teamId,
    current_roster_id: f.currentRosterId ?? null,
    current_registration_id: f.currentRegistrationId ?? null,
    prior_roster_id: f.priorRosterId ?? null,
    prior_registration_id: f.priorRegistrationId ?? null,
    confidence: f.confidence,
    ...(opts ? { status: opts.status, decided_by: opts.decidedBy, decided_at: new Date().toISOString() } : {}),
  }));
  const { data, error } = await supabaseAdmin
    .from('rep_player_continuity_links')
    .insert(payload)
    .select();
  if (!error) return (data ?? []).map(mapRepPlayerContinuityLink);
  if ((error as { code?: string }).code !== '23505') throw error;

  // Race with a concurrent scan — retry row-by-row so only the colliding pairs drop.
  const inserted: RepPlayerContinuityLink[] = [];
  for (const row of payload) {
    const { data: one, error: oneError } = await supabaseAdmin
      .from('rep_player_continuity_links')
      .insert(row)
      .select()
      .single();
    if (oneError) {
      if ((oneError as { code?: string }).code === '23505') continue;
      throw oneError;
    }
    inserted.push(mapRepPlayerContinuityLink(one));
  }
  return inserted;
}

/** Confirm or reject a pair — the ONLY legal transitions, guarded in the QUERY:
 *  confirm only from `suggested`; reject from `suggested` or `confirmed` (the unlink).
 *  A rejected tombstone can NEVER be resurrected — even by a stale tab replaying an old
 *  linkId (3C review fix). Returns null when the row is missing OR the transition is
 *  illegal (callers answer 409/404 accordingly). */
export async function decideContinuityLink(
  id: string, teamId: string, status: 'confirmed' | 'rejected', decidedBy: string,
): Promise<RepPlayerContinuityLink | null> {
  const allowedFrom = status === 'confirmed' ? ['suggested'] : ['suggested', 'confirmed'];
  const { data, error } = await supabaseAdmin
    .from('rep_player_continuity_links')
    .update({
      status,
      decided_by: decidedBy,
      decided_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('team_id', teamId)
    .in('status', allowedFrom)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerContinuityLink(data) : null;
}

/**
 * EVERY season's roster entries of one team, call-ups included (Club Tier Stage 14 S3). ⚠ ONE module on purpose:
 * `lib/past-players.ts` (`readPastPlayers`, `returningCaptions`) — the past-player picker, the "Same child?" question and
 * the roster's "Back from…" caption read the team's earlier seasons through it. It is a cross-season read; the routes
 * that reach it are enumerated in `CROSS_SEASON_ROSTER_READERS` (tests/unit/coach-history-endpoint-guard.test.ts), and
 * every other surface reads one season through `getRepRosterPlayers`.
 */
export async function getRepTeamRosterEntriesAllSeasons(teamId: string): Promise<RepRosterPlayer[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .eq('team_id', teamId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapRepRosterPlayer);
}

/** Team-scoped bulk roster-row fetch (the archive chain walks prior roster ids). */
export async function getRepRosterPlayersByIds(ids: string[], teamId: string): Promise<RepRosterPlayer[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_roster_players')
    .select('*')
    .in('id', ids)
    .eq('team_id', teamId);
  if (error) throw error;
  return (data ?? []).map(mapRepRosterPlayer);
}

/** The OTHER id that denotes the same person as a link's current side: a roster row's
 *  originating tryout registration, or the roster row an accepted registration became
 *  (board decisions pre-date the roster row, so the same human can be link-keyed either
 *  way — the 3C review's accept-boundary alias). Null when no counterpart exists
 *  (walk-on roster add; registration never accepted). */
export async function getContinuityCurrentAlias(
  current: { rosterId: string | null; registrationId: string | null },
): Promise<string | null> {
  if (current.rosterId) {
    const { data, error } = await supabaseAdmin
      .from('rep_roster_players')
      .select('tryout_registration_id')
      .eq('id', current.rosterId)
      .maybeSingle();
    if (error) throw error;
    return data?.tryout_registration_id ?? null;
  }
  if (current.registrationId) {
    const { data, error } = await supabaseAdmin
      .from('rep_roster_players')
      .select('id')
      .eq('tryout_registration_id', current.registrationId)
      .limit(1);
    if (error) throw error;
    return data?.[0]?.id ?? null;
  }
  return null;
}

/** The matcher's prior-identity pool: every roster row + tryout registration from the
 *  team's program years BEFORE the current one, in identity-relevant columns only. */
export async function getPriorContinuityIdentities(
  teamId: string, currentProgramYearId: string,
  // Callers that already hold the program-year list pass it to avoid a duplicate round trip.
  preFetchedYears?: RepProgramYear[],
): Promise<{ priorProgramYearIds: string[]; identities: {
  kind: 'roster' | 'registration'; id: string; programYearId: string;
  /**
   * The tryout registration this identity's EVALUATION hangs off — itself for a registration,
   * `tryout_registration_id` for a roster row (null when the player was added by hand and never
   * tried out). Candidate memory (Phase 3) needs it: scores are keyed by registration, so a
   * confirmed link whose prior side is a roster row has no other way back to that season's
   * scorecard. The matcher ignores it.
   */
  sourceRegistrationId: string | null;
  firstName: string; lastName: string | null; dateOfBirth: string | null;
  guardianEmail: string | null; guardianFirstName: string | null; guardianLastName: string | null;
}[] }> {
  const years = preFetchedYears ?? await getRepProgramYears(teamId);
  const current = years.find(y => y.id === currentProgramYearId);
  const priorYears = years.filter(y =>
    y.id !== currentProgramYearId && (!current || y.year < current.year));
  const priorIds = priorYears.map(y => y.id);
  if (priorIds.length === 0) return { priorProgramYearIds: [], identities: [] };

  const [rosterRes, regRes] = await Promise.all([
    supabaseAdmin
      .from('rep_roster_players')
      .select('id, program_year_id, tryout_registration_id, player_first_name, player_last_name, player_date_of_birth, guardian_email, guardian_first_name, guardian_last_name')
      .in('program_year_id', priorIds),
    supabaseAdmin
      .from('rep_tryout_registrations')
      .select('id, program_year_id, player_first_name, player_last_name, player_date_of_birth, guardian_email, guardian_first_name, guardian_last_name')
      .in('program_year_id', priorIds),
  ]);
  if (rosterRes.error) throw rosterRes.error;
  if (regRes.error) throw regRes.error;

  // A prior-year kid who made the team has BOTH a registration and its accepted roster row —
  // one human, one identity: the roster row wins, its source registration leaves the pool.
  const acceptedRegIds = new Set((rosterRes.data ?? [])
    .map(r => r.tryout_registration_id).filter((id: string | null): id is string => !!id));
  const identities = [
    ...(rosterRes.data ?? []).map(r => ({
      kind: 'roster' as const,
      sourceRegistrationId: r.tryout_registration_id ?? null,
      ...mapContinuityIdentityRow(r),
    })),
    ...(regRes.data ?? [])
      .filter(r => !acceptedRegIds.has(r.id))
      .map(r => ({ kind: 'registration' as const, sourceRegistrationId: r.id, ...mapContinuityIdentityRow(r) })),
  ];
  return { priorProgramYearIds: priorIds, identities };
}

/** Shared row→identity projection for the continuity matcher (top-level per the file's
 *  mapXxx convention; used by prior-pool and current-cycle getters). */
function mapContinuityIdentityRow(r: any) {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    firstName: r.player_first_name ?? '',
    lastName: r.player_last_name ?? null,
    dateOfBirth: r.player_date_of_birth ?? null,
    guardianEmail: r.guardian_email ?? null,
    guardianFirstName: r.guardian_first_name ?? null,
    guardianLastName: r.guardian_last_name ?? null,
  };
}

/** The current tryout cycle's registrations, in identity-relevant columns (the Decision
 *  Board scan's CURRENT side). */
export async function getCurrentCycleContinuityIdentities(programYearId: string): Promise<{
  id: string; programYearId: string; firstName: string; lastName: string | null;
  dateOfBirth: string | null; guardianEmail: string | null;
  guardianFirstName: string | null; guardianLastName: string | null;
}[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_tryout_registrations')
    .select('id, program_year_id, player_first_name, player_last_name, player_date_of_birth, guardian_email, guardian_first_name, guardian_last_name')
    .eq('program_year_id', programYearId);
  if (error) throw error;
  return (data ?? []).map(mapContinuityIdentityRow);
}

// Document Templates

function mapRepDocumentTemplate(r: any): RepDocumentTemplate {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    name: r.name,
    documentType: r.document_type,
    storagePath: r.storage_path,
    fileName: r.file_name,
    fileSize: r.file_size,
    isActive: r.is_active,
    validity: r.validity === 'signed_each_season' ? 'signed_each_season' : 'good_until_replaced',
    publishedBy: r.published_by,
    createdAt: r.created_at,
  };
}

export async function getRepDocumentTemplateById(id: string): Promise<RepDocumentTemplate | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_document_templates')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return mapRepDocumentTemplate(data);
}

// When teamId is provided: returns org-wide (team_id IS NULL) + team-specific templates.
// When omitted: returns all templates for the org (admin view).
export async function getRepDocumentTemplates(
  orgId: string,
  teamId?: string | null,
): Promise<RepDocumentTemplate[]> {
  let query = supabaseAdmin
    .from('rep_document_templates')
    .select('*')
    .eq('org_id', orgId);
  if (teamId !== undefined && teamId !== null) {
    query = query.or(`team_id.is.null,team_id.eq.${teamId}`);
  }
  const { data, error } = await query.order('name');
  if (error) throw error;
  return (data ?? []).map(mapRepDocumentTemplate);
}

export async function createRepDocumentTemplate(fields: {
  orgId: string;
  teamId?: string | null;
  name: string;
  documentType: RepDocumentType;
  storagePath: string;
  fileName: string;
  fileSize: number;
  /** Absent = the type's default (the database sets it - mig 441). */
  validity?: 'signed_each_season' | 'good_until_replaced';
  publishedBy?: string | null;
}): Promise<RepDocumentTemplate> {
  const { data, error } = await supabaseAdmin
    .from('rep_document_templates')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId ?? null,
      name: fields.name,
      document_type: fields.documentType,
      storage_path: fields.storagePath,
      file_name: fields.fileName,
      file_size: fields.fileSize,
      ...(fields.validity ? { validity: fields.validity } : {}),
      published_by: fields.publishedBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepDocumentTemplate(data);
}

export async function updateRepDocumentTemplate(
  templateId: string,
  fields: { isActive?: boolean; teamId?: string | null; validity?: 'signed_each_season' | 'good_until_replaced' },
): Promise<RepDocumentTemplate> {
  const patch: Record<string, unknown> = {};
  if (fields.isActive !== undefined) patch.is_active = fields.isActive;
  if (fields.validity !== undefined) patch.validity = fields.validity;
  // Which team it applies to (null = every team). The caller has checked the team is the org's.
  if (fields.teamId !== undefined) patch.team_id = fields.teamId;
  const { data, error } = await supabaseAdmin
    .from('rep_document_templates')
    .update(patch)
    .eq('id', templateId)
    .select()
    .single();
  if (error) throw error;
  return mapRepDocumentTemplate(data);
}

export async function deleteRepDocumentTemplate(templateId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('rep_document_templates').delete().eq('id', templateId);
  if (error) throw error;
}

// Player Documents

function mapRepPlayerDocument(r: any): RepPlayerDocument {
  return {
    id: r.id,
    playerId: r.player_id,
    teamId: r.team_id,
    orgId: r.org_id,
    documentType: r.document_type,
    storagePath: r.storage_path,
    fileName: r.file_name,
    fileSize: r.file_size,
    templateId: r.template_id,
    uploadedBy: r.uploaded_by,
    createdAt: r.created_at,
  };
}

export async function getRepPlayerDocumentById(id: string): Promise<RepPlayerDocument | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_documents')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return mapRepPlayerDocument(data);
}

export async function getRepPlayerDocuments(playerId: string): Promise<RepPlayerDocument[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_documents')
    .select('*')
    .eq('player_id', playerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDocument);
}

export async function createRepPlayerDocument(fields: {
  playerId: string;
  teamId: string;
  orgId: string;
  documentType: RepDocumentType;
  storagePath: string;
  fileName: string;
  fileSize: number;
  templateId?: string | null;
  uploadedBy?: string | null;
}): Promise<RepPlayerDocument> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_documents')
    .insert({
      player_id: fields.playerId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      document_type: fields.documentType,
      storage_path: fields.storagePath,
      file_name: fields.fileName,
      file_size: fields.fileSize,
      template_id: fields.templateId ?? null,
      uploaded_by: fields.uploadedBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerDocument(data);
}

export async function deleteRepPlayerDocument(docId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('rep_player_documents').delete().eq('id', docId);
  if (error) throw error;
}

// Cost Allocations

function mapRepAllocationSplit(r: any): RepAllocationSplit {
  return {
    id: r.id,
    allocationId: r.allocation_id,
    teamId: r.team_id,
    programYearId: r.program_year_id,
    orgId: r.org_id,
    amount: Number(r.amount),
    splitMethod: r.split_method,
    splitValue: Number(r.split_value),
    paymentSchedule: r.payment_schedule,
    notes: r.notes ?? null,
    createdAt: r.created_at,
  };
}

/** One row → the installment every reader holds (Club Tier Stage 3a: the ONE mapper — the club
 *  money modules import it rather than copy its fields). */
export function mapRepAllocationInstallment(r: any): RepAllocationInstallment {
  return {
    id: r.id,
    splitId: r.split_id,
    installmentNumber: r.installment_number,
    amount: Number(r.amount),
    dueDate: r.due_date,
    paidAt: r.paid_at ?? null,
    paidBy: r.paid_by ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    reminderSentAt: r.reminder_sent_at ?? null,
    createdAt: r.created_at,
    sentOn: r.sent_on ?? null,
    sentMethod: r.sent_method ?? null,
    sentReference: r.sent_reference ?? null,
    sentBy: r.sent_by ?? null,
    sentAt: r.sent_at ?? null,
    paidOn: r.paid_on ?? null,
    paidMethod: r.paid_method ?? null,
    paidReference: r.paid_reference ?? null,
    undoneAt: r.undone_at ?? null,
    undoneBy: r.undone_by ?? null,
    undoneReason: r.undone_reason ?? null,
    credited: Number(r.credited_amount ?? 0),
  };
}

/* ⚰ `createRepCostAllocationWithSplits` STOOD HERE (removed Club Tier Stage 3b): an allocation, then each
   split, then each installment — separate writes, so a failure part-way left a half-made allocation, and
   the line link was a second, unchecked write after it (C11). Every allocation is now ONE database step,
   `club_allocation_create` (mig 317), through lib/club-budget-writes.ts `createClubAllocation`. */

/* ⚰ `updateRepCostAllocationDescription` and `getRepCostAllocationDetail` STOOD HERE (removed Club Tier Stage 3d): the
   Rep teams rename route kept from 3a was their one caller, and no screen called it. An allocation's name and note are
   changed on its window through `PATCH /api/admin/accounting/allocations/[allocationId]` (lib/club-allocation-edit.ts),
   which checks the fiscal-year lock and the member's team groups first. */

/**
 * Settle one club-allocation instalment.
 *
 * ⚠⚠ RETURNS `null` WHEN SOMEBODY GOT THERE FIRST — and that is the whole point of the `.is()`
 * below (`/review`, concurrency lens, 2026-08-17). Both callers do the same check-then-act: read the
 * instalment → confirm it is unpaid → **post a real double-entry transfer between the team's and the
 * org's ledgers** → mark it paid. The transfer is a database round trip, so there is a wide window
 * in which a second request still reads `paid_at: null`.
 *
 * With the update filtered on `id` alone, both requests posted a transfer and both then wrote
 * `paid_at`, the second simply overwriting the first. The instalment read as paid ONCE while the
 * ledgers had moved the money TWICE — no error, no 409, both responses 200. A coach double-tapping
 * *Mark paid* on a slow connection, or with the tab open on two devices, was enough.
 *
 * ⚠ The guard belongs HERE rather than in either route, because BOTH doors have the race: the
 * coach's Club tab and the club admin's own allocations screen. This is the same shape the payment
 * requests' PATCH/DELETE were hardened into by the 2026-08-16 review; this sibling had never been
 * given the same treatment. Zero rows updated means "already paid" — every caller must say so
 * rather than reporting success.
 *
 * ⚠ It does NOT unwind the transfer the losing request already posted. Making these two steps
 * atomic needs the RPC and the stamp in one transaction, which is a bigger change than this review
 * carries; what this closes is the DOUBLE post, which is the half that moved money.
 */
export async function markRepAllocationInstallmentPaid(
  installmentId: string,
  paidBy: string,
  accountingEntryId: string | null,
): Promise<RepAllocationInstallment | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_allocation_installments')
    .update({
      paid_at: new Date().toISOString(),
      paid_by: paidBy,
      accounting_entry_id: accountingEntryId,
    })
    .eq('id', installmentId)
    .is('paid_at', null)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepAllocationInstallment(data) : null;
}

/**
 * TAKE A CLUB PAYMENT BACK — the mirror of `markRepAllocationInstallmentPaid` (owner, §134 walk
 * 2026-09-03; mig 275).
 *
 * ⚠⚠ TWO HALVES, AND VOIDING ONLY ONE IS WORSE THAN VOIDING NEITHER. A club payment is a TRANSFER:
 * a `transfer_out` on the team's ledger and a `transfer_in` on the club's, linked by
 * `linked_entry_id`. Void the team side alone and the coach's books look right while the club's
 * still show money arriving — a disagreement between two ledgers is the one failure this whole
 * domain is built to prevent. So the partner is voided through the link, not looked up by shape.
 *
 * ⚠ THE STAMP IS CLEARED LAST, AND ONLY IF IT WAS OURS TO CLEAR. `.not('paid_at','is',null)`
 * makes a second undo racing the first return null instead of reporting a success it did not
 * perform — the same "zero rows means somebody got there first" rule the mark side learned in the
 * 2026-08-16 review. The ledger void runs first because it is idempotent (voiding a void entry is
 * a no-op) while clearing the stamp is not; if the process dies between them, a retry finishes the
 * job rather than stranding a cleared installment over posted money.
 *
 * ⚠ VOID, NOT DELETE — the schema's own word for "cancelled, kept for audit, excluded from
 * totals" (mig 016). The club can still see that the payment was made and taken back, which is the
 * whole difference between an undo and a cover-up. Recording it paid again posts a NEW transfer;
 * the books accumulate post → void → post, and that history is the point.
 */
export async function unmarkRepAllocationInstallmentPaid(
  installment: RepAllocationInstallment,
): Promise<RepAllocationInstallment | null> {
  if (installment.accountingEntryId) {
    const { data: entry, error: readErr } = await supabaseAdmin
      .from('accounting_entries')
      .select('id, linked_entry_id')
      .eq('id', installment.accountingEntryId)
      .maybeSingle();
    if (readErr) throw readErr;
    const ids = [entry?.id, entry?.linked_entry_id].filter((v): v is string => !!v);
    if (ids.length > 0) {
      const { error: voidErr } = await supabaseAdmin
        .from('accounting_entries')
        .update({ status: 'void', updated_at: new Date().toISOString() })
        .in('id', ids);
      // A silently-failed void would let the stamp clear over money that never came back — the
      // exact failure `voidEntry`'s own note records from the dues path.
      if (voidErr) throw voidErr;
    }
  }
  const { data, error } = await supabaseAdmin
    .from('rep_allocation_installments')
    .update({ paid_at: null, paid_by: null, accounting_entry_id: null })
    .eq('id', installment.id)
    .not('paid_at', 'is', null)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepAllocationInstallment(data) : null;
}

export async function getRepAllocationInstallment(
  installmentId: string,
): Promise<RepAllocationInstallment | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_allocation_installments')
    .select('*')
    .eq('id', installmentId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepAllocationInstallment(data) : null;
}

export async function getRepAllocationSplit(
  splitId: string,
): Promise<RepAllocationSplit | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_allocation_splits')
    .select('*')
    .eq('id', splitId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepAllocationSplit(data) : null;
}

// Player dues Schedules

function mapRepPlayerDuesSchedule(r: any): RepPlayerDuesSchedule {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    playerId: r.player_id,
    teamId: r.team_id,
    orgId: r.org_id,
    totalAmount: Number(r.total_amount),
    notes: r.notes ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getRepPlayerDuesSchedules(programYearId: string): Promise<RepPlayerDuesSchedule[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDuesSchedule);
}

export async function getRepPlayerDuesSchedule(
  playerId: string,
  programYearId: string,
): Promise<RepPlayerDuesSchedule | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .select('*')
    .eq('player_id', playerId)
    .eq('program_year_id', programYearId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepPlayerDuesSchedule(data) : null;
}

export async function createRepPlayerDuesSchedule(fields: {
  programYearId: string;
  playerId: string;
  teamId: string;
  orgId: string;
  totalAmount: number;
  notes?: string | null;
}): Promise<RepPlayerDuesSchedule> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .insert({
      program_year_id: fields.programYearId,
      player_id: fields.playerId,
      team_id: fields.teamId,
      org_id: fields.orgId,
      total_amount: fields.totalAmount,
      notes: fields.notes ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerDuesSchedule(data);
}

export async function updateRepPlayerDuesSchedule(scheduleId: string, fields: {
  totalAmount?: number;
  notes?: string | null;
}): Promise<RepPlayerDuesSchedule> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.totalAmount !== undefined) patch.total_amount = fields.totalAmount;
  if (fields.notes !== undefined) patch.notes = fields.notes;
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .update(patch)
    .eq('id', scheduleId)
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerDuesSchedule(data);
}

// Player dues Installments

function mapRepPlayerDuesInstallment(r: any): RepPlayerDuesInstallment {
  return {
    id: r.id,
    scheduleId: r.schedule_id,
    playerId: r.player_id,
    installmentNumber: r.installment_number,
    dueDate: r.due_date,
    amount: Number(r.amount),
    paidAt: r.paid_at ?? null,
    reminderSentAt: r.reminder_sent_at ?? null,
    reminder30SentAt: r.reminder_30_sent_at ?? null,
    reminder7SentAt: r.reminder_7_sent_at ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    createdAt: r.created_at,
  };
}

export async function getRepPlayerDuesInstallments(scheduleId: string): Promise<RepPlayerDuesInstallment[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .select('*')
    .eq('schedule_id', scheduleId)
    .order('installment_number');
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDuesInstallment);
}

/** Installments for MANY schedules in one query — the digest sweep's batched fetch (the
 *  per-schedule getRepPlayerDuesInstallments would be an N+1 across a whole-platform run). */
export async function getRepDuesInstallmentsBySchedules(scheduleIds: string[]): Promise<RepPlayerDuesInstallment[]> {
  if (scheduleIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .select('*')
    .in('schedule_id', scheduleIds)
    .order('installment_number');
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDuesInstallment);
}

export async function markRepPlayerDuesInstallmentPaid(
  installmentId: string,
  accountingEntryId: string | null,
): Promise<RepPlayerDuesInstallment> {
  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .update({ paid_at: new Date().toISOString(), accounting_entry_id: accountingEntryId })
    .eq('id', installmentId)
    .select()
    .single();
  if (error) throw error;
  return mapRepPlayerDuesInstallment(data);
}

// Player dues Payments (mig 232 — the receipt book; installments are the plan)

import type { RepDuesPayment, RepDuesPayout, DuesPaymentMethod, DuesCredit } from './types';
import { allocateDuesPayments, duesPaidAmount, splitFamilyOwnMoney, splitDuesLadder, planOverpaymentReconcile, SCHEDULE_CHANGE_CREDIT_DESCRIPTION, type DuesLadder } from './dues-payments';
import { creditsTotal, amountsTotal, normalizeCreditApplicationMode, deriveDuesPosition, groupByPlayer, totalsByPlayer, payoutCeiling } from './dues-credits';
import { positionsFromJson } from './sponsor-arrivals';

function mapRepDuesPayment(r: any): RepDuesPayment {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    playerId: r.player_id,
    amount: Number(r.amount),
    receivedDate: r.received_date,
    method: r.method,
    note: r.note ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    source: r.source,
    createdAt: r.created_at,
  };
}

/** A season's payments in one query (the dues GET's shape — group by player in the app). */
export async function getRepDuesPaymentsByProgramYear(programYearId: string): Promise<RepDuesPayment[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payments')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('received_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesPayment);
}

export async function getRepDuesPaymentsForPlayer(
  programYearId: string,
  playerId: string,
): Promise<RepDuesPayment[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payments')
    .select('*')
    .eq('program_year_id', programYearId)
    .eq('player_id', playerId)
    .order('received_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesPayment);
}

function mapRepDuesCredit(r: any): DuesCredit {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    playerId: r.player_id,
    amount: Number(r.amount),
    description: r.description,
    creditDate: r.credit_date,
    creditType: r.credit_type,
    notes: r.notes ?? null,
    paymentId: r.payment_id ?? null,
    // The other two provenance links, carried for the same reason `payment_id` always was: a
    // credit BORN of another record is not the ledger drawer's to rewrite (2026-08-14).
    fundraiserEntryId: r.fundraiser_entry_id ?? null,
    expenseId: r.expense_id ?? null,
    // The arrangement (mig 308): positions only, or null. Every engine caller that hands these
    // rows straight through gets it for free — the dues GET builds its own object and copies it.
    appliesTo: positionsFromJson(r.applies_to),
    createdAt: r.created_at,
  };
}

/** A season's credits in one query — the shared fetch every credit reader starts from (the sums
 *  and the bill application both live in lib/dues-credits.ts, not here). */
export async function getRepDuesCreditsByProgramYear(programYearId: string): Promise<DuesCredit[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_credits')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('credit_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesCredit);
}

/**
 * ONE fundraiser, scoped to the SEASON that owns it — the only lookup any fundraiser route may
 * use (2026-08-14).
 *
 * ⚠ THE PROGRAM YEAR IS NOT OPTIONAL, and that is the whole reason this helper exists. Every
 * fundraiser route used to select on `id + team_id` alone, which reads as tight (the team is
 * checked!) but is not: `rep_fundraisers` is keyed by program year, so a 2025 fundraiser's id
 * matched perfectly against a 2026 request. The consequences were one level apart and both
 * silent — the detail READ paired last season's drive with THIS season's roster, and Settings /
 * log-amount would happily write into a finished season. Passing the caller's own resolved year
 * makes both impossible: a GET on the season-read rail passes the season it is showing, and a
 * write handler passes the ACTIVE one, so a past fundraiser simply 404s on write.
 *
 * Returns the raw row (the routes map their own shapes) or null.
 */
export async function getRepFundraiser(
  fundraiserId: string,
  teamId: string,
  programYearId: string,
): Promise<Record<string, any> | null> {
  const { data } = await supabaseAdmin
    .from('rep_fundraisers')
    .select('*')
    .eq('id', fundraiserId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .maybeSingle();
  return data ?? null;
}

/**
 * A season's fundraising entries whose money has ACTUALLY LANDED — the only sum any "how much did
 * we raise?" figure may be built from.
 *
 * ⚠⚠ A PLEDGE IS RECORDED BUT IS NOT MONEY, AND THREE READERS DID NOT KNOW THAT (found in review,
 * 2026-08-15). A sponsor's entry is written the moment the sponsor is recorded — it holds the
 * arrangement: the amount, the family, the agreed share — but while its parent is `pledged` no
 * income has posted and no dues credit exists. Every reader that summed `amount_raised` across the
 * season therefore counted promised money as banked:
 *
 *   · the Money hub's headline "Money in" and its fundraising card;
 *   · Budget vs. Actual's funding ACTUAL, so a team that budgeted $2,000 of sponsorship and logged
 *     one $2,000 pledge read as 100% collected;
 *   · the season settlement pot — the worst of the three, because that pot is what families are
 *     paid out of, so a pledge could have funded a real refund of money the team never received.
 *
 * Migration 237's own comment states the rule ("a pledge that counted as actual would flatter the
 * season"); this is the rule made executable, in ONE place, so the fourth reader inherits it.
 *
 * A FUNDRAISER's entries are always realised — a drive's row only exists once a player has raised
 * something — so only sponsors are filtered.
 */
export async function getRealisedFundraiserEntries(
  programYearId: string,
): Promise<SeasonFundraiserEntry[]> {
  return (await getSeasonFundraiserEntries(programYearId)).filter(e => e.realised);
}

/** One season's fundraising entry, carrying the parent facts every caller needs to reason about it. */
export interface SeasonFundraiserEntry {
  id: string;
  fundraiserId: string;
  /** The drive's or the sponsor's own name — the ROW a revenue group opens to on the Months grid.
   *  ⚠ ADDITIVE TO A READER BUILT FOR TOTALS, deliberately, rather than a third entries query: the
   *  parent row is already joined below, so this name was one column away the whole time. */
  fundraiserName: string;
  playerId: string | null;
  amountRaised: number;
  rebateAmount: number;
  /** The parent's kind — a drive's row, or a sponsor's single arrival. */
  kind: 'fundraiser' | 'sponsor';
  /** The parent's status; null on a drive. */
  sponsorStatus: 'pledged' | 'received' | null;
  /** Has this money actually landed? `isRealisedRecord` applied once, here. */
  realised: boolean;
  /** The day the money ARRIVED (mig 261) — null on legacy rows and on rows whose door never asks
   *  (the drive's own Log-amount door, until money-centralization P2). Dated readings fall back to
   *  `createdAt`'s org-day, exactly as the register does. */
  receivedDate: string | null;
  createdAt: string;
}

/**
 * EVERY fundraising entry on a season, each stamped with its parent's kind, status and whether the
 * money has landed.
 *
 * ⚠ Most callers want `getRealisedFundraiserEntries` above and should keep using it — it is the
 * safe default, and the reason it exists is written out over that function. This unfiltered read
 * exists for the ONE question realised-only cannot answer: **how much is merely promised?** The
 * Money overview's Sponsorships row carries the pledged figure beside the received one, which
 * means it must see the rows a pledge produces without ever adding them to a total.
 *
 * Anything summing this into a "raised", "collected", "actual" or "on hand" figure is a bug. Filter
 * on `realised` (or call the sibling) unless you are deliberately reporting the promise itself.
 */
export async function getSeasonFundraiserEntries(
  programYearId: string,
): Promise<SeasonFundraiserEntry[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_fundraiser_entries')
    .select('id, fundraiser_id, player_id, amount_raised, rebate_amount, received_date, created_at, rep_fundraisers!inner(name, program_year_id, kind, sponsor_status)')
    .eq('rep_fundraisers.program_year_id', programYearId);
  if (error) throw error;
  return (data ?? [])
    // Belt: a to-one embed is an object, but a shape change must not silently pass everything.
    .filter((r: any) => !!r.rep_fundraisers)
    .map((r: any) => {
      const parent = r.rep_fundraisers;
      return {
        id: r.id,
        fundraiserId: r.fundraiser_id,
        fundraiserName: (parent.name as string) ?? '',
        playerId: r.player_id ?? null,
        amountRaised: Number(r.amount_raised ?? 0),
        rebateAmount: Number(r.rebate_amount ?? 0),
        kind: parent.kind === 'sponsor' ? 'sponsor' as const : 'fundraiser' as const,
        sponsorStatus: (parent.sponsor_status ?? null) as 'pledged' | 'received' | null,
        // THE rule, from lib/coach-fundraising.ts — not a second copy of it here, so a change to
        // what "realised" means reaches this query and the client rollup together.
        realised: isRealisedRecord({ kind: parent.kind, sponsorStatus: parent.sponsor_status }),
        receivedDate: (r.received_date as string | null) ?? null,
        createdAt: r.created_at as string,
      };
    });
}

export async function getRepDuesCreditsForPlayer(
  programYearId: string,
  playerId: string,
): Promise<DuesCredit[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_credits')
    .select('*')
    .eq('program_year_id', programYearId)
    .eq('player_id', playerId)
    .order('credit_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesCredit);
}

export async function getRepDuesPayment(paymentId: string): Promise<RepDuesPayment | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payments')
    .select('*')
    .eq('id', paymentId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepDuesPayment(data) : null;
}

/** The rows the projection needs, when the caller already holds them — a schedule rewrite or a
 *  mark-paid click fetched these moments ago; re-reading them per player turned a full-roster
 *  dues re-run into hundreds of sequential round-trips before this existed. */
export interface DuesProjectionRows {
  installments: ReadonlyArray<{ id: string; installmentNumber: number; amount: number; paidAt: string | null }>;
  payments: ReadonlyArray<{ id: string; amount: number; receivedDate: string; createdAt?: string | null }>;
}

/** Allocate and write the projection — batched: one UPDATE per distinct completing date for new
 *  stamps (payments usually complete adjacent installments on one date), one UPDATE for clears. */
async function applyDuesPaidProjection(rows: DuesProjectionRows): Promise<void> {
  const { coverage } = allocateDuesPayments(rows.installments, rows.payments);
  const byId = new Map(coverage.map(c => [c.installmentId, c]));
  const stampIdsByInstant = new Map<string, string[]>();
  const clears: string[] = [];
  for (const inst of rows.installments) {
    const c = byId.get(inst.id);
    if (!c) continue;
    if (c.covered && !inst.paidAt) {
      const instant = `${c.completedOn}T12:00:00Z`;
      if (!stampIdsByInstant.has(instant)) stampIdsByInstant.set(instant, []);
      stampIdsByInstant.get(instant)!.push(inst.id);
    } else if (!c.covered && inst.paidAt) {
      clears.push(inst.id);
    }
  }
  for (const [instant, ids] of stampIdsByInstant) {
    const { error } = await supabaseAdmin
      .from('rep_player_dues_installments')
      .update({ paid_at: instant })
      .in('id', ids);
    if (error) throw error;
  }
  if (clears.length) {
    const { error } = await supabaseAdmin
      .from('rep_player_dues_installments')
      .update({ paid_at: null })
      .in('id', clears);
    if (error) throw error;
  }
}

/**
 * Re-derive installment coverage from recorded payments and project it onto `paid_at`
 * (dictionary: rep_player_dues_installments gotcha 1 — paid_at is a PROJECTION since mig 232).
 *
 * - Newly covered installment → paid_at = noon UTC of the completing payment's received day
 *   (noon so the DATE survives any ±12h timezone read — midnight UTC would read as the previous
 *   evening in Toronto, the org clock everything else uses).
 * - No longer covered (a payment was removed) → paid_at cleared. `accounting_entry_id` is never
 *   touched in either direction: it is read-only history of the pre-232 mark-paid flow.
 *
 * Pass `preloaded` when the caller already holds the player's installments + payments (fresh
 * writes included) — the projection then does zero reads.
 */
export async function syncDuesPaidProjection(
  programYearId: string,
  playerId: string,
  preloaded?: DuesProjectionRows,
): Promise<void> {
  if (preloaded) return applyDuesPaidProjection(preloaded);
  const schedule = await getRepPlayerDuesSchedule(playerId, programYearId);
  if (!schedule) return;
  const [installments, payments] = await Promise.all([
    getRepPlayerDuesInstallments(schedule.id),
    getRepDuesPaymentsForPlayer(programYearId, playerId),
  ]);
  await applyDuesPaidProjection({ installments, payments });
}

/**
 * Record a dues payment — the ONE write path (the route and the mark-paid shortcut both land
 * here). Posts the income entry FIRST (dated the day the money arrived — owner ruling 3), then
 * the payment row carrying the entry link, then the automatic overpayment credit when the
 * amount runs past everything left on the schedule (ruling 5 — no prompt), then re-projects
 * paid_at. Ordered so a failure can never leave money recorded without its ledger line.
 */
export async function recordRepDuesPayment(opts: {
  team: { id: string; orgId: string; name: string };
  programYearId: string;
  playerId: string;
  playerName: string;
  amount: number;
  receivedDate: string;
  method: DuesPaymentMethod;
  note?: string | null;
  createdBy: string;
  /** The player's installments, when the caller already fetched them (the mark-paid shortcut
   *  did, moments ago) — lets the final projection run with zero extra reads. */
  preloadedInstallments?: RepPlayerDuesInstallment[];
  /** The player's existing payments, same idea. */
  preloadedPayments?: RepDuesPayment[];
  /** The payment row's id, chosen by the caller (Club Tier Stage 5c: Record it holds a club hand-off against exactly
   *  this payment, so a failed write is settled by looking for THIS row, never by a guess). Absent: the database picks. */
  paymentId?: string;
}): Promise<{ payment: RepDuesPayment; overpaymentCredit: number }> {
  // Three independent reads — parallel. (On the NO_SCHEDULE error path this may have created
  // the team's empty ledger a moment early; get-or-create is idempotent and the ledger is
  // wanted the first time anything real is written, so that is harmless.)
  const [schedule, existing, ledger] = await Promise.all([
    getRepPlayerDuesSchedule(opts.playerId, opts.programYearId),
    opts.preloadedPayments
      ? Promise.resolve(opts.preloadedPayments)
      : getRepDuesPaymentsForPlayer(opts.programYearId, opts.playerId),
    getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id),
  ]);
  if (!schedule) {
    throw new Error('NO_SCHEDULE');
  }
  const existingTotal = Math.round(existing.reduce((s, p) => s + Math.round(p.amount * 100), 0)) / 100;

  const entry = await createEntry(
    ledger.id,
    {
      entryDate: opts.receivedDate,
      description: `Player dues — ${opts.playerName}`,
      amount: opts.amount,
      entryType: 'income',
      status: 'posted',
      category: 'Player dues',
      paymentMethod: opts.method,
      notes: opts.note ?? null,
    },
    opts.createdBy,
  );

  const { data, error } = await supabaseAdmin
    .from('rep_dues_payments')
    .insert({
      program_year_id: opts.programYearId,
      player_id: opts.playerId,
      org_id: opts.team.orgId,
      team_id: opts.team.id,
      amount: Math.round(opts.amount * 100) / 100,
      received_date: opts.receivedDate,
      method: opts.method,
      note: opts.note?.trim() || null,
      accounting_entry_id: entry.id,
      source: 'recorded',
      created_by: opts.createdBy,
      ...(opts.paymentId ? { id: opts.paymentId } : {}),
    })
    .select()
    .single();
  if (error) throw error;
  const payment = mapRepDuesPayment(data);

  // ONE crediting mechanism (see reconcileOverpaymentCredits) — it reconciles to the TRUE
  // post-write state instead of trusting this request's pre-write read, so a concurrent second
  // payment can no longer leave the excess under-credited (review 2026-08-13, finding 2a).
  const { created: overpaymentCredit } = await reconcileOverpaymentCredits({
    programYearId: opts.programYearId,
    playerId: opts.playerId,
    scheduleTotal: schedule.totalAmount,
    paymentsTotal: Math.round((existingTotal + opts.amount) * 100) / 100,
    creditDate: opts.receivedDate,
    createdBy: opts.createdBy,
    paymentId: payment.id,
  });

  if (opts.preloadedInstallments) {
    await syncDuesPaidProjection(opts.programYearId, opts.playerId, {
      installments: opts.preloadedInstallments,
      payments: [...existing, payment],
    });
  } else {
    await syncDuesPaidProjection(opts.programYearId, opts.playerId);
  }
  return { payment, overpaymentCredit };
}

/**
 * The debt an out-of-pocket expense creates (owner Call 5, mig 234): a family covered a team cost
 * directly, so the team owes them — carried as an ordinary `reimbursement` credit with the same
 * three-way lifecycle as any other (it can lower their bills, be paid out, or reach season's end).
 *
 * ⚠ NOTHING IS POSTED TO THE CASH LEDGER, deliberately. No team money moved. The alternative —
 * an income entry from the family plus an expense — nets to zero but invents money-in from a
 * family that sent none, and the cash line would then claim dollars the team never held. The
 * expense itself still counts in the budget and in Budget vs. Actual exactly as if the team paid.
 */
async function createReimbursementCreditForExpense(opts: {
  programYearId: string;
  playerId: string;
  expenseId: string;
  amount: number;
  description: string;
  creditDate: string;
  createdBy: string | null;
}): Promise<DuesCredit | null> {
  if (opts.amount <= 0.005) return null;
  const { data, error } = await supabaseAdmin
    .from('rep_dues_credits')
    .insert({
      program_year_id: opts.programYearId,
      player_id: opts.playerId,
      // The link back (mig 234) — deleting the expense deletes the debt it created.
      expense_id: opts.expenseId,
      amount: Math.round(opts.amount * 100) / 100,
      description: opts.description,
      credit_type: 'reimbursement',
      credit_date: opts.creditDate,
      created_by: opts.createdBy,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepDuesCredit(data);
}

/**
 * THE out-of-pocket door: the expense AND the debt it creates, written together.
 *
 * ⚠ Deliberately the only way to set `paid_by_player_id`. Leaving the two writes to each caller
 * made "remember to create the credit" a convention in a docstring — an import, a seeder or a
 * later PATCH could produce an out-of-pocket expense with no credit behind it, silently, and the
 * family would simply never be repaid. Here it cannot happen: one function, both rows.
 */
export async function createOutOfPocketExpense(opts: {
  expense: Parameters<typeof createRepTeamExpense>[0];
  playerId: string;
  creditDate: string;
}): Promise<{ expense: RepTeamExpense; reimbursementCredit: DuesCredit | null }> {
  // ⚠ CREATED ALREADY PAID, deliberately: the family has settled it, so the cost is real and must
  // count in the budget and Budget vs. Actual from this moment. "Paid" is a PAYMENT ROW now — one,
  // dated the day the family paid, carrying a NULL accounting entry for ever, because no team cash
  // moved (mig 234, owner Call 5). Posting a cash entry here would invent an outflow the account
  // never had.
  const expense = await createRepTeamExpense({
    ...opts.expense,
    paidByPlayerId: opts.playerId,
  });
  try {
    await insertPayablePayment(expense, {
      amount: expense.amount,
      paidDate: opts.creditDate,
      method: expense.paymentMethod,
      note: null,
      installmentId: null,
      createdBy: opts.expense.createdBy ?? null,
    }, null);
    const reimbursementCredit = await createReimbursementCreditForExpense({
      programYearId: opts.expense.programYearId,
      playerId: opts.playerId,
      expenseId: expense.id,
      amount: expense.amount,
      description: `Paid out of pocket — ${opts.expense.description}`,
      creditDate: opts.creditDate,
      createdBy: opts.expense.createdBy ?? null,
    });
    return { expense, reimbursementCredit };
  } catch (e) {
    // ⚠ WITHOUT THIS the guarantee above is only a wish: an expense marked "a family paid this"
    // with no debt behind it is INVISIBLE — it looks like an ordinary out-of-pocket cost while
    // the family is simply never repaid. There is no transaction available here, so the first
    // write undoes itself (the cascade removes the installment and payment) and the coach sees a
    // plain failure they can retry.
    await supabaseAdmin.from('rep_team_expenses').delete().eq('id', expense.id);
    throw e;
  }
}

/**
 * THE already-paid door: the cost AND the money leaving the team's books, written together.
 *
 * ⚠⚠ WHY THIS IS A FUNCTION AND NOT THREE LINES IN THE ROUTE. Recording a cost as paid is two
 * facts that must agree — the PAYMENT row, which is what Budget vs. Actual and the month grid
 * read, and the posted ledger entry it carries, which is what cash on hand reads and what a later
 * undo or delete reverses. Written apart, a failure between them leaves a cost that counts in the
 * budget with no money missing from the books, or an entry nothing points at. The same argument as
 * `createOutOfPocketExpense` above, and it earns the same shape: one door, both writes, and the
 * first one undoes itself if the second fails.
 *
 * ⚠ THE ENTRY IS DATED WHEN THE MONEY MOVED, not when this ran. That is the entire point of the
 * change — see `whyPaidDateIsRefused` in `lib/expense-ledger.ts` for what was wrong before.
 *
 * ⚠ NOT FOR OUT-OF-POCKET. A family paying the vendor moves no team cash, so it posts no entry and
 * goes through the door above. Passing `paidByPlayerId` here would invent an outflow the account
 * never had — the same trap `markExpensePaid` already refuses.
 */
export async function createPaidExpense(opts: {
  expense: Parameters<typeof createRepTeamExpense>[0];
  /** `YYYY-MM-DD`, already validated as real and not in the future. */
  paidDate: string;
  team: { id: string; orgId: string; name: string };
  createdBy: string;
}): Promise<RepTeamExpense> {
  const expense = await createRepTeamExpense(opts.expense);
  /* ⚠⚠ BOTH HALVES UNWIND, NOT JUST THE FIRST (/review, 2026-08-16). The original catch deleted
     only the expense — so if the entry posted and the link-back then failed, the money stayed out
     of the books with no record pointing at it and no screen able to find it. An orphaned POSTED
     entry is the worse of the two halves to leave behind: the expense at least disappears, while
     the entry silently holds cash on hand down forever. Track what actually got written and undo
     exactly that. */
  let posted: { entryId: string; ledgerId: string } | null = null;
  try {
    const ledger = await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id);
    const entry = await createEntry(
      ledger.id,
      {
        entryDate:   opts.paidDate,
        description: expense.description,
        amount:      expense.amount,
        entryType:   'expense',
        status:      'posted',
        category:    expense.category ?? 'Team Expense',
      },
      opts.createdBy,
    );
    posted = { entryId: entry.id, ledgerId: ledger.id };
    // ⚠ RECORDING THE LINK IS WHAT LETS A DELETE GIVE THE MONEY BACK (mig 236). The link lives on
    // the PAYMENT row now — the first money-out record that has never had to guess (R5).
    await insertPayablePayment(expense, {
      amount: expense.amount,
      paidDate: opts.paidDate,
      method: expense.paymentMethod,
      note: null,
      installmentId: null,
      createdBy: opts.createdBy,
    }, entry.id);
    return expense;
  } catch (e) {
    // Void before deleting: the entry is the half that would otherwise survive unreachable.
    if (posted) {
      try {
        await voidEntry(posted.entryId, posted.ledgerId);
      } catch (voidErr) {
        /* The original failure is still the one reported — but a failed compensation orphans a
           POSTED entry, so it is logged loudly rather than swallowed silently (`/review`,
           2026-08-20). */
        console.error(
          `createPaidExpense: cleanup failed to void entry ${posted.entryId} on ledger `
          + `${posted.ledgerId} — a posted entry may be orphaned.`, voidErr);
      }
    }
    /* ⚠ THE COMPENSATION IS CHECKED. A failed cleanup used to be invisible: the coach saw the
       original error, retried, and left a paid-looking cost behind that the books never saw.
       Saying so names the state a support question would otherwise have to guess at. */
    const { error: undoError } = await supabaseAdmin
      .from('rep_team_expenses').delete().eq('id', expense.id);
    if (undoError) {
      throw new Error(
        `Recording "${expense.description}" failed and it could not be cleaned up — the cost is '
        + 'saved but nothing was posted to the books. Delete it and enter it again. (${
          e instanceof Error ? e.message : String(e)})`,
      );
    }
    throw e;
  }
}

// Player dues Payouts (mig 234 — the OUTBOX; the mirror of the receipt book above)

function mapRepDuesPayout(r: any): RepDuesPayout {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    playerId: r.player_id,
    amount: Number(r.amount),
    paidDate: r.paid_date,
    method: r.method,
    note: r.note ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    source: r.source,
    createdAt: r.created_at,
  };
}

/** A season's payouts in one query — the shape every credit reader needs for `paidOut`. */
export async function getRepDuesPayoutsByProgramYear(programYearId: string): Promise<RepDuesPayout[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payouts')
    .select('*')
    .eq('program_year_id', programYearId)
    .order('paid_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesPayout);
}

export async function getRepDuesPayoutsForPlayer(
  programYearId: string,
  playerId: string,
): Promise<RepDuesPayout[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payouts')
    .select('*')
    .eq('program_year_id', programYearId)
    .eq('player_id', playerId)
    .order('paid_date')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(mapRepDuesPayout);
}

export async function getRepDuesPayout(payoutId: string): Promise<RepDuesPayout | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payouts')
    .select('*')
    .eq('id', payoutId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepDuesPayout(data) : null;
}

/** Refused because the amount exceeds what the family still has in credit. Carries the true
 *  ceiling so the caller can say so without asking the database twice. */
export class PayoutExceedsOwedError extends Error {
  constructor(public readonly owedBack: number) {
    super('PAYOUT_EXCEEDS_OWED');
    this.name = 'PayoutExceedsOwedError';
  }
}

/**
 * Refused because one of the ticked debts ALREADY has a payback pointing at it.
 *
 * ⚠⚠ THE UNIQUE KEY IS `(credit_id)` ALONE — a credit is settled ONCE, EVER (mig 281, and the
 * dictionary explains why: a per-payout key would let two payouts each claim the whole of one
 * credit). That was airtight while a link always covered a credit's WHOLE issued amount, which was
 * true until 2026-09-09: a payback may now settle the remainder a pre-281 payout left, so a credit
 * can carry a PARTIAL link, and the coach can afterwards undo the legacy payout that caused the
 * partial — which legitimately re-opens the rest of that credit and sends them back here.
 *
 * ⚠ WITHOUT THIS THE DATABASE ANSWERED, AND IT ANSWERED WITH A 500. The insert raised a raw 23505,
 * `withObservability` rethrew it, and the coach read "Could not record the payout" beside a ledger
 * entry that had already been correctly undone — a crash where the same route gives a real sentence
 * for every other refusal. **The money is safe either way; what was missing was the sentence.**
 *
 * ⚠ IT IS NOT A DEAD END, and the message has to say so: undoing the smaller payback and recording
 * ONE that covers the whole of what is owed reaches the same place with one link, which is exactly
 * what the constraint is asking for. Lifting the restriction properly means moving the key to
 * `(payout_id, credit_id)` and replacing it with a cumulative "links may not exceed the credit"
 * guard — a migration, and an owner's call, not something to slip in behind a bug fix.
 */
export class PaybackAlreadyLinkedError extends Error {
  constructor() {
    super('PAYBACK_ALREADY_LINKED');
    this.name = 'PaybackAlreadyLinkedError';
  }
}

/**
 * Hand a family their money back — the mirror of `recordRepDuesPayment`, and the same order for
 * the same reason: the LEDGER ENTRY FIRST (dated the day the money left), then the row that
 * points at it. A payout row with no entry would be money that left the books' sight; an entry
 * with no row is a visible, correctable overstatement.
 *
 * ⚠ THE CEILING IS THE FAMILY'S OWED-BACK MONEY, and it is computed here rather than trusted from
 * the client: credits issued (excluding `forgiven` — debt relief is never the family's money and
 * can never be paid out) minus what already went out. Paying out beyond it would invent a debt.
 *
 * Nothing about WHICH credit is settled is stored — `lib/dues-credits.ts` derives that on read,
 * which is also why paying out automatically puts the family's bills back up: those dollars are
 * settled in cash now, so they stop lowering installments.
 */
export interface RepDuesPayoutWrite {
  team: { id: string; orgId: string; name: string };
  /** The team's ledger, when the caller already resolved it. A bulk settlement writes many
   *  payouts against the SAME team, and looking the ledger up per cheque was one near-identical
   *  round trip per family. Omit it and this resolves the ledger itself, as the single-payout
   *  path does. */
  ledgerId?: string;
  programYearId: string;
  playerId: string;
  playerName: string;
  amount: number;
  paidDate: string;
  method: DuesPaymentMethod;
  note?: string | null;
  createdBy: string;
  /**
   * WHICH DEBTS THIS PAYBACK SETTLES (mig 281, owner ruling R5, 2026-09-07).
   *
   * ⚠⚠ THE PAY OUT SHEET ALWAYS SENDS THESE; THE SEASON SETTLEMENT NEVER DOES, and that asymmetry
   * is the ruling rather than an oversight. A settlement cheque covers a family's owed-back money
   * **and their share of the surplus, and a share is not a credit** — the settlement route says so
   * itself, so there would be nothing to point at.
   *
   * ⚠ OMITTED MEANS "NOT SAID", NEVER "NOTHING". A payout with no links reads back through the
   * documented assumption in `lib/coach-dues-actual.ts` (own money first, then oldest) — the same
   * fallback that carries the six pre-281 dev fixtures. Production had ZERO payouts when 281
   * shipped, which is why it shipped then.
   */
  creditLinks?: Array<{ creditId: string; amount: number }>;
  source?: 'recorded' | 'season_settlement';
}

/**
 * The write itself, shared by both doors that hand a family cash (the Pay out sheet and the
 * season settlement's per-row/bulk payouts): the LEDGER ENTRY FIRST, dated the day the money
 * left, then the row that points at it.
 *
 * ⚠ IT CHECKS NO CEILING — each caller owns its own, because they are genuinely different
 * questions: the drawer may hand back a family's CREDITS, while the settlement may also hand
 * over their share of the season's surplus, which is not a credit at all. What must never differ
 * is the WRITE, which is why it is one function: two copies of "entry, then row, then undo on
 * refusal" is how a payout ends up in the books with no money behind it.
 */
export async function writeRepDuesPayout(opts: RepDuesPayoutWrite): Promise<RepDuesPayout> {
  const ledgerId = opts.ledgerId
    ?? (await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id)).id;
  const entry = await createEntry(
    ledgerId,
    {
      entryDate: opts.paidDate,
      description: `Dues credit paid out — ${opts.playerName}`,
      amount: opts.amount,
      entryType: 'expense',
      status: 'posted',
      category: 'Player dues',
      paymentMethod: opts.method,
      notes: opts.note ?? null,
    },
    opts.createdBy,
  );

  const { data, error } = await supabaseAdmin
    .from('rep_dues_payouts')
    .insert({
      program_year_id: opts.programYearId,
      player_id: opts.playerId,
      org_id: opts.team.orgId,
      team_id: opts.team.id,
      amount: Math.round(opts.amount * 100) / 100,
      paid_date: opts.paidDate,
      method: opts.method,
      note: opts.note?.trim() || null,
      accounting_entry_id: entry.id,
      source: opts.source ?? 'recorded',
      created_by: opts.createdBy,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRepDuesPayout(data);
}

/**
 * How much of each credit earlier paybacks have already settled (mig 281).
 *
 * ⚠ SEASON-SCOPED, KEYED BY CREDIT. Returns only credits something points at — a credit missing
 * from the map has had nothing linked to it, which is NOT the same as having had nothing paid back:
 * a pre-281 payout settled something and says nothing about what. Readers that care about the
 * difference must ask `rep_dues_payouts` too.
 */
export async function getRepDuesPaidBackByCredit(programYearId: string): Promise<Map<string, number>> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_payout_credits')
    .select('credit_id, amount, rep_dues_payouts!inner(program_year_id)')
    .eq('rep_dues_payouts.program_year_id', programYearId);
  if (error) throw error;
  const out = new Map<string, number>();
  for (const r of (data ?? []) as Array<{ credit_id: string; amount: number }>) {
    out.set(r.credit_id, Math.round(((out.get(r.credit_id) ?? 0) + Number(r.amount)) * 100) / 100);
  }
  return out;
}

export async function recordRepDuesPayout(opts: RepDuesPayoutWrite): Promise<{ payout: RepDuesPayout }> {
  const [credits, existingPayouts] = await Promise.all([
    getRepDuesCreditsForPlayer(opts.programYearId, opts.playerId),
    getRepDuesPayoutsForPlayer(opts.programYearId, opts.playerId),
  ]);

  const owedBackCeiling = payoutCeiling(credits, existingPayouts);
  if (Math.round(opts.amount * 100) > Math.round(owedBackCeiling * 100)) {
    // Carry the ceiling ON the error — the route needs it for the message, and re-fetching the
    // same two queries to recompute a number this scope already holds is pure waste.
    throw new PayoutExceedsOwedError(owedBackCeiling);
  }

  const payout = await writeRepDuesPayout(opts);

  /* ⚠⚠ THE LINKS GO IN BEFORE THE RE-CHECK, DELIBERATELY (mig 281). The re-check below can decide
     this payout lost a race and undo itself — and `rep_dues_payout_credits.payout_id` cascades, so
     writing the links first means the undo takes them with it. Writing them AFTER would leave a
     window where a payout that is about to be deleted has no links, and a reader in that window
     would fall back to the pre-281 assumption for a row that does say what it settled. */
  if (opts.creditLinks?.length) {
    const { error: linkErr } = await supabaseAdmin
      .from('rep_dues_payout_credits')
      .insert(opts.creditLinks.map(l => ({
        payout_id: payout.id,
        credit_id: l.creditId,
        amount: l.amount,
        org_id: opts.team.orgId,
        team_id: opts.team.id,
      })));
    /* ⚠ A FAILED LINK UNDOES THE CASH. A payout whose links did not land is exactly the state
       migration 281 exists to abolish — it would read back through the assumption while the coach
       believes they recorded a fact. Undo and refuse rather than keep the money movement. */
    if (linkErr) {
      await removeRepDuesPayout(payout, opts.team);
      /* ⚠ THE ONE FAILURE THAT IS A COACH'S TO FIX, NOT A CRASH. 23505 here is the `(credit_id)`
         key: something already points at one of these debts. Everything else is a real fault and
         still rethrows — see `PaybackAlreadyLinkedError` for why this became reachable. */
      if ((linkErr as { code?: string }).code === '23505') throw new PaybackAlreadyLinkedError();
      throw linkErr;
    }
  }

  // ⚠ RE-CHECK AGAINST THE TRUE POST-WRITE STATE — the ceiling above was read before this insert,
  // and two concurrent Pay out clicks would each have passed it against the same stale snapshot,
  // between them handing a family more cash than the team owes. This is the same lesson the
  // payment path learned in the 2026-08-13 review (`reconcileOverpaymentCredits` reconciles to
  // the true state rather than trusting a pre-write read); the payout path is irreversible cash,
  // so it gets the same treatment. The loser of the race undoes ITSELF: void the entry, delete
  // the row, refuse — leaving the winner's payout and the books intact.
  /* ⚠⚠ THE CREDITS ARE RE-READ TOO, NOT REUSED FROM ABOVE (`/review`, concurrency lens,
     2026-08-27). This re-read only `allPayouts` and recomputed the ceiling from the `credits`
     array captured before the insert — so it saw a concurrent PAYOUT and was blind to a concurrent
     CREDIT SHRINK. The payout reads $500 of credit; a credit shrinks to $200 in the gap; the
     payout's insert lands; this check compares it against the stale $500 and waves it through. The
     family is handed cash the team no longer says it owes.

     ⚠⚠ THIS IS NOT A P4 BUG, AND SAYING SO WAS MY FIRST MISTAKE ABOUT IT. I recorded it as "newly
     reachable because a fronted payment can now be undone" — it is not. Every path that shrinks a
     credit is ALREADY ON PROD and has been since the Payables Rebuild shipped: undoing a payment on
     an out-of-pocket cost, deleting one outright, editing its schedule down, and the dues panel's
     own credit PATCH and DELETE. This window is open in production today. P4 neither introduces nor
     widens it; it is simply the change that went looking. Verified against `origin/master`, not
     assumed — the code there is byte-identical to what this replaced. */
  const [allPayouts, liveCredits] = await Promise.all([
    getRepDuesPayoutsForPlayer(opts.programYearId, opts.playerId),
    getRepDuesCreditsForPlayer(opts.programYearId, opts.playerId),
  ]);
  const trueCeiling = payoutCeiling(liveCredits, []);
  if (amountsTotal(allPayouts) > trueCeiling + 0.005) {
    await removeRepDuesPayout(payout, opts.team);
    throw new PayoutExceedsOwedError(payoutCeiling(liveCredits, allPayouts.filter(p => p.id !== payout.id)));
  }

  // Bills go back up: the paid-out dollars stop covering installments, so the paid_at projection
  // (cash-only) is unaffected — but a credit-covered row may now be open again, and every reader
  // re-derives on its next read. Nothing to stamp here; that is the point of deriving.
  return { payout };
}

/**
 * Remove a payout: VOID its ledger entry first (soft-void — the books only ever grow), then
 * delete the row. Exactly the shape of `removeRepDuesPayment`, and the undo it gives: the money
 * goes back to being owed, and the family's bills drop again on the next read.
 */
export async function removeRepDuesPayout(
  payout: RepDuesPayout,
  team: { id: string; orgId: string; name: string },
): Promise<void> {
  if (payout.accountingEntryId) {
    const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
    await voidEntry(payout.accountingEntryId, ledger.id);
  }
  const { error } = await supabaseAdmin
    .from('rep_dues_payouts')
    .delete()
    .eq('id', payout.id);
  if (error) throw error;
}

/**
 * THE automatic overpayment credit, made symmetric (owner ruling 5 + review 2026-08-13 Criticals
 * 1–2): whenever money-received and the schedule total change relative to each other, the
 * `overpayment`-type credits are reconciled to `max(0, paymentsTotal − scheduleTotal)` —
 * created/topped-up when dues drop below what a family sent, SHRUNK OR REMOVED when dues rise
 * back past it (a stale credit is a dollar subtracted twice: it labels money already inside
 * paymentsTotal). Manual, fundraiser and contribution credits are the owner's "credits stay
 * credits" ruling and are never adjusted — the planner selects by TYPE and touches nothing else.
 *
 * ⚠ EVERY overpayment credit counts, HOWEVER BORN (QA §123 Phase A1). This used to select
 * `payment_id IS NOT NULL` — but the credits it writes on a schedule change are deliberately
 * standalone (`payment_id: null`), so it could not see its own work: lowering a paid-up family's
 * total twice stacked a second credit on the first, and restoring the total left the stale credit
 * standing. The whole decision now lives in `planOverpaymentReconcile` (lib/dues-payments.ts),
 * pure and unit-tested; this function only fetches the full set and executes the plan. A
 * payment-linked credit keeps its link (its payment's DB CASCADE still removes it); a
 * schedule-change credit stays standalone and manually deletable.
 *
 * Every path that moves either side calls this: recording a payment, removing one, the bulk
 * dues re-run, and the per-player schedule edit.
 */
export async function reconcileOverpaymentCredits(opts: {
  programYearId: string;
  playerId: string;
  scheduleTotal: number;
  paymentsTotal: number;
  creditDate: string;
  createdBy: string | null;
  /** The payment a NEWLY created credit rides (record-time); null on schedule-change/delete
   *  reconciles — those credits are standalone and manually deletable. */
  paymentId?: string | null;
}): Promise<{ created: number; reduced: number }> {
  const { data: creditRows, error } = await supabaseAdmin
    .from('rep_dues_credits')
    .select('id, amount, credit_type, payment_id, description')
    .eq('program_year_id', opts.programYearId)
    .eq('player_id', opts.playerId)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const plan = planOverpaymentReconcile(
    (creditRows ?? []).map((c: any) => ({
      id: c.id as string,
      amount: Number(c.amount),
      creditType: c.credit_type as string,
      // The engine's own standalone row — the only kind a top-up may land on. A coach-typed
      // overpayment credit shares the shape but not the description, and is never written into.
      consolidatable: c.payment_id == null && c.description === SCHEDULE_CHANGE_CREDIT_DESCRIPTION,
    })),
    opts.paymentsTotal,
    opts.scheduleTotal,
    // Consolidate on the schedule-change path only: a record-time credit rides its payment.
    { consolidate: !opts.paymentId },
  );

  /* ⚠ HOISTED so BOTH write branches can reach it (review 2026-09-07): the fold branch below
     needs the same zero-rows-matched recovery the grow branch has always had. */
  const insertCredit = async (amount: number) => {
    const { error: cErr } = await supabaseAdmin
      .from('rep_dues_credits')
      .insert({
        program_year_id: opts.programYearId,
        player_id: opts.playerId,
        amount,
        description: opts.paymentId ? 'Overpayment' : SCHEDULE_CHANGE_CREDIT_DESCRIPTION,
        credit_type: 'overpayment',
        credit_date: opts.creditDate,
        payment_id: opts.paymentId ?? null,
        created_by: opts.createdBy,
      });
    if (cErr) throw cErr;
  };

  if (plan.create > 0.005) {
    // The grow path is also the MERGE path: duplicate engine rows (a race, or history) fold
    // into the host, so the one-row rule is enforced here rather than assumed (review 2026-09-01).
    for (const id of plan.remove) {
      const { error: dErr } = await supabaseAdmin.from('rep_dues_credits').delete().eq('id', id);
      if (dErr) throw dErr;
    }
    if (plan.topUp) {
      // ONE row per season (owner, 2026-09-01): the later lower raises the existing engine row.
      // credit_date moves to the day it last changed — internal ordering only; the drawer shows
      // this row as "Follows the schedule" with no date, because a running total has no single day.
      // ⚠ Zero rows matched is SUCCESS to PostgREST (review 2026-09-01): if a concurrent
      // reconcile deleted the host between our read and this write, the select() comes back
      // empty and we fall through to inserting the intended consolidated amount — the raced
      // window heals in this call instead of waiting for the next one.
      const { data: updated, error: uErr } = await supabaseAdmin
        .from('rep_dues_credits')
        .update({ amount: plan.topUp.newAmount, credit_date: opts.creditDate })
        .eq('id', plan.topUp.id)
        .eq('player_id', opts.playerId)
        .eq('program_year_id', opts.programYearId)
        .select('id');
      if (uErr) throw uErr;
      if (!updated || updated.length === 0) await insertCredit(plan.topUp.newAmount);
    } else {
      await insertCredit(plan.create);
    }
    return { created: plan.create, reduced: 0 };
  }

  /* ⚠⚠ A PLAN WITH NO DOLLARS IN IT STILL HAS WORK (QA §148, 2026-09-06). This branch used to be
     gated on `reduced` alone, so the only pass that ever consolidated a player's engine rows was
     the one that CREATED a credit. A family already carrying two rows therefore kept them through
     every reduction and every no-op — Avery's $58.33 + $491.67 survived nine days and every
     reconcile in them. The fold now runs on its own, which is what heals rows written before the
     one-row rule existed. */
  if (plan.reduced > 0.005 || plan.topUp || plan.remove.length > 0 || plan.trim) {
    for (const id of plan.remove) {
      const { error: dErr } = await supabaseAdmin.from('rep_dues_credits').delete().eq('id', id);
      if (dErr) throw dErr;
    }
    if (plan.topUp) {
      /* The fold: the survivors' dollars land on the newest engine row, scoped to player + season
         like every other coach-money write (check-then-act). ⚠ `credit_date` is deliberately NOT
         restamped here, unlike the grow path above: no dollars entered or left the season, so a
         repair has no day of its own to claim. The drawer shows this row as "Follows the schedule"
         with no date either way; the host is already the newest, so ordering does not move. */
      /* ⚠⚠ ZERO ROWS MATCHED IS SUCCESS TO POSTGREST, AND HERE IT WOULD LOSE MONEY (review
         2026-09-07, High). The siblings were just deleted above; if a concurrent reconcile removed
         the host between our read and this write, an unchecked update lands on nothing and the
         family's whole overpayment credit is gone until some later pass recreates it — the books
         understate what they are owed in the meantime, and a payout-floor check in that window
         reads a credit that no longer exists. Same recovery the grow branch has carried since
         2026-09-01: read back what matched, and if nothing did, insert the folded total. */
      const { data: folded, error: uErr } = await supabaseAdmin
        .from('rep_dues_credits')
        .update({ amount: plan.topUp.newAmount })
        .eq('id', plan.topUp.id)
        .eq('player_id', opts.playerId)
        .eq('program_year_id', opts.programYearId)
        .select('id');
      if (uErr) throw uErr;
      if (!folded || folded.length === 0) await insertCredit(plan.topUp.newAmount);
    }
    /* ⚠ NOT `else` (review 2026-09-07): a plan can carry a fold AND a trim on a different row —
       a coach-typed overpayment credit trimmed above two legacy engine rows. Both are writes. */
    if (plan.trim) {
      const { error: uErr } = await supabaseAdmin
        .from('rep_dues_credits')
        .update({ amount: plan.trim.amount })
        .eq('id', plan.trim.id);
      if (uErr) throw uErr;
    }
    return { created: 0, reduced: plan.reduced };
  }

  return { created: 0, reduced: 0 };
}

/**
 * Remove a payment: VOID its ledger entry first (soft-void — the books only ever grow), then
 * delete the row (the auto-overpayment credit goes with it via DB CASCADE), then re-project.
 * The migrated backfill rows delete the same way — their adopted entry is voided like any other,
 * which IS the undo the old mark-paid flow never had.
 */
/**
 * @returns whether THIS call is the one that removed the row.
 *
 * ⚠ THE DELETE IS THE ONLY ATOMIC POINT, so it is the only honest claim. Two requests racing to
 * correct the same receipt both read it, both reach here, and Postgres hands the row to exactly
 * one of them — the loser deletes nothing. The delete door ignores the answer (removing an
 * already-removed payment is a fine no-op); the CORRECTION door must not, or the loser would
 * cheerfully record a replacement for a receipt it never removed, leaving two payments and two
 * ledger entries where the coach meant one (/review 2026-08-14, High).
 */
export async function removeRepDuesPayment(
  payment: RepDuesPayment,
  team: { id: string; orgId: string; name: string },
): Promise<boolean> {
  if (payment.accountingEntryId) {
    const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
    await voidEntry(payment.accountingEntryId, ledger.id);
  }
  const { data: deleted, error } = await supabaseAdmin
    .from('rep_dues_payments')
    .delete()
    .eq('id', payment.id)
    .select('id');
  if (error) throw error;
  const removedByUs = (deleted ?? []).length > 0;
  await syncDuesPaidProjection(payment.programYearId, payment.playerId);
  // Removing money can leave OTHER payments' credits stale (overshoot recorded, then an earlier
  // payment deleted → the excess shrank or vanished). Reconcile to the true remaining state.
  const schedule = await getRepPlayerDuesSchedule(payment.playerId, payment.programYearId);
  if (schedule) {
    const remaining = await getRepDuesPaymentsForPlayer(payment.programYearId, payment.playerId);
    await reconcileOverpaymentCredits({
      programYearId: payment.programYearId,
      playerId: payment.playerId,
      scheduleTotal: schedule.totalAmount,
      paymentsTotal: Math.round(remaining.reduce((s, p) => s + Math.round(p.amount * 100), 0)) / 100,
      creditDate: payment.receivedDate,
      createdBy: null,
      paymentId: null,
    });
  }
  return removedByUs;
}

// Team Expenses

function mapRepTeamExpense(r: any): RepTeamExpense {
  return {
    id: r.id,
    programYearId: r.program_year_id,
    teamId: r.team_id,
    orgId: r.org_id,
    expenseType: r.expense_type,
    description: r.description,
    category: r.category ?? null,
    budgetItemId: r.budget_item_id ?? null,
    budgetCategoryId: r.budget_category_id ?? null,
    amount: Number(r.amount),
    eventId: r.event_id ?? null,
    notes: r.notes ?? null,
    paymentMethod: r.payment_method ?? null,
    payeeId: r.payee_id ?? null,
    payeePayer: r.payee_payer ?? null,
    // The payee's name as it reads NOW — present when the read embedded it (`REP_EXPENSE_SELECT`).
    payeeName: r.payee?.name ?? null,
    paidByPlayerId: r.paid_by_player_id ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * A team expense with its payee's CURRENT name (Ledger Parity D9b, 2026-10-02). `payee_payer` holds the
 * name as it was typed when the bill was entered, so a rename or a merge (which repoints `payee_id`, never
 * the text) left every screen printing the old spelling — and a bill pointing at a payee with no typed name
 * beside it showed an empty Payee. Read the name by the id; `expensePayeeName` falls back to the text only
 * for a payee that was never chosen from the list.
 * ⚠ OPT-IN (`withPayeeName`): only the read that feeds the screens printing a payee (the Ledger panel's
 * `GET …/expenses`) pays for the join; the register, the summary and the settlement never print one.
 */
const REP_EXPENSE_WITH_PAYEE = '*, payee:org_payees(name)';

export async function getRepTeamExpenses(
  programYearId: string,
  opts: { withPayeeName?: boolean } = {},
): Promise<RepTeamExpense[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_expenses')
    .select(opts.withPayeeName ? REP_EXPENSE_WITH_PAYEE : '*')
    .eq('program_year_id', programYearId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamExpense);
}

/* ── A commitment holds many payments (Payables Rebuild P1, mig 255) ──────────────────────────
   The PLAN and WHAT HAPPENED, read separately and combined by `commitmentStanding()`. These are
   the only readers of the two new tables; nothing else queries them directly, because the whole
   point is that `lib/payable-standing.ts` owns the one answer to "is it paid?".

   ⚠ THESE ARE BULK READS, KEYED BY PROGRAM YEAR, NOT PER-COMMITMENT. Every surface that shows
   money going out shows a LIST of it — the payment schedule, the register, Budget vs. Actual, the
   exports — so a per-row fetch here would be one query per commitment on a screen that already
   loads fifty of them. */

/* The ONE snake_case→camelCase mapping per table, shared by the per-season readers below and the
   per-commitment read the write paths use — a renamed column changes one mapper, not three copies
   (`/simplify`, reuse lens, 2026-08-20). */
function mapPayableInstallmentRow(r: any): PayableInstallment {
  return {
    id: r.id,
    expenseId: r.expense_id,
    installmentNumber: r.installment_number,
    amount: Number(r.amount),
    dueDate: r.due_date,
  };
}
const PAYABLE_INSTALLMENT_COLUMNS = 'id, expense_id, installment_number, amount, due_date';

function mapPayablePaymentRow(r: any): PayablePayment {
  return {
    id: r.id,
    expenseId: r.expense_id,
    installmentId: r.installment_id ?? null,
    amount: Number(r.amount),
    paidDate: r.paid_date,
    method: r.method ?? null,
    note: r.note ?? null,
    accountingEntryId: r.accounting_entry_id ?? null,
    paidByPlayerId: r.paid_by_player_id ?? null,
  };
}
const PAYABLE_PAYMENT_COLUMNS = 'id, expense_id, installment_id, amount, paid_date, method, note, accounting_entry_id, paid_by_player_id';

/** Every installment for a season, grouped by commitment, each list already in due-date order. */
export async function getPayableInstallmentsByExpense(
  programYearId: string,
): Promise<Record<string, PayableInstallment[]>> {
  const { data, error } = await supabaseAdmin
    .from('rep_payable_installments')
    .select(PAYABLE_INSTALLMENT_COLUMNS)
    .eq('program_year_id', programYearId)
    .order('due_date', { ascending: true })
    .order('installment_number', { ascending: true });
  if (error) throw error;
  const out: Record<string, PayableInstallment[]> = {};
  for (const r of data ?? []) {
    (out[r.expense_id] ??= []).push(mapPayableInstallmentRow(r));
  }
  return out;
}

/** Every recorded payment for a season, grouped by commitment, oldest first. */
export async function getPayablePaymentsByExpense(
  programYearId: string,
): Promise<Record<string, PayablePayment[]>> {
  const { data, error } = await supabaseAdmin
    .from('rep_payable_payments')
    .select(PAYABLE_PAYMENT_COLUMNS)
    .eq('program_year_id', programYearId)
    .order('paid_date', { ascending: true });
  if (error) throw error;
  const out: Record<string, PayablePayment[]> = {};
  for (const r of data ?? []) {
    (out[r.expense_id] ??= []).push(mapPayablePaymentRow(r));
  }
  return out;
}

/**
 * Where every commitment in a season stands — the shape almost every caller actually wants.
 *
 * ⚠ A commitment with no installments cannot happen (R1: migration 255 backfilled one for every
 * existing record, and every write path creates at least one). If one ever does, this returns an
 * empty standing rather than throwing — a money screen that 500s is worse than a money screen
 * showing a zero somebody can report.
 */
export async function getCommitmentStandings(
  programYearId: string,
): Promise<Record<string, CommitmentStanding>> {
  const [installments, payments] = await Promise.all([
    getPayableInstallmentsByExpense(programYearId),
    getPayablePaymentsByExpense(programYearId),
  ]);
  const out: Record<string, CommitmentStanding> = {};
  const ids = new Set([...Object.keys(installments), ...Object.keys(payments)]);
  for (const expenseId of ids) {
    out[expenseId] = commitmentStanding(installments[expenseId] ?? [], payments[expenseId] ?? []);
  }
  return out;
}

/* ── Writing the plan and the payments DIRECTLY (Payables Rebuild P2) ──────────────────────────
   The transitional bridge that made these tables say whatever the legacy deposit/balance columns
   said is GONE. `Record a payment` writes `rep_payable_payments` itself, so the two tables are the
   source of truth — and a one-way copier pointed the other way would have overwritten real payments
   with a deposit-shaped fiction on the next ordinary save, which is why the bridge had to die in
   the same change that made payments real.

   ⚠ NOTHING WRITES the deposit, balance or expense paid columns OR THE THREE ENTRY-ID COLUMNS ANY
   MORE. They survive, stale, only so P1's "the books did not move" comparison stays falsifiable on
   prod; dropping them is a later migration and a separate decision (migration 255's own note). The
   one legacy column still written is `amount` — kept equal to the SUM of the installments (R2:
   derived, never separately typed), because the commitment row is what the screens list. */

/**
 * A refusal whose sentence is written FOR THE COACH, with the HTTP status it should travel as.
 * Routes show `message` as-is; anything else that throws is a real error and stays a 500.
 */
export class MoneyEditRefusal extends Error {
  constructor(message: string, readonly status: 400 | 409) {
    super(message);
    this.name = 'MoneyEditRefusal';
  }
}

/** A commitment's stored records, with the row-level fields only the WRITE paths need. */
interface StoredPayablePayment extends PayablePayment {
  /** 'manual' | 'legacy_*' | 'migration_255*' — which door wrote it. Decides which description a
   *  pre-mig-236 payment's ledger entry was posted under. */
  source: string | null;
  /** The number of the piece it is recorded against, resolved from `installmentId`. */
  installmentNumber: number | null;
}

async function getCommitmentRecords(expenseId: string): Promise<{
  installments: PayableInstallment[];
  payments: StoredPayablePayment[];
}> {
  const [instRes, payRes] = await Promise.all([
    supabaseAdmin.from('rep_payable_installments')
      .select(PAYABLE_INSTALLMENT_COLUMNS)
      .eq('expense_id', expenseId)
      .order('due_date', { ascending: true })
      .order('installment_number', { ascending: true }),
    supabaseAdmin.from('rep_payable_payments')
      .select(`${PAYABLE_PAYMENT_COLUMNS}, source`)
      .eq('expense_id', expenseId)
      .order('paid_date', { ascending: true }),
  ]);
  if (instRes.error) throw instRes.error;
  if (payRes.error) throw payRes.error;
  const installments = (instRes.data ?? []).map(mapPayableInstallmentRow);
  const numberById = new Map(installments.map(i => [i.id, i.installmentNumber]));
  const payments: StoredPayablePayment[] = (payRes.data ?? []).map((r: any) => ({
    ...mapPayablePaymentRow(r),
    source: r.source ?? null,
    installmentNumber: r.installment_id ? (numberById.get(r.installment_id) ?? null) : null,
  }));
  return { installments, payments };
}

/**
 * Where ONE commitment stands — the single-record twin of `getCommitmentStandings`.
 *
 * ⚠ It reads the same rows the WRITE paths read (`getCommitmentRecords`), not the program-year
 * rollup, because a caller that is about to write needs this commitment as it is right now rather
 * than as a season-wide snapshot said it was. Added for P4's scoped installment edits, which have
 * to answer "which pieces does this reach?" from live records before proposing a plan.
 */
export async function getCommitmentStandingFor(expenseId: string): Promise<CommitmentStanding> {
  const { installments, payments } = await getCommitmentRecords(expenseId);
  return commitmentStanding(installments, payments);
}

/**
 * Find the posted ledger entry for a payment recorded BEFORE mig 236 stored the link.
 *
 * Matches on the descriptions the old doors could have posted with (`legacyEntryDescriptionsForPayment`)
 * plus the amount. Returns null when nothing matches — already void, or never posted — and THROWS
 * when more than one matches, because picking arbitrarily between two identical entries leaves the
 * books wrong by the same amount somewhere else. The sentence is written for the coach.
 */
async function matchLegacyEntryForPayment(
  expense: Pick<RepTeamExpense, 'expenseType' | 'description'>,
  payment: Pick<StoredPayablePayment, 'amount' | 'source' | 'installmentNumber'>,
  ledgerId: string,
): Promise<string | null> {
  const candidates = legacyEntryDescriptionsForPayment({
    expenseType: expense.expenseType,
    description: expense.description,
    source: payment.source,
    installmentNumber: payment.installmentNumber,
  });
  const { data, error } = await supabaseAdmin
    .from('accounting_entries')
    .select('id')
    .eq('ledger_id', ledgerId)
    .eq('entry_type', 'expense')
    .in('description', candidates)
    .eq('amount', payment.amount)
    .neq('status', 'void');
  if (error) throw error;
  const hits = data ?? [];
  if (hits.length > 1) {
    throw new MoneyEditRefusal(
      'This was paid before we started recording which ledger entry it created, and more than one '
      + 'entry matches it exactly. Void the right one in the club ledger first, then try again.',
      409,
    );
  }
  return hits.length === 1 ? (hits[0].id as string) : null;
}

/**
 * Patch the reimbursement credit an out-of-pocket cost carries — the ONE writer for that row.
 *
 * ⚠ AN ABSOLUTE VALUE, so a retry after any failure converges instead of compounding — the same
 * rule every money write in this area follows (owner ruling 2026-08-16). Callers pass what should
 * now be TRUE (`amount` = the payments' new total, a new `credit_date`, a renamed `description`);
 * this writes it and refuses honestly.
 * ⚠⚠ A ZERO-ROW UPDATE IS A REFUSAL, NOT A SUCCESS (/review, 2026-08-16, Critical — carried over
 * from the edit path). Postgres does not error when an UPDATE matches nothing, and a cost that says
 * a family paid it with no credit behind it means that family is silently owed the wrong amount.
 * The refusal sentence lives HERE and nowhere else — it had three hand-typed copies before
 * (`/simplify`, 2026-08-20).
 */
async function patchReimbursementCredit(expenseId: string, patch: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_credits')
    .update(patch)
    .eq('expense_id', expenseId)
    .eq('credit_type', 'reimbursement')
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new MoneyEditRefusal(
      'This cost says a family paid it, but the credit the team owed them is missing — so changing '
      + 'it would leave that family owed the wrong amount. Delete this and enter it again.',
      409,
    );
  }
}

/**
 * ⚠⚠ THE PAID-OUT FLOOR — refuse to shrink a credit the team has ALREADY handed back in cash.
 *
 * A `reimbursement` credit is payable out like any other (`payoutCeiling` excludes only
 * `forgiven`). Lower one below what has already gone out of the door and the arithmetic does NOT
 * go negative — it goes SILENT: `applyCreditsToBills` clamps with `Math.min(paidOut, issued)`, so
 * `owedBack` and the ceiling both floor at zero and the team is simply out the money with nothing
 * on any screen saying so.
 *
 * Found while drawing P4's gate, and it is REACHABLE ON THE PRE-P4 WHOLE-COST MECHANISM TODAY —
 * undo the payment on an out-of-pocket cost whose credit was paid out. That is why the guard sits
 * in the shared reconciler rather than on the new path only: one arithmetic, both doors.
 *
 * The test is exact even though payouts are not linked to individual credits: after this change,
 * would the household's remaining NON-FORGIVEN credits still cover everything already paid out?
 *
 * @param newCentsByPlayer what each named household's reimbursement credit is about to become
 *   (0 = the credit is about to be removed).
 */
async function assertPayoutsStillCovered(
  programYearId: string,
  expenseId: string,
  newCentsByPlayer: ReadonlyMap<string, number>,
): Promise<void> {
  if (newCentsByPlayer.size === 0) return;
  const playerIds = [...newCentsByPlayer.keys()];

  /* ⚠ THE NAMES ARE NOT FETCHED HERE, and that is deliberate rather than an omission: they are used
     ONLY in the refusal sentence at the bottom, which is the rare path. This guard fires on every
     undo and every schedule edit that touches a fronted payment, and the overwhelmingly common
     answer is "nothing has been paid out to this household" — a roster read on the way to that
     answer is a round trip bought and thrown away every time (`/simplify`, efficiency lens). */
  const [creditRes, payoutRes] = await Promise.all([
    supabaseAdmin.from('rep_dues_credits')
      .select('player_id, amount, credit_type, expense_id')
      .eq('program_year_id', programYearId).in('player_id', playerIds),
    supabaseAdmin.from('rep_dues_payouts')
      .select('player_id, amount')
      .eq('program_year_id', programYearId).in('player_id', playerIds),
  ]);
  if (creditRes.error) throw creditRes.error;
  /* ⚠ A MISSING PAYOUTS TABLE IS NOT A PASS. If this read fails we cannot answer the question, and
     answering it wrongly is exactly the silent loss the guard exists to stop. */
  if (payoutRes.error) throw payoutRes.error;

  const cents = (n: unknown) => Math.round(Number(n) * 100);
  /* ⚠ `totalsByPlayer` (lib/dues-credits), NEVER a reduce written here — it is the one per-player
     money sum for credits AND payouts, and `tests/unit/dues-definition-guard.test.ts` fails the
     build on a hand-rolled one. It caught the first draft of this function; five hand-copied
     versions of that loop preceded the helper. Dollars in, dollars out — converted back to cents
     for the comparison below, which is exact because the helper summed in cents. */
  const paidOutByPlayer = totalsByPlayer(
    (payoutRes.data ?? []).map(p => ({ playerId: p.player_id as string, amount: Number(p.amount) })));
  if (paidOutByPlayer.size === 0) return; // nothing has left in cash — nothing to protect

  /* Everything the household is issued EXCEPT this cost's own reimbursement credit, which the
     caller is about to replace with a known figure. Forgiveness is excluded for the reason the
     whole model rests on: it is debt relief the team GAVE, never money it HOLDS. */
  const otherCreditsByPlayer = totalsByPlayer((creditRes.data ?? [])
    .filter(c => c.credit_type !== 'forgiven')
    .filter(c => !(c.credit_type === 'reimbursement' && c.expense_id === expenseId))
    .map(c => ({ playerId: c.player_id as string, amount: Number(c.amount) })));

  for (const [playerId, newCents] of newCentsByPlayer) {
    const paidOut = cents(paidOutByPlayer.get(playerId) ?? 0);
    if (paidOut === 0) continue;
    const after = cents(otherCreditsByPlayer.get(playerId) ?? 0) + newCents;
    if (after >= paidOut) continue;

    // Only now is a name needed — one read, on the path that is about to refuse anyway.
    const { data: named } = await supabaseAdmin
      .from('rep_roster_players')
      .select('player_first_name, player_last_name').eq('id', playerId).maybeSingle();
    const who = named
      ? [named.player_first_name, named.player_last_name].filter(Boolean).join(' ') || 'that player'
      : 'that player';
    const money = (c: number) => `$${(c / 100).toFixed(2)}`;
    throw new MoneyEditRefusal(
      `${money(paidOut)} of ${possessive(who)} credit has already been handed back in cash. This change would `
      + 'take away a credit the team has already paid out. Undo that payout first, then try this again.',
      409,
    );
  }
}

/**
 * What each household's reimbursement credit on this cost SHOULD say, given a set of payments —
 * the one grouping rule, so the pre-flight below and the reconciler cannot answer differently.
 *
 * Returns cents, keyed by player id. A payment the team paid contributes to nobody.
 */
function reimbursementTotalsByPlayer(
  expensePaidByPlayerId: string | null | undefined,
  payments: readonly { amount: number; paidDate?: string; paidByPlayerId?: string | null }[],
): Map<string, { cents: number; earliestDate: string | null }> {
  /* ⚠ `totalsByPlayer` (lib/dues-credits) DOES THE MONEY HALF — the one per-player sum, guarded by
     `tests/unit/dues-definition-guard.test.ts`. Five hand-copied versions of that loop preceded the
     helper; this file is not adding a sixth. Only the earliest-day part is local, because dates are
     not money and the helper has no opinion about them. */
  const owned = payments
    .map(p => ({ payer: effectivePayerId(p, expensePaidByPlayerId), p }))
    .filter((x): x is { payer: string; p: typeof x.p } => x.payer !== null);

  const dollars = totalsByPlayer(owned.map(x => ({ playerId: x.payer, amount: x.p.amount })));
  const out = new Map<string, { cents: number; earliestDate: string | null }>();
  for (const { payer, p } of owned) {
    const day = p.paidDate ? String(p.paidDate) : null;
    const at = out.get(payer);
    if (!at) {
      out.set(payer, { cents: Math.round((dollars.get(payer) ?? 0) * 100), earliestDate: day });
      continue;
    }
    if (day && (!at.earliestDate || day < at.earliestDate)) at.earliestDate = day;
  }
  return out;
}

/**
 * Which households' credits this change would LOWER, and to what — the input the payout floor needs.
 *
 * ⚠ SHARED BY THE PRE-FLIGHT AND THE RECONCILER, because they must answer it identically. Written
 * twice, one could gain a `<=` the other never got, and the guard would then refuse in one path and
 * wave the same change through in the other.
 */
function fallingCreditsAgainst(
  existing: readonly { player_id: string; amount: number | string }[],
  want: ReadonlyMap<string, { cents: number }>,
): Map<string, number> {
  const falling = new Map<string, number>();
  for (const row of existing) {
    const next = want.get(row.player_id)?.cents ?? 0;
    if (next < Math.round(Number(row.amount) * 100)) falling.set(row.player_id, next);
  }
  return falling;
}

/**
 * ⚠⚠ THE FLOOR, CHECKED BEFORE THE FIRST WRITE — the pre-flight twin of the check inside the
 * reconciler.
 *
 * The reconciler runs AFTER its caller has already written (a payment deleted, a schedule
 * restated), because it must read live rows. That is right for the arithmetic and wrong for a
 * refusal: refusing there would leave the payment gone and the family still credited for it —
 * a household holding a credit for money nobody paid. So a caller whose write can LOWER a credit
 * asks first, from the state it is about to create, and refuses before touching anything.
 */
async function assertReimbursementFloor(
  expense: Pick<RepTeamExpense, 'id' | 'programYearId' | 'paidByPlayerId'>,
  paymentsAfter: readonly { amount: number; paidByPlayerId?: string | null }[],
): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('rep_dues_credits').select('player_id, amount')
    .eq('expense_id', expense.id).eq('credit_type', 'reimbursement');
  if (error) throw error;
  if (!data || data.length === 0) return; // nothing exists to be lowered

  await assertPayoutsStillCovered(
    expense.programYearId, expense.id,
    fallingCreditsAgainst(data, reimbursementTotalsByPlayer(expense.paidByPlayerId, paymentsAfter)));
}

/**
 * ⚠⚠ THE CREDIT SET FOR ONE COST, RECONCILED AGAINST ITS PAYMENTS — one `reimbursement` credit per
 * (cost, household), each holding the sum of that household's payments on it.
 *
 * ⚠ THIS REPLACED A SINGLE-CREDIT RESTATE, AND THE GENERALIZATION WAS MANDATORY RATHER THAN TIDY
 * (money centralization P4, mig 267). Before P4 a cost was fronted by exactly one family or by
 * nobody, so this read one credit with `.maybeSingle()` and set it to the sum of EVERY payment on
 * the expense. The moment a cost can carry payments from two households that call throws and the
 * pre-existing out-of-pocket path breaks with it. The grouping below is the same rule for both:
 * the whole-cost case is the one-group case, with no row rewritten and no second arithmetic.
 *
 * ⚠⚠ WHY A CAS AND NOT AN ABSOLUTE WRITE (`/review`, concurrency lens, 2026-08-20 — the one
 * systemic finding of P2's review). Each credit is a stored AGGREGATE with three independent
 * writers (record, undo, edit), and "read live, write absolute" only protects a writer against
 * its OWN retry — a second writer completing inside the window is the classic lost update, and it
 * leaves a family owed the wrong amount until something else touches the record. The compare on
 * the amount makes a stale write FAIL instead of landing; the loser re-reads and converges. Three
 * attempts, then an honest "try again" — under real coach traffic a third collision on one
 * commitment inside a second is not a state to silently write through.
 *
 * ⚠ THE UNIQUE INDEX IS THE OTHER HALF (mig 267): `(expense_id, player_id) WHERE credit_type =
 * 'reimbursement'`. Without it a retry racing itself could insert a second row for one household
 * and that family's figure would silently double.
 *
 * ⚠ A COST THAT NAMES A FRONTING FAMILY AND HAS NO CREDIT IS STILL A REFUSAL, not a repair. That
 * state cannot be produced by the app (both writes go through one door) and inventing a credit for
 * it here would paper over a corrupted record with real money on it.
 */
async function reconcileReimbursementCredits(
  expense: Pick<RepTeamExpense, 'id' | 'programYearId' | 'description' | 'paidByPlayerId'>,
  createdBy: string | null = null,
): Promise<void> {
  const cents = (n: unknown) => Math.round(Number(n) * 100);

  for (let attempt = 0; attempt < 3; attempt++) {
    const [creditRes, payRes] = await Promise.all([
      supabaseAdmin.from('rep_dues_credits').select('id, player_id, amount, credit_date')
        .eq('expense_id', expense.id).eq('credit_type', 'reimbursement'),
      supabaseAdmin.from('rep_payable_payments').select('amount, paid_date, paid_by_player_id')
        .eq('expense_id', expense.id),
    ]);
    if (creditRes.error) throw creditRes.error;
    if (payRes.error) throw payRes.error;

    /* What SHOULD exist: each household's total, and the day their first dollar went in — the
       credit is dated from when the family was first out of pocket, not when this ran.
       ⚠ THE SAME GROUPER THE PRE-FLIGHT USES. It was written out longhand here once; the docstring
       on `reimbursementTotalsByPlayer` claimed to be "the one grouping rule so the two cannot
       answer differently" while this loop quietly proved otherwise (`/simplify`, reuse + altitude
       lenses, 2026-08-27). A comment that asserts an invariant the code does not enforce is worse
       than no comment. */
    const want = reimbursementTotalsByPlayer(expense.paidByPlayerId, (payRes.data ?? []).map(p => ({
      amount: Number(p.amount),
      paidDate: String(p.paid_date),
      paidByPlayerId: p.paid_by_player_id ?? null,
    })));

    const have = new Map((creditRes.data ?? []).map(c => [c.player_id as string, c]));

    /* ⚠ THE COST-LEVEL PROMISE IS CHECKED BEFORE ANY WRITE. A cost that says a family paid it must
       carry that family's credit; if the row has gone missing, changing anything would leave the
       household owed the wrong amount, and the honest answer is to say so. */
    if (expense.paidByPlayerId && !have.has(expense.paidByPlayerId)
        && want.has(expense.paidByPlayerId)) {
      throw new MoneyEditRefusal(
        'This cost says a family paid it, but the credit the team owed them is missing — so changing '
        + 'it would leave that family owed the wrong amount. Delete this and enter it again.',
        409,
      );
    }

    /* ⚖⚖ THIS RECONCILER DOES NOT REFUSE, AND THAT IS A CORRECTION TO MY OWN FIRST DESIGN
       (`/review`, concurrency lens, 2026-08-27). It called `assertPayoutsStillCovered` here as a
       "backstop" behind each caller's pre-flight. A backstop that fires AFTER an irreversible write
       is worse than none: `removePayablePayment` deletes the payment row and then reconciles, so a
       payout landing in that gap made this throw with the payment already gone — and every retry
       would recompute the same lower figure and hit the same refusal, leaving the credit stranded
       above the payments FOREVER with no way to fix it from inside the product.

       The floor is a GATE, and a gate belongs at the door: `assertReimbursementFloor`, run by every
       caller before it writes anything. This function's one job is to make the credits agree with
       the payments, and it must always be able to finish doing it. The residue of the lost race is
       a payout that exceeds a credit — a state the arithmetic already tolerates and an undo of the
       payout already repairs — rather than two figures that permanently disagree. */

    let raced = false;

    // ── Gone: this household has no fronted payments left on this cost ──
    for (const [playerId, row] of have) {
      if (want.has(playerId)) continue;
      const { data, error } = await supabaseAdmin
        .from('rep_dues_credits').delete()
        .eq('id', row.id).eq('amount', row.amount).select('id');
      if (error) throw error;
      if (!data || data.length === 0) { raced = true; break; }
    }

    if (!raced) for (const [playerId, target] of want) {
      const row = have.get(playerId);
      if (!row) {
        /* ── New: a household that had not fronted anything on this cost before ──
           ⚠⚠ A UNIQUE VIOLATION HERE IS A RACE, NOT A FAILURE (`/review`, data lens, 2026-08-27).
           The delete and update branches each detect their lost race through the CAS and set
           `raced`; this INSERT had no equivalent, so two coaches recording the FIRST payment a
           household fronts on one cost at the same moment would trip mig 267's unique index and
           throw the raw Postgres error — past `MoneyEditRefusal`, out through the route, and into
           the coach's face as a 500. It is exactly the shape four other inserts in this file
           already handle by code. Retry instead: the loser re-reads and restates the row the
           winner wrote.
           ⚠ `target.cents` is always ≥ 1: every payment reaching here passed `asMoneyAmount`,
           whose floor is a cent — so `createReimbursementCreditForExpense`'s own "skip below half a
           cent" return of null is unreachable from this door, and treating it as "written" is safe.
           A future caller with unvalidated amounts would have to revisit that. */
        try {
          await createReimbursementCreditForExpense({
            programYearId: expense.programYearId,
            playerId,
            expenseId: expense.id,
            amount: target.cents / 100,
            description: `Paid out of pocket — ${expense.description}`,
            creditDate: target.earliestDate ?? tournamentToday(),
            createdBy,
          });
        } catch (err: any) {
          if (err?.code !== '23505') throw err;
          raced = true;
          break;
        }
        continue;
      }
      if (cents(row.amount) === target.cents) continue;
      // ── Changed: restate under the CAS ──
      const { data, error } = await supabaseAdmin
        .from('rep_dues_credits')
        .update({ amount: target.cents / 100 })
        .eq('id', row.id).eq('amount', row.amount).select('id');
      if (error) throw error;
      if (!data || data.length === 0) { raced = true; break; }
    }

    if (!raced) return;
    // A concurrent writer landed between the read and the write — loop with fresh reads.
  }
  throw new MoneyEditRefusal(
    'Another change landed on this record at the same moment — refresh and try again.',
    409,
  );
}

/** The one INSERT into `rep_payable_payments` — every door that records a payment goes through it. */
async function insertPayablePayment(
  expense: Pick<RepTeamExpense, 'id' | 'orgId' | 'teamId' | 'programYearId'>,
  opts: {
    amount: number;
    /** `YYYY-MM-DD`, validated by the caller (`whyPaidDateIsRefused`). A `date` column — no
     *  org-noon stamp trick needed, which is a real simplification over the legacy `*_paid_at`. */
    paidDate: string;
    method: string | null;
    note: string | null;
    installmentId: string | null;
    createdBy: string | null;
    /**
     * The family who paid THIS one directly (P4, mig 267). Null for the ordinary case.
     *
     * ⚠ NEVER SET WHEN THE COST ALREADY NAMES A PAYER. The cost's own column already claims every
     * payment against it (`effectivePayerId`), so writing it here too would store one fact twice —
     * which is how the two start disagreeing. `createOutOfPocketExpense` leaves it null on purpose.
     */
    paidByPlayerId?: string | null;
  },
  accountingEntryId: string | null,
): Promise<PayablePayment> {
  const { data, error } = await supabaseAdmin
    .from('rep_payable_payments')
    .insert({
      expense_id:          expense.id,
      org_id:              expense.orgId,
      team_id:             expense.teamId,
      program_year_id:     expense.programYearId,
      installment_id:      opts.installmentId,
      amount:              opts.amount,
      paid_date:           opts.paidDate,
      method:              opts.method,
      note:                opts.note,
      accounting_entry_id: accountingEntryId,
      paid_by_player_id:   opts.paidByPlayerId ?? null,
      source:              'manual',
      created_by:          opts.createdBy,
    })
    .select(PAYABLE_PAYMENT_COLUMNS)
    .single();
  if (error) throw error;
  return mapPayablePaymentRow(data);
}

/**
 * Record a payment against a commitment — Payables Rebuild P2's whole point.
 *
 * ⚠⚠ ONE TRANSACTION, CARRIED BY THE PAYMENT ROW (§41 Part D). The entry is posted and the payment
 * records its id; no stamp is written beside the commitment, so the register renders one row per
 * payment and nothing shows the money twice. Over-payment is ACCEPTED (R6) — no figure here is
 * compared to the commitment's total, deliberately.
 *
 * ⚠ AN OUT-OF-POCKET PAYMENT POSTS NOTHING. A family's money moved and the team's did not (mig 234,
 * owner Call 5) — so the entry stays null and the books that follow are the CREDIT the team owes
 * that household, restated to the new paid total. Books first, row last, absolute values, so a
 * failure between the two converges on retry (owner ruling 2026-08-16).
 *
 * ⚠⚠ AND THE QUESTION IS NOW ASKED PER PAYMENT (money centralization P4, mig 267). A $600 entry
 * the team owes can have its $200 deposit paid direct by a parent and its balance paid by the team;
 * `paidByPlayerId` says so for THIS payment, and `effectivePayerId` folds in the cost's own answer
 * for the whole-cost case that shipped first. Whichever way it resolves decides ONE thing here:
 * whether a ledger entry is posted at all.
 */
export async function recordPayablePayment(opts: {
  expense: RepTeamExpense;
  team: { id: string; orgId: string; name: string };
  amount: number;
  paidDate: string;
  method: string | null;
  note: string | null;
  /** The coach's override — "this one was for March". Null for the ordinary case (R3). */
  installmentId: string | null;
  /**
   * The family who paid THIS payment directly (P4). Null = the team paid it.
   *
   * ⚠ REFUSED, NOT IGNORED, when the cost already names a fronting family — see below. The record
   * form states the cost's answer rather than asking again, so a value arriving here alongside one
   * is a stale tab or a hand-rolled request, and silently dropping it is the ghost save this very
   * phase exists to close.
   */
  paidByPlayerId?: string | null;
  createdBy: string;
}): Promise<PayablePayment> {
  const e = opts.expense;

  /* ⚠ THE OVERRIDE MUST BE ONE OF THIS COMMITMENT'S OWN PIECES — enforced in the WRITER, not left
     to each door (`/simplify`, altitude lens, 2026-08-20): a stray id from another record would
     silently aim the pour at a schedule the coach cannot see, and a second caller in P3/P4 must
     not have to remember to re-copy the check. */
  if (opts.installmentId) {
    const { data: inst, error } = await supabaseAdmin
      .from('rep_payable_installments')
      .select('id')
      .eq('id', opts.installmentId)
      .eq('expense_id', e.id)
      .maybeSingle();
    if (error) throw error;
    if (!inst) throw new MoneyEditRefusal('That installment is not part of this commitment.', 400);
  }

  /* ⚠⚠ ONE ANSWER PER PAYMENT, ASSERTED IN THE WRITER (P4). The cost's own payer claims every
     payment against it, so a second answer arriving here is a disagreement, not extra detail —
     and the two doors that could produce one (a stale tab, a direct request) must be told rather
     than quietly overruled. Refused only when it DISAGREES: re-sending the same household is the
     harmless echo a retry produces. */
  if (opts.paidByPlayerId && e.paidByPlayerId && opts.paidByPlayerId !== e.paidByPlayerId) {
    throw new MoneyEditRefusal(
      'This cost already says a family paid it, so every payment against it is theirs — a payment '
      + 'can’t name a different household. Record this as its own cost instead.',
      409,
    );
  }
  /* Stored only when the cost does NOT already carry it, so the fact has exactly one home. */
  const ownPayer = e.paidByPlayerId ? null : (opts.paidByPlayerId ?? null);

  if (ownPayer) {
    /* ⚠ THE ROSTER CHECK IS THE WRITER'S, NOT THE ROUTE'S — the same call the out-of-pocket cost
       door makes, for the same reason: the credit this mints is real money owed, and a stray or
       cross-season id must never reach `rep_dues_credits`. A second door in a later phase must not
       have to remember to re-copy it. */
    /* ⚠ TEAM AS WELL AS SEASON (`/review`, security lens, 2026-08-27). The season alone is what the
       out-of-pocket COST door has always asked, and it is sound today only because nothing writes a
       roster row whose team and program year disagree — an invariant no constraint enforces. This
       query mints real money owed to a household, so it asserts both. `rep_roster_players.team_id`
       is NOT NULL, so nothing legitimate is refused by adding it. */
    const { data: onRoster, error: rosterErr } = await supabaseAdmin
      .from('rep_roster_players').select('id')
      .eq('id', ownPayer)
      .eq('program_year_id', e.programYearId)
      .eq('team_id', e.teamId)
      .maybeSingle();
    if (rosterErr) throw rosterErr;
    if (!onRoster) {
      throw new MoneyEditRefusal('That player is not on this season’s roster.', 400);
    }
  }

  if (effectivePayerId({ paidByPlayerId: ownPayer }, e.paidByPlayerId)) {
    /* Row first, then the credits from LIVE rows under a CAS — the mirror of the cash path below
       (entry first, compensating void on failure). If the reconcile fails, the payment row undoes
       itself so the coach retries clean; if even THAT fails, say so loudly rather than leaving a
       family's figure quietly wrong. */
    const payment = await insertPayablePayment(
      e, { ...opts, paidByPlayerId: ownPayer, createdBy: opts.createdBy }, null);
    try {
      await reconcileReimbursementCredits(e, opts.createdBy);
    } catch (err) {
      const { error: undoError } = await supabaseAdmin
        .from('rep_payable_payments').delete().eq('id', payment.id);
      if (undoError) {
        console.error(
          `recordPayablePayment: credit restate failed for expense ${e.id} and the payment `
          + `${payment.id} could not be removed — the family's credit is stale until the next `
          + 'money action on this record.', undoError);
      }
      throw err;
    }
    return payment;
  }

  const ledger = await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id);
  const entry = await createEntry(
    ledger.id,
    {
      entryDate:   opts.paidDate,
      description: e.description,
      amount:      opts.amount,
      entryType:   'expense',
      status:      'posted',
      category:    e.category ?? (e.expenseType === 'tournament_payable' ? 'Tournament Payable' : 'Team Expense'),
    },
    opts.createdBy,
  );
  try {
    /* ⚠ EXPLICITLY NULL rather than riding the spread. Reaching this line already proves no family
       fronted it (the branch above owns every other case), and a payer arriving on a row that also
       carries a posted cash entry is the one contradiction this table must never hold. */
    return await insertPayablePayment(
      e, { ...opts, paidByPlayerId: null, createdBy: opts.createdBy }, entry.id);
  } catch (err) {
    /* The entry is the half that would otherwise survive unreachable — a posted amount no screen
       can find, holding cash on hand down forever. Void it and let the coach retry clean. */
    try {
      await voidEntry(entry.id, ledger.id);
    } catch (voidErr) {
      /* The original failure is the one the coach sees — but a failed COMPENSATION leaves a
         posted, orphaned entry, which is exactly the state worth a loud log (`/review`,
         concurrency lens, 2026-08-20: two silent failures compounding is how it stays hidden). */
      console.error(
        `recordPayablePayment: payment insert failed AND the compensating void of entry `
        + `${entry.id} failed — a posted entry may be orphaned on ledger ${ledger.id}.`, voidErr);
    }
    throw err;
  }
}

/**
 * Undo — deleting a payment, with the books reversing by exactly that payment's amount (R5).
 *
 * ⚠⚠ REVERSES BY THE PAYMENT'S OWN RECORDED ENTRY, NEVER A GUESS. A null entry id means two
 * different things with opposite handling (`payable-standing.ts` says the same at the type):
 *   · an out-of-pocket cost — no team cash moved, nothing to void, but the family's credit
 *     shrinks by the same amount;
 *   · a record settled before mig 236 — the description match is the only way to find the entry,
 *     and it REFUSES an ambiguous pair rather than voiding a guess.
 *
 * Void first, delete second — `removeRepDuesPayment`'s shape: if the delete fails after the void,
 * the row survives and a retried undo converges (voiding a void entry is a no-op). The opposite
 * order can leave a posted entry with no record explaining it, which is the strictly worse half.
 * A concurrent double-tap: both may void (idempotent), one delete returns rows; the loser's
 * zero-row delete reports "already undone" rather than voiding something else.
 */
export async function removePayablePayment(opts: {
  expense: RepTeamExpense;
  team: { id: string; orgId: string; name: string };
  paymentId: string;
}): Promise<{ removed: boolean; reversedAmount: number } | null> {
  const e = opts.expense;
  /* The payment's own tenancy asserted in the READ as well as the write — a stray id from another
     team's book reads as "not found", never as something to reverse. */
  const { data: row, error } = await supabaseAdmin
    .from('rep_payable_payments')
    .select('id, installment_id, amount, paid_date, accounting_entry_id, source, paid_by_player_id')
    .eq('id', opts.paymentId)
    .eq('expense_id', e.id)
    .eq('org_id', e.orgId)
    .eq('team_id', e.teamId)
    .eq('program_year_id', e.programYearId)
    .maybeSingle();
  if (error) throw error;
  if (!row) return null;

  const amount = Number(row.amount);
  let reversedAmount = 0;

  /* ⚠⚠ ASKED OF THIS PAYMENT, NOT OF THE COST (P4, mig 267). It used to read `!e.paidByPlayerId`,
     which was a complete answer while a cost was fronted or it was not. A commitment can now hold
     one payment the team paid and one a family fronted — so undoing the fronted one on a cost the
     team otherwise pays would have gone hunting for a pre-mig-236 cash entry that never existed,
     and either found nothing (harmless) or matched the OTHER payment's entry by amount and voided
     real money the team still owes (not harmless). */
  const fronted = effectivePayerId(
    { paidByPlayerId: row.paid_by_player_id ?? null }, e.paidByPlayerId) !== null;

  /* ⚠⚠ THE FLOOR IS ASKED BEFORE ANYTHING IS VOIDED OR DELETED. Undoing this payment lowers a
     household's credit, and refusing after the row has gone would leave that family credited for
     money nobody paid — the opposite of the state the guard exists to protect. */
  if (fronted) {
    /* ⚠ THE PAYMENTS ALONE, not `getCommitmentRecords` — that reads the installments too and this
       question has no use for them (`/simplify`, efficiency lens). One read per undo, not two. */
    const { data: live, error: liveErr } = await supabaseAdmin
      .from('rep_payable_payments')
      .select('id, amount, paid_date, paid_by_player_id')
      .eq('expense_id', e.id);
    if (liveErr) throw liveErr;
    await assertReimbursementFloor(e, (live ?? [])
      .filter(p => p.id !== opts.paymentId)
      .map(p => ({
        amount: Number(p.amount),
        paidDate: String(p.paid_date),
        paidByPlayerId: p.paid_by_player_id ?? null,
      })));
  }

  if (row.accounting_entry_id) {
    const ledger = await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id);
    await voidEntry(row.accounting_entry_id as string, ledger.id);
    reversedAmount = amount;
  } else if (!fronted) {
    const ledger = await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id);
    let installmentNumber: number | null = null;
    if (row.installment_id) {
      const { data: inst } = await supabaseAdmin
        .from('rep_payable_installments')
        .select('installment_number')
        .eq('id', row.installment_id)
        .maybeSingle();
      installmentNumber = inst?.installment_number ?? null;
    }
    const entryId = await matchLegacyEntryForPayment(
      e, { amount, source: (row.source as string) ?? null, installmentNumber }, ledger.id);
    if (entryId) {
      await voidEntry(entryId, ledger.id);
      reversedAmount = amount;
    }
    // Zero matches: already void, or never posted — nothing to give back, and deleting is safe.
  }

  const { data: deleted, error: delError } = await supabaseAdmin
    .from('rep_payable_payments')
    .delete()
    .eq('id', opts.paymentId)
    .eq('expense_id', e.id)
    .eq('org_id', e.orgId)
    .eq('team_id', e.teamId)
    .eq('program_year_id', e.programYearId)
    .select('id');
  if (delError) throw delError;

  if (fronted) {
    /* AFTER the delete, from live rows, under the CAS — and on BOTH outcomes of the race: the
       double-tap's loser (zero rows deleted) still reconciles, so it heals a credit its winner may
       have failed to write. Two undos of two DIFFERENT payments interleaving was the lost-update
       the snapshot arithmetic here used to lose (`/review`, 2026-08-20). If the reconcile fails the
       coach sees the error, and any later family-money action on this record converges it.
       ⚠ THIS IS ALSO WHERE THE PAID-OUT FLOOR BITES (P4): a credit already handed back in cash
       cannot be shrunk, so the refusal arrives here rather than as a silent clamp on a dues screen
       three taps away. The payment row is gone by then and the reconcile is idempotent — retrying
       after undoing the payout converges. */
    await reconcileReimbursementCredits(e);
  }
  return { removed: (deleted ?? []).length > 0, reversedAmount };
}

/** Write a desired plan over what is stored — the I/O half of `planInstallmentWrites`. */
async function writeInstallmentPlan(
  expense: Pick<RepTeamExpense, 'id' | 'orgId' | 'teamId' | 'programYearId'>,
  desired: readonly PlanPiece[],
  stored: readonly PayableInstallment[],
  payments: readonly StoredPayablePayment[],
): Promise<void> {
  const writes = planInstallmentWrites(
    desired,
    stored.map(i => ({ id: i.id, installmentNumber: i.installmentNumber, amount: i.amount, dueDate: i.dueDate })),
    id => payments.some(p => p.installmentId === id),
  );
  /* ⚠⚠ THE ORDER OF THESE THREE STATEMENTS IS LOAD-BEARING: DELETE → renumbering UPDATEs (ascending
     new number) → INSERT. `(expense_id, installment_number)` is UNIQUE, so a row written into a
     slot its neighbour has not vacated yet fails the constraint — loud rather than wrong, but still
     a save the coach loses.

     · Deletes first, so the slots the survivors are moving into are free.
     · Updates ascending, because removing a row only ever COMPRESSES the numbering (every
       survivor's new number is ≤ its old one) — so by the time a row moves into slot n, the row
       that held slot n has already moved down out of it.
     · Inserts LAST, and this is the one that bites: a new row appended at number n while an
       existing row still occupies n would hit the upsert's conflict target and OVERWRITE that row
       instead of adding one — silently turning "add a payment" into "replace a payment".

     ⚠ This scheme is sufficient for compression only. A future caller that genuinely REORDERS rows
     needs a two-phase move through spare numbers; the identity matching would allow it, this
     ordering would not. */
  if (writes.deleteIds.length > 0) {
    const { error } = await supabaseAdmin.from('rep_payable_installments')
      .delete().in('id', writes.deleteIds);
    if (error) throw error;
  }
  const updates = [...writes.update].sort(
    (a, b) => (a.installmentNumber ?? 0) - (b.installmentNumber ?? 0));
  for (const u of updates) {
    const { error } = await supabaseAdmin.from('rep_payable_installments')
      .update({
        amount: u.amount,
        due_date: u.dueDate,
        ...(u.installmentNumber !== undefined ? { installment_number: u.installmentNumber } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', u.id);
    if (error) throw error;
  }
  if (writes.insert.length > 0) {
    /* Upsert on (expense_id, installment_number): two near-simultaneous saves can both observe
       "piece 2 does not exist yet" and both write the identical row (`/review`, concurrency lens,
       2026-08-19 — the rule carried over from the bridge this replaced). */
    const { error } = await supabaseAdmin.from('rep_payable_installments').upsert(
      writes.insert.map(p => ({
        expense_id:         expense.id,
        org_id:             expense.orgId,
        team_id:            expense.teamId,
        program_year_id:    expense.programYearId,
        installment_number: p.installmentNumber,
        amount:             p.amount,
        due_date:           p.dueDate,
        source:             'manual',
      })), { onConflict: 'expense_id,installment_number' });
    if (error) throw error;
  }
}


export async function getRepTeamExpense(expenseId: string): Promise<RepTeamExpense | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_expenses')
    .select('*')
    .eq('id', expenseId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamExpense(data) : null;
}

export async function createRepTeamExpense(fields: {
  programYearId: string;
  teamId: string;
  orgId: string;
  expenseType: 'expense' | 'tournament_payable';
  description: string;
  category?: string | null;
  /** mig 240 — what this cost IS, in the budget's own words. The CALLER validates the item is one
   *  this team can see and derives the text `category` from it; this writes what it is given. */
  budgetItemId?: string | null;
  budgetCategoryId?: string | null;
  /**
   * ⚠ R1 + R2 — THE PLAN IS THE RECORD: 1..n dated pieces, written with the row, and the row's
   * `amount` is their SUM, derived here and typed nowhere. A plain cost is a one-piece plan dated
   * the day it was (or is to be) paid; the old "No schedule" state is not representable.
   */
  installments: PlanPiece[];
  eventId?: string | null;
  notes?: string | null;
  paymentMethod?: string | null;
  payeeId?: string | null;
  payeePayer?: string | null;
  /** Out-of-pocket (mig 234): a family covered this cost directly. Written only through
   *  `createOutOfPocketExpense`, which pairs it with the debt it creates. */
  paidByPlayerId?: string | null;
  createdBy?: string | null;
}): Promise<RepTeamExpense> {
  if (fields.installments.length === 0) {
    throw new Error('A commitment needs at least one dated installment.');
  }
  const amount = fields.installments.reduce((s, i) => s + Math.round(i.amount * 100), 0) / 100;
  const { data, error } = await supabaseAdmin
    .from('rep_team_expenses')
    .insert({
      program_year_id:  fields.programYearId,
      team_id:          fields.teamId,
      org_id:           fields.orgId,
      expense_type:     fields.expenseType,
      description:      fields.description,
      category:         fields.category ?? null,
      budget_item_id:     fields.budgetItemId ?? null,
      budget_category_id: fields.budgetCategoryId ?? null,
      amount,
      event_id:         fields.eventId ?? null,
      notes:            fields.notes ?? null,
      payment_method:   fields.paymentMethod ?? null,
      payee_id:         fields.payeeId ?? null,
      payee_payer:      fields.payeePayer ?? null,
      paid_by_player_id: fields.paidByPlayerId ?? null,
      created_by:       fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  const expense = mapRepTeamExpense(data);
  try {
    const { error: instError } = await supabaseAdmin.from('rep_payable_installments').insert(
      fields.installments.map((p, at) => ({
        expense_id:         expense.id,
        org_id:             fields.orgId,
        team_id:            fields.teamId,
        program_year_id:    fields.programYearId,
        installment_number: at + 1,
        amount:             p.amount,
        due_date:           p.dueDate,
        source:             'manual',
      })));
    if (instError) throw instError;
  } catch (e) {
    /* ⚠⚠ THE ROW UNDOES ITSELF, or R1 becomes a wish (`/review`, 2026-08-19 — raised by three
       lenses, carried across the P2 rewrite). There is no transaction available here, so a
       transient failure would otherwise leave a commitment with NO installment: absent from the
       payment schedule, $0 in Budget vs. Actual, missing from the Overview's next-30 panel, and
       impossible to record a payment against. The cascade removes any pieces that did land. */
    await supabaseAdmin.from('rep_team_expenses').delete().eq('id', expense.id);
    throw e;
  }
  return expense;
}

export async function updateRepTeamExpense(expenseId: string, fields: {
  description?: string;
  category?: string | null;
  /** mig 240 — re-filing a cost against a different item. Validated at the door, like the create. */
  budgetItemId?: string | null;
  budgetCategoryId?: string | null;
  notes?: string | null;
  paymentMethod?: string | null;
  payeeId?: string | null;
  payeePayer?: string | null;
  /** The whole plan, as the form states it — every piece, in order (payable edits). R2: the row's
   *  `amount` becomes their sum. */
  installments?: PlanPiece[];
  /** A plain cost's total — shorthand for restating its one piece without knowing its date. */
  amount?: number;
  /** Correcting WHEN a single-payment record was paid (owner ruling 2026-08-16). `YYYY-MM-DD`. */
  paidDate?: string;
}, opts?: {
  /** Needed whenever a figure or date can reach the books — every PATCH passes it. */
  team?: { id: string; orgId: string; name: string };
  /** The row as the caller already read it, so this door does not read it twice. */
  before?: RepTeamExpense;
}): Promise<RepTeamExpense> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.description !== undefined) patch.description = fields.description;
  if (fields.category !== undefined) patch.category = fields.category;
  if (fields.budgetItemId !== undefined) patch.budget_item_id = fields.budgetItemId;
  if (fields.budgetCategoryId !== undefined) patch.budget_category_id = fields.budgetCategoryId;
  if (fields.notes !== undefined) patch.notes = fields.notes;
  if (fields.paymentMethod !== undefined) patch.payment_method = fields.paymentMethod;
  if (fields.payeeId !== undefined) patch.payee_id = fields.payeeId;
  if (fields.payeePayer !== undefined) patch.payee_payer = fields.payeePayer;

  const planTouched = fields.installments !== undefined
    || fields.amount !== undefined
    || fields.paidDate !== undefined;
  const needsBefore = planTouched || fields.description !== undefined;
  const before = needsBefore
    ? (opts?.before ?? await getRepTeamExpense(expenseId))
    : null;
  if (needsBefore && !before) throw new Error('Expense not found');

  /* ⚠⚠ THE BOOKS AND THE SCHEDULE ARE WRITTEN FIRST, AND THE ROW LAST (owner ruling 2026-08-16;
     `/review` 2026-08-19, Critical). Both orders leave a window where the two can disagree; this is
     the one that RECOVERS: every write below is an ABSOLUTE value, so a failure leaves the row
     untouched and the coach's retry recomputes the identical writes and converges. Row-first would
     have the retry compare the new row against itself, see nothing to do, and strand the books. */
  if (planTouched && before) {
    const { installments: stored, payments } = await getCommitmentRecords(expenseId);
    const standing = commitmentStanding(stored, payments);

    if (fields.paidDate !== undefined && payments.length === 0) {
      throw new MoneyEditRefusal('This has not been paid yet — record a payment to say when the money moved.', 400);
    }
    if (fields.paidDate !== undefined && payments.length > 1) {
      throw new MoneyEditRefusal(
        'This has been paid in more than one payment, so there is no single date to correct — '
        + 'undo the payment with the wrong date and record it again.',
        400,
      );
    }

    /* ⚠ The one-piece shorthand assumes ONE stored piece — true of every plain cost the product
       can create. Enforced here rather than by convention at the call sites, so a future caller
       that relaxes the route's payable/plain split fails loudly instead of silently collapsing a
       multi-piece plan (`/review`, 2026-08-20). */
    if (fields.installments === undefined && stored.length > 1) {
      throw new Error('updateRepTeamExpense: an amount/paidDate shorthand edit reached a multi-piece plan');
    }
    const desired: PlanPiece[] = fields.installments ?? [{
      amount: fields.amount ?? standing.total,
      /* A plain cost's one piece is dated by WHEN IT WAS (or is to be) PAID — the same rule the
         create door uses — so a paid-date correction moves the piece with the payment, and an
         amount-only edit leaves the date exactly where it stands. */
      dueDate: fields.paidDate ?? stored[0]?.dueDate ?? tournamentToday(),
    }];
    if (desired.length === 0) {
      throw new MoneyEditRefusal('A commitment needs at least one dated installment.', 400);
    }

    /* ⚠ PAID MONEY MUST NOT BE STRANDED — the successor of "a half that has been paid cannot be
       emptied" (/review, 2026-08-16, High). Shrinking a plan makes its payments re-apply, and if
       there is no longer room for them the commitment starts reading as over-paid with nothing on
       screen explaining why. Refusing is the honest answer; the schedule stays.

       ⚠⚠ THE TEST IS THE OUTCOME, NOT THE POSITION (P4). This used to refuse whenever a DROPPED
       piece carried money, which is a proxy that fails in both directions once a plan can hold six
       pieces — see `whyPlanStrandsPaidMoney`, which is now the one rule, shared with the scope
       paths so the sentence a coach reads before a bulk edit and the refusal that follows are the
       same decision. */
    const strands = whyPlanStrandsPaidMoney(standing, desired);
    if (strands) throw new MoneyEditRefusal(strands, 400);

    /* ⚖ THE 2026-08-16 RULING, CARRIED ACROSS THE REBUILD: editing a settled figure moves the
       books. The DECISION — which payment tracks which piece, and when to leave the record alone —
       is `paymentRestatements` in `lib/payable-plan.ts`, pure and unit-tested, so P4's scope rules
       can reuse it rather than routing every edit back through this writer. */
    const cents = (n: number) => Math.round(n * 100);
    const paymentById = new Map(payments.map(p => [p.id, p]));
    const restatements = paymentRestatements(desired, stored, payments, fields.paidDate)
      .map(r => ({ payment: paymentById.get(r.paymentId)!, newAmount: r.newAmount, newPaidDate: r.newPaidDate }));

    /* ⚠⚠ RESOLVE EVERY ENTRY BEFORE WRITING ANY OF THEM (/review, 2026-08-16, High — carried
       across). A payable whose first piece resolves cleanly and whose second is an ambiguous
       pre-236 match must refuse BEFORE the first entry has been rewritten and committed. */
    const entryOps: Array<{ entryId: string; amount?: number; entryDate?: string }> = [];
    let ledgerId: string | null = null;
    {
      /* ⚠⚠ PER PAYMENT, NOT PER COST (P4, mig 267). This tested `!before.paidByPlayerId` and
         skipped the whole loop for a fronted cost — correct while a cost was fronted or it was
         not. A commitment can now hold both kinds, so a schedule edit that restates the TEAM's
         payment on a partly-fronted bill must still move that payment's ledger entry, and the
         fronted one beside it must still move nothing. */
      for (const r of restatements) {
        if (effectivePayerId(r.payment, before.paidByPlayerId)) continue;
        let entryId = r.payment.accountingEntryId;
        if (!entryId) {
          if (!opts?.team) throw new Error('updateRepTeamExpense: a figure edit that reaches the books needs the team');
          ledgerId ??= (await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id)).id;
          /* ⚠ MATCHED ON THE *BEFORE* FIGURE — a pre-236 entry is found by description and amount,
             so the lookup must describe it as it stands, not as it is about to read. */
          entryId = await matchLegacyEntryForPayment(before, r.payment, ledgerId);
          if (!entryId) continue; // already void, or never posted — nothing on the books to correct
        } else if (opts?.team) {
          ledgerId ??= (await getOrCreateRepTeamLedger(opts.team.orgId, opts.team.id)).id;
        }
        entryOps.push({
          entryId,
          ...(r.newAmount !== undefined ? { amount: r.newAmount } : {}),
          ...(r.newPaidDate !== undefined ? { entryDate: r.newPaidDate } : {}),
        });
      }
    }

    /* ⚠⚠ THE FLOOR IS ASKED BEFORE THE FIRST WRITE, from the state this edit is about to create.
       Lowering an installment that has fronted money on it lowers that household's credit, and
       refusing halfway would leave the payments restated with the credit still claiming the old
       figure. `paymentRestatements` has already decided every new amount, so the after-state is
       known here without touching anything. */
    {
      const newAmountById = new Map(restatements
        .filter(r => r.newAmount !== undefined)
        .map(r => [r.payment.id, r.newAmount as number]));
      await assertReimbursementFloor(before, payments.map(p => ({
        amount: newAmountById.get(p.id) ?? p.amount,
        paidByPlayerId: p.paidByPlayerId ?? null,
      })));
    }

    for (const op of entryOps) {
      const { entryId, ...entryFields } = op;
      await updateEntry(entryId, ledgerId!, entryFields);
    }
    for (const r of restatements) {
      const rowPatch: Record<string, unknown> = {};
      if (r.newAmount !== undefined) rowPatch.amount = r.newAmount;
      if (r.newPaidDate !== undefined) rowPatch.paid_date = r.newPaidDate;
      const { error } = await supabaseAdmin
        .from('rep_payable_payments').update(rowPatch).eq('id', r.payment.id);
      if (error) throw error;
    }

    /* Out of pocket: no entry to move, a debt to keep honest. The credit AMOUNTS track the
       payments from LIVE rows under the CAS — the payment patches above have landed, and a
       snapshot-derived figure here was the widest lost-update window of the three (`/review`,
       concurrency lens, 2026-08-20: several awaited writes sit between this function's read and
       this line). The date and the wording are not aggregates, so they patch plainly.
       ⚠ THE WORDING PATCH IS COST-LEVEL AND STAYS SO: `patchReimbursementCredit` rewrites every
       reimbursement credit this cost carries, which is right — they all name the same cost, so
       renaming it renames all of them. Only the AMOUNTS are per household. */
    const anyFronted = Boolean(before.paidByPlayerId)
      || payments.some(p => p.paidByPlayerId);
    if (anyFronted) {
      const creditPatch: Record<string, unknown> = {};
      /* ⚠ ONLY WHEN THE COST ITSELF IS THE FRONTED ONE. A commitment's pieces each carry their own
         date; stamping one onto a household's credit would date a debt from a day that household
         may have had nothing to do with. */
      if (before.paidByPlayerId && fields.paidDate !== undefined) creditPatch.credit_date = fields.paidDate;
      if (fields.description !== undefined && fields.description !== before.description) {
        creditPatch.description = `Paid out of pocket — ${fields.description}`;
      }
      if (Object.keys(creditPatch).length > 0) {
        await patchReimbursementCredit(expenseId, creditPatch);
      }
      /* ⚠ The NEW name, not the old one. Nothing in an edit adds a household, so this only matters
         for a repair-shaped run — but a credit minted under a stale description is a family reading
         the name of something that no longer exists. */
      await reconcileReimbursementCredits({
        ...before,
        description: fields.description ?? before.description,
      });
    }

    await writeInstallmentPlan(before, desired, stored, payments);
    patch.amount = desired.reduce((s, p) => s + cents(p.amount), 0) / 100;
  } else if (before && fields.description !== undefined && fields.description !== before.description) {
    /* A rename alone still reaches the family's ledger: the credit names the cost, and a stale
       name on real money owed is the wording half of the same rule.
       ⚠ A COST CAN CARRY CREDITS WITHOUT NAMING A PAYER ITSELF (P4): the households are on its
       PAYMENTS. Testing `before.paidByPlayerId` here would have left every payment-level credit
       naming a cost the coach had just renamed. The writer refuses a zero-row update, so it is
       asked only when a credit actually exists. */
    let hasCredits = Boolean(before.paidByPlayerId);
    if (!hasCredits) {
      const { data: existing, error: creditErr } = await supabaseAdmin
        .from('rep_dues_credits').select('id')
        .eq('expense_id', expenseId).eq('credit_type', 'reimbursement').limit(1);
      if (creditErr) throw creditErr;
      hasCredits = Boolean(existing && existing.length > 0);
    }
    /* ⚠ A COST THAT NAMES A PAYER ASKS UNCONDITIONALLY, so the writer's missing-credit REFUSAL
       still fires. Only the payment-level case is probed first — there, no credit simply means no
       payment has been fronted yet, which is an ordinary state rather than a corrupted record. */
    if (hasCredits) {
      await patchReimbursementCredit(expenseId, { description: `Paid out of pocket — ${fields.description}` });
    }
  }

  const { data, error } = await supabaseAdmin
    .from('rep_team_expenses')
    .update(patch)
    .eq('id', expenseId)
    .select()
    .single();
  if (error) throw error;
  return mapRepTeamExpense(data);
}

/* ⚖ `matchLegacyLedgerEntry` (per-leg, from the paid stamps) is GONE — Payables Rebuild P2. What
   posted to the books is the commitment's own PAYMENTS now, so the pre-mig-236 fallback match lives
   in `matchLegacyEntryForPayment` above, keyed by the payment row's own source and piece. */

/**
 * Claim the ledger links for a pre-mig-236 record BEFORE anything makes them unfindable.
 *
 * ⚠ THIS CLOSES A HOLE MIGRATION 236 ITSELF PREDICTED AND DID NOT HANDLE. Its own comment says the
 * description-matching fallback is trustworthy "for exactly this set and no other… there was no Edit
 * feature before now, so a historic expense's description is guaranteed to be the one its ledger
 * entry was written with. The moment Edit ships, that guarantee dies for anything edited afterwards."
 * Edit shipped in the same change. So: rename a pre-236 paid expense, then delete it, and the match
 * finds nothing, the delete treats that as "already void", the row goes — and a posted entry is left
 * in the club's ledger with nothing left to explain it. The coach is told money came back that did
 * not. Caught by the concurrency lens, 2026-08-15.
 *
 * Adopting the link at the moment of the rename fixes it permanently and for free: the record stops
 * depending on its description the first time someone changes it. Records nobody edits keep working
 * through the fallback exactly as before.
 *
 * Throws on an ambiguous match — the caller must refuse the rename rather than let the link go.
 * Returns the fields to merge into the update, or {} when there is nothing to adopt.
 */
export async function adoptLedgerLinksForExpense(
  expense: RepTeamExpense,
  team: { id: string; orgId: string; name: string },
): Promise<void> {
  const { payments } = await getCommitmentRecords(expense.id);
  /* ⚠⚠ FILTERED PER PAYMENT (P4, mig 267). This used to bail on the whole cost when a family had
     fronted it — right while a cost was fronted or it was not. A commitment can now hold both, and
     bailing would leave the TEAM's own pre-mig-236 payment unadopted, which is the very state this
     function exists to prevent. A fronted payment never posted a cash entry, so it has nothing to
     claim and is skipped individually. */
  const unlinked = payments.filter(p =>
    !p.accountingEntryId && !effectivePayerId(p, expense.paidByPlayerId));
  if (unlinked.length === 0) return;

  const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
  // Independent SELECTs — resolved in parallel; the ambiguity refusal still fires before any write.
  const matches = await Promise.all(
    unlinked.map(async p => ({ p, entryId: await matchLegacyEntryForPayment(expense, p, ledger.id) })));
  /* ⚠ AN ENTRY BELONGS TO EXACTLY ONE PAYMENT — the first claimant in the batch wins and the rest
     stay unlinked (`/review`, 2026-08-20): two same-amount payments matching one real entry must
     not both adopt it, or an undo of either would void money the other still points at. */
  const claimed = new Set<string>();
  for (const { p, entryId } of matches) {
    if (!entryId || claimed.has(entryId)) continue; // nothing posted, or already claimed
    claimed.add(entryId);
    /* ⚠ FILLED IN, NEVER OVERWRITTEN — `.is(null)` re-asserts what the read saw, so a concurrent
       adoption cannot have this write point a payment at a second entry. */
    const { error } = await supabaseAdmin
      .from('rep_payable_payments')
      .update({ accounting_entry_id: entryId })
      .eq('id', p.id)
      .is('accounting_entry_id', null);
    if (error) throw error;
  }
}

/* ⚖ `syncExpenseBooksForEdit` IS GONE (Payables Rebuild P2). It carried a figure edit through to
   the books by re-deriving what had posted from the legacy paid stamps — inputs that stopped being
   written when payments became their own records. The ruling it enforced (2026-08-16: "once it is
   edited the new value should permeate to the books") lives on INSIDE `updateRepTeamExpense`, which
   restates the payment that settled a piece — and its ledger entry, and an out-of-pocket cost's
   family credit — in the same recovering order this function pioneered. */

/**
 * Delete an expense or payable, giving back any money it had posted.
 *
 * The reversal reads the commitment's own PAYMENTS — each carrying the ledger entry it posted
 * (R5) — with the pre-mig-236 description match as the only fallback, refusing an ambiguous pair.
 *
 * Order matters: the ledger is reversed FIRST. If that throws — an ambiguous historic match — the
 * expense row survives and the coach still has something to act on. Deleting first and failing to
 * reverse would leave a posted entry with no record explaining it, which is the strictly worse
 * half to get wrong. And every match is resolved BEFORE anything is voided, so an ambiguous second
 * payment refuses before the first one's void has committed (/review, 2026-08-16, High).
 *
 * ⚠ A REIMBURSEMENT CREDIT GOES WITH IT. An out-of-pocket expense carries a credit owed to that
 * family, and the database removes it by cascade when this row goes — along with the installments
 * and payments themselves. That is correct — they exist only because the record does — but it means
 * deleting one of these changes what a family owes, so the caller MUST have said so first.
 *
 * ⚠ ON A PART-PAID COMMITMENT the figure returned is what was ACTUALLY paid, never the total —
 * §27 Part D's rule: the confirmation and the reversal must agree, and both read the payments.
 */
export async function deleteRepTeamExpense(
  expense: RepTeamExpense,
  team: { id: string; orgId: string; name: string },
): Promise<{ reversedAmount: number }> {
  /* ⚠⚠ THE FLOOR APPLIES TO DELETE TOO, AND IT WAS MISSED (`/review`, correctness lens,
     2026-08-27 — the one High of the pass). Every reimbursement credit this cost carries goes by
     CASCADE, so deleting it takes a household's credit with it without a line of code being asked
     about it. A family already handed that money back in cash was left with the payout pointing at
     nothing and the loss clamped silently to zero — the same hole the undo path closed, one door
     along, and it predates P4 for the whole-cost case.
     ⚠ `[]` IS THE POINT: after this delete no payments remain, so every household's credit on this
     cost goes to zero. That is the state the floor is asked about, and it is asked BEFORE the first
     void — a refusal here must leave the books untouched. */
  await assertReimbursementFloor(expense, []);

  const { payments } = await getCommitmentRecords(expense.id);
  let totalCents = 0;
  const toVoid: string[] = [];
  let ledgerId: string | null = null;

  /* ⚠⚠ PER PAYMENT (P4, mig 267). This whole block used to be skipped for a fronted cost. A
     commitment can now hold a payment the team paid and one a family fronted — deleting it must
     still give back the team's own cash, and must still give back nothing for the family's.
     ⚠ The credits go by CASCADE either way (`rep_dues_credits.expense_id`), so a cost that carried
     only fronted payments still needs no work here. */
  {
    const cashPayments = payments.filter(p => !effectivePayerId(p, expense.paidByPlayerId));
    const unlinked = cashPayments.filter(p => !p.accountingEntryId);
    if (unlinked.length > 0) {
      ledgerId = (await getOrCreateRepTeamLedger(team.orgId, team.id)).id;
    }
    // Independent SELECTs, resolved in parallel — and ALL resolved before anything is voided, so
    // an ambiguous second payment refuses before the first one's void has committed.
    const matched = await Promise.all(
      unlinked.map(async p => ({ p, entryId: await matchLegacyEntryForPayment(expense, p, ledgerId!) })));
    /* ⚠ AN ENTRY IS COUNTED ONCE, however many payments claim it (`/review`, correctness lens,
       2026-08-20): two same-amount pre-mig-236 payments can both match the ONE entry that really
       posted, and double-counting it would have the confirmation promise more money back than the
       void actually returns. */
    const claimed = new Set<string>();
    for (const p of cashPayments) {
      if (p.accountingEntryId && !claimed.has(p.accountingEntryId)) {
        claimed.add(p.accountingEntryId);
        toVoid.push(p.accountingEntryId);
        totalCents += Math.round(p.amount * 100);
      }
    }
    for (const { p, entryId } of matched) {
      if (!entryId) continue; // already void, or never posted — nothing to give back
      if (claimed.has(entryId)) continue;
      claimed.add(entryId);
      toVoid.push(entryId);
      totalCents += Math.round(p.amount * 100);
    }
    if (toVoid.length > 0) {
      ledgerId ??= (await getOrCreateRepTeamLedger(team.orgId, team.id)).id;
      for (const entryId of toVoid) await voidEntry(entryId, ledgerId);
    }
  }

  const { error } = await supabaseAdmin
    .from('rep_team_expenses')
    .delete()
    .eq('id', expense.id);
  if (error) throw error;
  return { reversedAmount: totalCents / 100 };
}

// ── Money coming IN: income, and money back on something (mig 243) ────────────
//
// ⚠⚠ A SEPARATE TABLE FROM rep_team_expenses ON PURPOSE. A refund is not a negative expense
// (money-back plan §6.4): a negative row inside the expenses table would be summed as spending by
// every reader of it, which is precisely the failure the third `line_kind` member caused on
// 2026-08-15 — nineteen readers kept compiling and quietly filed each sponsorship as a cost.
// Separation means every existing sum keeps its sign BY CONSTRUCTION, because no pre-243 reader
// can see these rows at all.
//
// ⚠⚠ AND IT IS NOT "PAID OUT OF POCKET" (rep_team_expenses.paid_by_player_id). That means the
// team's cash never moved and the team OWES a family a credit. This means the team's cash came
// back and it owes nobody. Nothing in here writes to rep_dues_credits, and nothing in here touches
// a payment schedule — not a dollar of anyone's dues, on either kind.

/** Every read of this table asks for the taxonomy NAMES too — see the note on the type. One join,
 *  so the list, the export and the report cannot each answer "what is this called" differently. */
const MONEY_IN_SELECT = '*, budget_items(name), budget_categories(name)';

function mapRepTeamMoneyIn(r: any): RepTeamMoneyIn {
  return {
    id:                r.id,
    programYearId:     r.program_year_id,
    teamId:            r.team_id ?? null,
    orgId:             r.org_id,
    kind:              r.entry_kind as MoneyInKind,
    amount:            Number(r.amount),
    receivedDate:      r.received_date,
    budgetItemId:      r.budget_item_id ?? null,
    budgetCategoryId:  r.budget_category_id ?? null,
    budgetItemName:     r.budget_items?.name ?? null,
    budgetCategoryName: r.budget_categories?.name ?? null,
    description:       r.description ?? null,
    notes:             r.notes ?? null,
    receivedFrom:      (r.received_from ?? null) as MoneyInSource | null,
    accountingEntryId: r.accounting_entry_id ?? null,
    createdBy:         r.created_by ?? null,
    createdAt:         r.created_at,
    updatedAt:         r.updated_at,
  };
}

/**
 * The money-in budget lines whose actual is ALREADY derived from fundraisers and sponsors.
 *
 * ⚠ THE `.in(…, DERIVED_INCOME_LINE_KINDS)` IS THE POINT, and a literal here would be a real bug
 * rather than a style slip. Naming one kind leaves the other's rows open to a typed income
 * record, which double-counts money that player rebates are computed from — the same shorthand
 * that filed nineteen readers' sponsorship lines as costs on 2026-08-15. ⚠ The DERIVED list, not
 * FUNDING_LINE_KINDS (mig 274): an `other_income` line's actuals are TYPED, so claiming it here
 * would refuse the coach the only way its money can be recorded at all.
 *
 * Returns the CLAIMS, not an answer: `lib/coach-money-derived.ts` decides where the leftover pool
 * lands (`placeDerivedActual`).
 *
 * ⚠⚠ ONE CALLER SINCE 2026-09-08, AND ONLY FOR THE LEGACY CASE — read this before adding a second.
 * It used to serve the money-in write paths as well, deciding which rows refused a typed income
 * record. That question is answered by the WORD now (`budget_items.actual_source`, mig 280/285),
 * unconditionally, which fixed a real defect: the plan-derived version refused the team that had
 * budgeted a fundraising line and let the identical double count through on the team that had not.
 * What survives here is Budget vs. Actual's placement fallback for drives and sponsors that name no
 * budget line — records written before mig 285's backfill could safely link them, and records a
 * coach has cleared. **A new caller asking "may this be typed here?" wants the item's own column,
 * not this.**
 */
export async function getDerivedIncomeClaims(programYearId: string): Promise<DerivedClaim[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_budget_lines')
    .select('category_id, item_id, line_kind, budget_categories(name), budget_items(name)')
    .eq('program_year_id', programYearId)
    .in('line_kind', DERIVED_INCOME_LINE_KINDS);
  if (error) throw error;
  return ((data ?? []) as Array<Record<string, unknown>>).map(l => ({
    /* ⚠ THROUGH THE EXHAUSTIVE RECORD, never a per-kind ternary. Drives and sponsors report two
     * separate totals and each must be placed against its OWN lines — and the obvious shorthand
     * for that mapping is the shape `budget-line-kind-guard` bans, because a fourth kind would
     * fall silently into the else branch and be reported as a fundraiser. */
    source: LINE_KIND_ACTUAL_SOURCE[normalizeBudgetLineKind(l.line_kind as string | null)] as DerivedClaim['source'],
    categoryId:   (l.category_id as string | null) ?? null,
    categoryName: ((l.budget_categories as Record<string, unknown> | null)?.name as string) ?? null,
    itemId:       (l.item_id as string | null) ?? null,
    itemName:     ((l.budget_items as Record<string, unknown> | null)?.name as string) ?? null,
  }));
}

export async function getRepTeamMoneyIn(programYearId: string): Promise<RepTeamMoneyIn[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_money_in')
    .select(MONEY_IN_SELECT)
    .eq('program_year_id', programYearId)
    .order('received_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamMoneyIn);
}

export async function getRepTeamMoneyInRecord(id: string): Promise<RepTeamMoneyIn | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_money_in')
    .select(MONEY_IN_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamMoneyIn(data) : null;
}

/**
 * Record money arriving, and put it on the team's books the same day.
 *
 * ⚠ THE LEDGER ENTRY IS WRITTEN FIRST AND ITS ID IS KEPT. Migration 236 exists because the expense
 * path created an entry and threw the id away for months, leaving deletes to guess by matching on
 * a description. This table stores the link from birth, so a delete is exact and a rename can
 * never orphan a posted entry.
 *
 * ⚠ CASH ON HAND, NOT COLLECTIONS AND NOT FUNDING. A refund raises the team's cash on the day it
 * arrived (money-back plan §4.4). It is not player dues, so it never reaches the Collections
 * figure, and it is not expected funding, so it never lowers what families are asked for.
 */
export async function createRepTeamMoneyIn(
  fields: {
    programYearId: string;
    teamId: string;
    orgId: string;
    kind: MoneyInKind;
    amount: number;
    receivedDate: string;
    /** The CALLER validates the item is one this team can see and derives the category from it. */
    budgetItemId?: string | null;
    budgetCategoryId?: string | null;
    description?: string | null;
    notes?: string | null;
    receivedFrom?: MoneyInSource | null;
    createdBy?: string | null;
  },
  /** For the ledger entry: the team's own book, and what to call the line in it. */
  team: { id: string; orgId: string; name: string },
  itemName: string | null,
): Promise<RepTeamMoneyIn> {
  const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
  const entry = await createEntry(ledger.id, {
    entryDate:   fields.receivedDate,
    description: moneyInEntryDescription({ kind: fields.kind, description: fields.description ?? null }, itemName),
    amount:      fields.amount,
    entryType:   'income',
    status:      'posted',
    category:    itemName,
    notes:       fields.notes ?? null,
  }, fields.createdBy ?? '');

  const { data, error } = await supabaseAdmin
    .from('rep_team_money_in')
    .insert({
      program_year_id:     fields.programYearId,
      team_id:             fields.teamId,
      org_id:              fields.orgId,
      entry_kind:          fields.kind,
      amount:              fields.amount,
      received_date:       fields.receivedDate,
      budget_item_id:      fields.budgetItemId ?? null,
      budget_category_id:  fields.budgetCategoryId ?? null,
      description:         fields.description ?? null,
      notes:               fields.notes ?? null,
      received_from:       fields.receivedFrom ?? null,
      accounting_entry_id: entry.id,
      created_by:          fields.createdBy ?? null,
    })
    .select(MONEY_IN_SELECT)
    .single();

  if (error) {
    /* The entry is already posted; a failed insert would leave it in the club's ledger with
       nothing to explain it. Void it before surfacing the failure.
       ⚠ AND IF THE VOID ALSO FAILS, SAY SO — do not swallow it (/review, concurrency + data
       lenses). Both failures usually share one cause, so this is the likely case, not the exotic
       one: the coach sees "save failed", retries, succeeds — and the first entry stays posted
       forever, inflating cash on hand with no record pointing at it and nothing able to find it.
       The compensation is best-effort by nature; being told it did not happen is not. */
    let cleanup = '';
    try {
      await voidEntry(entry.id, ledger.id);
    } catch {
      cleanup = ` A ledger entry for ${fields.amount} was posted and could NOT be reversed `
        + `(entry ${entry.id}) — void it in the club ledger before re-entering this.`;
    }
    throw new Error(`${(error as { message?: string }).message ?? 'Could not save this record.'}${cleanup}`);
  }
  return mapRepTeamMoneyIn(data);
}

/**
 * Edit a money-in record, keeping its ledger entry honest.
 *
 * ⚠ NOTHING HERE IS LOCKED, and the contrast with an expense is deliberate. A paid expense's
 * amount locks because reversing and re-posting is the only correct way to change money that has
 * settled — its entry may be one of two halves, months apart, possibly matched rather than linked.
 * A money-in record posts exactly ONE entry and always knows its id, so correcting a typo is a
 * single update to both rows and cannot leave the books ambiguous. Re-filing which item it points
 * at moves no money at all (money-back plan §6.6: locking it would make delete-and-re-enter the
 * only way to fix a label).
 */
export async function updateRepTeamMoneyIn(
  record: RepTeamMoneyIn,
  fields: {
    amount?: number;
    receivedDate?: string;
    budgetItemId?: string | null;
    budgetCategoryId?: string | null;
    description?: string | null;
    notes?: string | null;
    receivedFrom?: MoneyInSource | null;
  },
  team: { id: string; orgId: string; name: string },
  itemName: string | null,
): Promise<RepTeamMoneyIn> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.amount !== undefined)           patch.amount = fields.amount;
  if (fields.receivedDate !== undefined)     patch.received_date = fields.receivedDate;
  if (fields.budgetItemId !== undefined)     patch.budget_item_id = fields.budgetItemId;
  if (fields.budgetCategoryId !== undefined) patch.budget_category_id = fields.budgetCategoryId;
  if (fields.description !== undefined)      patch.description = fields.description;
  if (fields.notes !== undefined)            patch.notes = fields.notes;
  if (fields.receivedFrom !== undefined)     patch.received_from = fields.receivedFrom;

  const { data, error } = await supabaseAdmin
    .from('rep_team_money_in')
    .update(patch)
    .eq('id', record.id)
    .select(MONEY_IN_SELECT)
    .single();
  if (error) throw error;
  const updated = mapRepTeamMoneyIn(data);

  /* The posted entry follows the record. Left alone, an edited amount would show one figure on the
     Money screens and another on cash on hand — two pages disagreeing about the same dollar, which
     is the whole class of defect this repo's shared-arithmetic modules exist to prevent. */
  if (updated.accountingEntryId) {
    const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
    await updateEntry(updated.accountingEntryId, ledger.id, {
      entryDate:   updated.receivedDate,
      description: moneyInEntryDescription(updated, itemName),
      amount:      updated.amount,
      category:    itemName,
      notes:       updated.notes,
    });
  }
  return updated;
}

/**
 * Delete a money-in record, taking the money back off the books.
 *
 * Order matters, and it is the OPPOSITE risk from an expense: void the entry FIRST, so a failure
 * leaves the coach with a row they can still act on rather than a posted entry nothing explains.
 */
export async function deleteRepTeamMoneyIn(
  record: RepTeamMoneyIn,
  team: { id: string; orgId: string; name: string },
): Promise<{ reversedAmount: number }> {
  let reversed = 0;
  if (record.accountingEntryId) {
    const ledger = await getOrCreateRepTeamLedger(team.orgId, team.id);
    await voidEntry(record.accountingEntryId, ledger.id);
    reversed = record.amount;
  }
  const { error } = await supabaseAdmin
    .from('rep_team_money_in')
    .delete()
    .eq('id', record.id);
  if (error) throw error;
  return { reversedAmount: reversed };
}

// ── Org Payees ────────────────────────────────────────────────────────────────

function mapOrgPayee(r: any): OrgPayee {
  return {
    id:        r.id,
    orgId:     r.org_id,
    teamId:    r.team_id ?? null,
    name:      r.name,
    notes:     r.notes ?? null,
    isActive:  r.is_active,
    sharedWithTeams: r.shared_with_teams === true,
    sharedAt:  r.shared_at ?? null,
    createdBy: r.created_by ?? null,
    createdAt: r.created_at,
  };
}

/**
 * Payment methods already used on the given teams' expenses and payables, with how often.
 *
 * ⚠ THERE IS NO PAYMENT-METHOD TABLE, and deliberately so (owner review 2026-08-15, Q5). The list a
 * coach picks from is DERIVED from what has actually been recorded, so using a method is the only
 * way to "save" one — no library to curate, no migration, and no second place for the same fact to
 * drift out of step with the records themselves. The seeded common methods are merged on top by
 * `mergePaymentMethods` in lib/payment-methods.ts; this function knows only about usage.
 *
 * ⚠ SCOPED TO NAMED TEAMS, NOT TO THE WHOLE ORG — the caller passes the teams the coach is actually
 * assigned to. An earlier draft took only `orgId`, on the reasoning that a club wants one shared
 * vocabulary. That reasoning was right but the mechanism was wrong: `payment_method` is FREE TEXT
 * up to 100 characters, so an org-wide read hands a coach on one team the exact strings coaches on
 * every other team typed — cheque numbers, account references, whatever someone put there. Caught
 * by the security lens, 2026-08-15. Cross-team sharing in this product is opt-in and sanitised (see
 * the Club Shared Book); a suggestions dropdown had quietly become neither.
 *
 * The shared vocabulary comes from the SEED LIST instead, which is the part that was actually doing
 * that job: every club starts from the same canonical spellings, and each coach's own history
 * personalises on top. Nothing of value was lost by narrowing this.
 *
 * ⚠ The 2000-row ceiling is a cost guard, not a correctness one: it caps how much a very large club
 * reads to populate one dropdown. It biases toward whatever Postgres returns first, which is fine
 * for suggestions but would NOT be fine if this ever backed a report.
 */
export async function listPaymentMethodUsage(
  orgId: string,
  teamIds: string[],
): Promise<{ name: string; count: number }[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_expenses')
    .select('payment_method')
    .eq('org_id', orgId)
    .in('team_id', teamIds)
    .not('payment_method', 'is', null)
    .limit(2000);
  if (error) throw error;

  // Exact-string counts. Case-folding is the caller's business.
  const counts = new Map<string, number>();
  for (const row of (data ?? []) as { payment_method: string | null }[]) {
    const name = row.payment_method?.trim();
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()].map(([name, count]) => ({ name, count }));
}

/**
 * THE CLUB'S picker search — every club payee (`team_id IS NULL`), shared with teams or not: the club's own
 * books may name any of them. ⚠ Never a team's: a team's picker is `searchTeamPayees` (lib/team-payees.ts),
 * which sees only the club payees the club SHARED plus the team's own (Ledger Parity D7). Before mig 316 this
 * took a team id and listed every club payee to every coach.
 */
export async function searchOrgPayees(orgId: string, q: string): Promise<OrgPayee[]> {
  let query = supabaseAdmin
    .from('org_payees')
    .select('*')
    .eq('org_id', orgId)
    .is('team_id', null)
    .eq('is_active', true)
    .order('name', { ascending: true })
    .limit(30);

  if (q.trim()) query = query.ilike('name', `%${q.trim()}%`);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapOrgPayee);
}

export async function createOrgPayee(fields: {
  orgId: string;
  name: string;
  teamId?: string | null;
  notes?: string | null;
  createdBy?: string | null;
}): Promise<OrgPayee> {
  const { data, error } = await supabaseAdmin
    .from('org_payees')
    .insert({
      org_id:     fields.orgId,
      team_id:    fields.teamId ?? null,
      name:       fields.name.trim(),
      notes:      fields.notes ?? null,
      created_by: fields.createdBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapOrgPayee(data);
}

// ── Rep Dues: bulk replace installments ──────────────────────────────────────

export async function replaceRepDuesInstallments(
  scheduleId: string,
  playerId: string,
  installments: Array<{ installmentNumber: number; amount: number; dueDate: string }>,
  orgId: string,
  teamId: string,
): Promise<RepPlayerDuesInstallment[]> {
  const { error: delError } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .delete()
    .eq('schedule_id', scheduleId);
  if (delError) throw delError;

  if (!installments.length) return [];

  const rows = installments.map(i => ({
    schedule_id: scheduleId,
    player_id: playerId,
    installment_number: i.installmentNumber,
    amount: i.amount,
    due_date: i.dueDate,
    org_id: orgId,
    team_id: teamId,
  }));

  const { data, error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .insert(rows)
    .select();
  if (error) throw error;
  return (data ?? []).map(mapRepPlayerDuesInstallment);
}

// ── Rep Dues: upsert schedule + replace installments ─────────────────────────

export async function upsertRepPlayerDuesSchedule(fields: {
  programYearId: string;
  playerId: string;
  teamId: string;
  orgId: string;
  totalAmount: number;
  notes: string | null;
  installments: Array<{ installmentNumber: number; amount: number; dueDate: string }>;
}): Promise<{ schedule: RepPlayerDuesSchedule; installments: RepPlayerDuesInstallment[] }> {
  const existing = await getRepPlayerDuesSchedule(fields.playerId, fields.programYearId);

  let schedule: RepPlayerDuesSchedule;
  if (existing) {
    schedule = await updateRepPlayerDuesSchedule(existing.id, {
      totalAmount: fields.totalAmount,
      notes: fields.notes,
    });
  } else {
    schedule = await createRepPlayerDuesSchedule({
      programYearId: fields.programYearId,
      playerId: fields.playerId,
      teamId: fields.teamId,
      orgId: fields.orgId,
      totalAmount: fields.totalAmount,
      notes: fields.notes,
    });
  }

  const newInstallments = await replaceRepDuesInstallments(schedule.id, fields.playerId, fields.installments, fields.orgId, fields.teamId);
  return { schedule, installments: newInstallments };
}

// ── Rep Allocations: splits for a team ───────────────────────────────────────

export interface RepAllocationSplitWithInstallments {
  id: string;
  allocationId: string;
  allocationDescription: string;
  teamId: string;
  programYearId: string;
  amount: number;
  splitMethod: string;
  splitValue: number;
  paymentSchedule: string;
  notes: string | null;
  /** What the coach filed this share under, in the TEAM's taxonomy (mig 250). Null until filed. */
  budgetCategoryId: string | null;
  budgetItemId: string | null;
  /** ⚠ The NAMES come with the row, joined — see the note on the reader below. */
  budgetCategoryName: string | null;
  budgetItemName: string | null;
  installments: RepAllocationInstallment[];
}

/**
 * A team's share of every club allocation **in one season**, with the words behind its ids.
 *
 * ⚠⚠ `programYearId` IS REQUIRED, AND ITS ABSENCE WAS A LIVE DEFECT (money redesign P4,
 * 2026-08-17). This read was team-LIFETIME while Cash on hand, the register and the season
 * close-out pot were all season-scoped — so on any team past its first year the Allocations tab's
 * own "Total allocated" tile and the Money overview described the same team and disagreed. Nothing
 * put the two on one screen, which is the only reason it went unnoticed; the merged Club tab is
 * exactly the screen that would. Same defect, same day, same fix as the request list.
 *
 * ⚠ TWO QUERIES, NOT 2+N AND NOT 3. This used to fire one installments query PER SPLIT inside a
 * loop, and read the description of EVERY cost allocation in the database — no org filter, no id
 * filter. It then briefly grew a THIRD wave to look up budget words by id. All three joins now ride
 * the splits select, which PostgREST resolves server-side.
 *
 * ⚠⚠ THE NAMES ARE JOINED HERE RATHER THAN LOOKED UP BY EACH CALLER, and that is the point
 * (`/simplify`, reuse + simplification lenses, 2026-08-17). Three routes had each hand-rolled the
 * same "collect ids → select budget_items + budget_categories → build two Maps" block, and the
 * register route one directory over carries a comment saying exactly why that is a trap: *"two ways
 * of turning an item id into a word is how the two halves of a table start disagreeing."* One
 * reader, one answer.
 */
/** The splits select every club-bill reader uses: the bill's description and the team's budget words ride along. */
export const REP_ALLOCATION_SPLIT_SELECT = '*, rep_cost_allocations(description), budget_items(name), budget_categories(name)';

/** One split row (read with `REP_ALLOCATION_SPLIT_SELECT`) and its installments, as every reader returns it. */
export function mapRepAllocationSplitWithInstallments(s: Record<string, any>, installments: RepAllocationInstallment[]): RepAllocationSplitWithInstallments {
  return {
    id: s.id,
    allocationId: s.allocation_id,
    allocationDescription: (s.rep_cost_allocations?.description as string) ?? '',
    teamId: s.team_id,
    programYearId: s.program_year_id,
    amount: Number(s.amount),
    splitMethod: s.split_method,
    splitValue: Number(s.split_value),
    paymentSchedule: s.payment_schedule,
    notes: s.notes ?? null,
    budgetCategoryId: s.budget_category_id ?? null,
    budgetItemId: s.budget_item_id ?? null,
    budgetCategoryName: (s.budget_categories?.name as string) ?? null,
    budgetItemName: (s.budget_items?.name as string) ?? null,
    installments,
  };
}

export async function getRepAllocationSplitsForTeam(
  teamId: string,
  programYearId: string,
): Promise<RepAllocationSplitWithInstallments[]> {
  const { data: splitData, error: splitError } = await supabaseAdmin
    .from('rep_allocation_splits')
    .select(REP_ALLOCATION_SPLIT_SELECT)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .order('created_at');
  if (splitError) throw splitError;
  const splits = (splitData ?? []) as Array<Record<string, any>>;
  if (splits.length === 0) return [];

  const { data: instData, error: instError } = await supabaseAdmin
    .from('rep_allocation_installments')
    .select('*')
    .in('split_id', splits.map(s => s.id as string))
    .order('installment_number');
  if (instError) throw instError;

  const bySplit = new Map<string, RepAllocationInstallment[]>();
  for (const raw of instData ?? []) {
    const inst = mapRepAllocationInstallment(raw);
    const list = bySplit.get(inst.splitId);
    if (list) list.push(inst); else bySplit.set(inst.splitId, [inst]);
  }

  return splits.map(s => mapRepAllocationSplitWithInstallments(s, bySplit.get(s.id) ?? []));
}

// ── 6M: Due reminder helpers ──────────────────────────────────────────────────

import type {
  RepDueReminderCandidate,
  RepAllocationReminderCandidate,
  RepPastProgramYear,
  RepTeamHistoryYear,
  PlatformUser,
} from './types';

export async function getDueReminderCandidates(
  teamId: string,
  /** `null` — no forward cutoff at all (the per-family "Remind this family" button, owner ruling
   *  2026-09-21: an explicit click reaches an installment however far off it is). A number bounds
   *  the team-wide sends (past due, or due within this many days) as before. */
  daysAhead: number | null,
  window?: 30 | 7,
  /**
   * `includeRecentlyReminded` keeps the installments the 7-day courtesy would skip, each marked
   * `recentlyReminded: true`, so ONE read answers both "who is emailed today" and "who is being
   * held back" (the Send-due-reminders confirmation, owner D3 2026-09-04). ⚠ A sender that passes
   * it MUST filter the flag out before sending — the coach route does; a send that ignores the
   * courtesy re-duns a family twice in a week.
   */
  opts: { includeRecentlyReminded?: boolean } = {},
): Promise<RepDueReminderCandidate[]> {
  const programYear = await getActiveRepProgramYear(teamId);
  if (!programYear) return [];

  const { data: schedules, error: sErr } = await supabaseAdmin
    .from('rep_player_dues_schedules')
    .select('id, player_id, total_amount')
    .eq('program_year_id', programYear.id);
  if (sErr) throw sErr;
  if (!schedules?.length) return [];

  const scheduleIds = schedules.map((s: any) => s.id);

  const { data: allInst, error: iErr } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .select('*')
    .in('schedule_id', scheduleIds);
  if (iErr) throw iErr;
  const allInstallments: any[] = allInst ?? [];

  // Total installment count per schedule (for "N of M" display)
  const totalBySchedule: Record<string, number> = {};
  for (const i of allInstallments) {
    totalBySchedule[i.schedule_id] = (totalBySchedule[i.schedule_id] ?? 0) + 1;
  }

  // Coverage from recorded payments (mig 232), then credits over the remainders (owner model
  // 2026-08-14) — a reminder chases what the family is actually asked to SEND: never a face
  // value, and never a dollar their fundraising already covered. Allocation runs over each
  // player's WHOLE schedule, then the window filter below picks which remainders get chased.
  const [{ data: payRows, error: payErr }, seasonCredits, seasonPayouts] = await Promise.all([
    supabaseAdmin
      .from('rep_dues_payments')
      .select('id, player_id, amount, received_date, created_at')
      .eq('program_year_id', programYear.id),
    getRepDuesCreditsByProgramYear(programYear.id),
    getRepDuesPayoutsByProgramYear(programYear.id),
  ]);
  if (payErr) throw payErr;
  const paidOutByPlayer = totalsByPlayer(seasonPayouts);
  const paysByPlayer = new Map<string, any[]>();
  for (const p of payRows ?? []) {
    if (!paysByPlayer.has(p.player_id)) paysByPlayer.set(p.player_id, []);
    paysByPlayer.get(p.player_id)!.push(p);
  }
  const creditsByPlayer = groupByPlayer(seasonCredits);
  const instsBySchedule = new Map<string, any[]>();
  for (const i of allInstallments) {
    if (!instsBySchedule.has(i.schedule_id)) instsBySchedule.set(i.schedule_id, []);
    instsBySchedule.get(i.schedule_id)!.push(i);
  }
  const toSendById = new Map<string, number>();
  const creditAppliedById = new Map<string, number>();
  const creditNoteById = new Map<string, string | null>();
  for (const s of schedules as any[]) {
    const insts = instsBySchedule.get(s.id) ?? [];
    if (!insts.length) continue;
    const { position } = deriveDuesPosition({
      installments: insts.map((i: any) => ({ id: i.id, installmentNumber: i.installment_number, amount: Number(i.amount), paidAt: i.paid_at ?? null })),
      payments: (paysByPlayer.get(s.player_id) ?? []).map((p: any) => ({ id: p.id, amount: Number(p.amount), receivedDate: p.received_date, createdAt: p.created_at })),
      credits: creditsByPlayer.get(s.player_id) ?? [],
      paidOut: paidOutByPlayer.get(s.player_id) ?? 0,
      mode: programYear.creditApplication,
    });
    for (const c of position.perInstallment) {
      toSendById.set(c.installmentId, c.toSend);
      creditAppliedById.set(c.installmentId, c.creditApplied);
      const notes = [...new Set(c.sources.map(src => src.description).filter(Boolean))] as string[];
      creditNoteById.set(c.installmentId, notes.length === 1 ? notes[0] : null);
    }
  }
  const remainingOf = (i: any) => toSendById.get(i.id) ?? Number(i.amount);

  const today = new Date();
  // Reminder window is a CALENDAR question — anchor on the org timezone, not the
  // runtime's, which is UTC in production and rolls over at ~8 PM Toronto.
  const todayStr = tournamentToday();
  const cutoffStr = daysAhead === null ? null : addCalendarDays(todayStr, daysAhead);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const candidates = allInstallments.filter(i => {
    if (i.paid_at) return false;
    // Fully covered but the projection hasn't stamped yet (or a zero-remainder edge): nothing
    // to chase — a reminder for $0.00 tells a family the books are wrong.
    if (remainingOf(i) <= 0.005) return false;
    if (cutoffStr !== null && i.due_date > cutoffStr) return false;
    // Past-due installments belong to the coach's AD-HOC send only (owner call 2026-08-14):
    // a coach pressing the button means "chase everything owed now". The automated 30/7 waves
    // stay forward-looking — they are proximity notices, and folding past-due into them would
    // re-dun every behind family on the sweep's schedule instead of the coach's.
    if (window !== undefined && i.due_date < todayStr) return false;
    // The 7-day courtesy — window-specific sent column, falling back to legacy reminder_sent_at.
    // Filtered here unless the caller asked to see the held-back rows flagged instead.
    if (!opts.includeRecentlyReminded && recentlyReminded(i)) return false;
    return true;
  });
  function recentlyReminded(i: any): boolean {
    const stamp = window === 30 ? i.reminder_30_sent_at : window === 7 ? i.reminder_7_sent_at : i.reminder_sent_at;
    return !!stamp && new Date(stamp) >= sevenDaysAgo;
  }

  if (!candidates.length) return [];

  const playerIds = [...new Set(candidates.map((c: any) => c.player_id))];
  const { data: players, error: pErr } = await supabaseAdmin
    .from('rep_roster_players')
    .select('id, player_first_name, player_last_name, guardian_first_name, guardian_last_name, guardian_email')
    .in('id', playerIds);
  if (pErr) throw pErr;
  const playerMap = new Map((players ?? []).map((p: any) => [p.id, p]));

  const team = await getRepTeam(teamId);

  return candidates.map((i: any) => {
    const p = playerMap.get(i.player_id);
    return {
      installmentId: i.id,
      scheduleId: i.schedule_id,
      playerId: i.player_id,
      playerFirstName: p?.player_first_name ?? '',
      playerLastName: p?.player_last_name ?? '',
      guardianFirstName: p?.guardian_first_name ?? null,
      guardianLastName: p?.guardian_last_name ?? null,
      guardianEmail: p?.guardian_email ?? null,
      teamId,
      teamName: team?.name ?? '',
      installmentNumber: i.installment_number,
      totalInstallments: totalBySchedule[i.schedule_id] ?? 1,
      amount: Number(i.amount),
      remainingAmount: remainingOf(i),
      creditApplied: creditAppliedById.get(i.id) ?? 0,
      creditNote: creditNoteById.get(i.id) ?? null,
      dueDate: i.due_date,
      overdue: i.due_date < todayStr,
      recentlyReminded: recentlyReminded(i),
    };
  });
}

export async function markInstallmentsReminderSent(installmentIds: string[]): Promise<void> {
  if (!installmentIds.length) return;
  const { error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .update({ reminder_sent_at: new Date().toISOString() })
    .in('id', installmentIds);
  if (error) throw error;
}

export async function markInstallments30ReminderSent(installmentIds: string[]): Promise<void> {
  if (!installmentIds.length) return;
  const { error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .update({ reminder_30_sent_at: new Date().toISOString() })
    .in('id', installmentIds);
  if (error) throw error;
}

export async function markInstallments7ReminderSent(installmentIds: string[]): Promise<void> {
  if (!installmentIds.length) return;
  const { error } = await supabaseAdmin
    .from('rep_player_dues_installments')
    .update({ reminder_7_sent_at: new Date().toISOString() })
    .in('id', installmentIds);
  if (error) throw error;
}

/** The team-wide credits setting (owner Call 2, mig 233) — how credits meet bills. */
export async function setCreditApplicationMode(
  programYearId: string,
  mode: import('./dues-credits').CreditApplicationMode,
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_program_years')
    .update({ credit_application: mode })
    .eq('id', programYearId);
  if (error) throw error;
}

/**
 * The team's standard share a player keeps of what they raise or bring in (mig 237).
 *
 * ⚠ FORWARD-LOOKING ONLY. This value seeds the new-fundraiser and new-sponsor forms and reaches
 * nothing that already exists — every logged entry snapshots the rate it was logged at, which is
 * what stops a settings change from silently revaluing a credit already sitting on a family's
 * bill. There is deliberately no backfill here and there must never be one.
 */
export async function setDefaultPlayerCreditPercent(programYearId: string, percent: number): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_program_years')
    .update({ default_player_credit_percent: percent })
    .eq('id', programYearId);
  if (error) throw error;
}

/**
 * The season's opening balance, and where it came from (mig 262).
 *
 * ⚠⚠ IT MOVES CASH ON HAND, AND THAT IS THE WHOLE POINT — the register's first line, the Months
 * report's running balances and the Money hub's cash figure all start from it. There is deliberately
 * no validation of "does this match last season's close": a coach correcting a handoff knows
 * something the product cannot see (they settled up in cash, they forgave a balance), which is the
 * same reason unsettled money WARNS and never blocks.
 *
 * ⚠ `null` CLEARS IT, and clearing is not setting zero: a season that carries nothing shows no
 * opening line at all, which is what a first season should look like.
 */
/**
 * The NAME of the season an opening balance was carried from — the provenance line a coach reads
 * ("Carried from the 2026 Season when this one was started").
 *
 * ⚠ THE NAME, NOT THE SEASON. Three surfaces want this one word and none of them wants the row: a
 * full `getRepProgramYear` here would put a second program year on every money payload, where the
 * next reader would reasonably assume it was live. Returns null when nothing was carried, and when
 * the source season has since been deleted — the money stayed either way (`ON DELETE SET NULL`),
 * and "carried forward" with no name is a truer line than a dangling one.
 */
export async function getSeasonName(programYearId: string | null): Promise<string | null> {
  if (!programYearId) return null;
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('name')
    .eq('id', programYearId)
    .maybeSingle();
  if (error) throw error;
  return (data?.name as string | null) ?? null;
}

export async function setSeasonOpeningBalance(
  programYearId: string,
  amount: number | null,
  fromYearId: string | null = null,
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_program_years')
    .update({ opening_balance: amount, opening_balance_from_year_id: fromYearId })
    .eq('id', programYearId);
  if (error) throw error;
}

export async function setAutoRemindersEnabled(programYearId: string, enabled: boolean): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_program_years')
    .update({ auto_reminders_enabled: enabled })
    .eq('id', programYearId);
  if (error) throw error;
}

export async function getAllocationReminderCandidates(
  orgId: string,
  daysAhead: number,
): Promise<RepAllocationReminderCandidate[]> {
  const today = new Date();
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() + daysAhead);
  // Reminder window is a CALENDAR question — anchor on the org timezone, not the
  // runtime's, which is UTC in production and rolls over at ~8 PM Toronto.
  const todayStr = tournamentToday();
  const cutoffStr = addCalendarDays(todayStr, daysAhead);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Load all active splits for the org
  const { data: splits, error: sErr } = await supabaseAdmin
    .from('rep_allocation_splits')
    .select('id, allocation_id, team_id')
    .eq('org_id', orgId);
  if (sErr) throw sErr;
  if (!splits?.length) return [];

  const splitIds = splits.map((s: any) => s.id);
  const splitMap = new Map(splits.map((s: any) => [s.id, s]));

  // Load allocation descriptions
  const allocationIds = [...new Set(splits.map((s: any) => s.allocation_id))];
  const { data: allocations, error: aErr } = await supabaseAdmin
    .from('rep_cost_allocations')
    .select('id, description')
    .in('id', allocationIds);
  if (aErr) throw aErr;
  const allocMap = new Map((allocations ?? []).map((a: any) => [a.id, a]));

  // Load unpaid installments due in window
  const { data: installments, error: iErr } = await supabaseAdmin
    .from('rep_allocation_installments')
    .select('*')
    .in('split_id', splitIds)
    .is('paid_at', null)
    .gte('due_date', todayStr)
    .lte('due_date', cutoffStr);
  if (iErr) throw iErr;
  if (!installments?.length) return [];

  // Total installments per split
  const { data: allInstCount, error: cErr } = await supabaseAdmin
    .from('rep_allocation_installments')
    .select('split_id')
    .in('split_id', splitIds);
  if (cErr) throw cErr;
  const totalBySplit: Record<string, number> = {};
  for (const r of allInstCount ?? []) {
    totalBySplit[r.split_id] = (totalBySplit[r.split_id] ?? 0) + 1;
  }

  // Load team names
  const teamIds = [...new Set(splits.map((s: any) => s.team_id))];
  const { data: teams, error: tErr } = await supabaseAdmin
    .from('rep_teams')
    .select('id, name')
    .in('id', teamIds);
  if (tErr) throw tErr;
  const teamMap = new Map((teams ?? []).map((t: any) => [t.id, t]));

  return installments
    .filter((i: any) => {
      if (i.reminder_sent_at && new Date(i.reminder_sent_at) >= sevenDaysAgo) return false;
      return true;
    })
    .map((i: any) => {
      const split = splitMap.get(i.split_id);
      const alloc = allocMap.get(split?.allocation_id);
      const team = teamMap.get(split?.team_id);
      return {
        installmentId: i.id,
        splitId: i.split_id,
        teamId: split?.team_id ?? '',
        teamName: team?.name ?? '',
        allocationDescription: alloc?.description ?? '',
        installmentNumber: i.installment_number,
        totalInstallments: totalBySplit[i.split_id] ?? 1,
        amount: Number(i.amount),
        dueDate: i.due_date,
      };
    });
}

export async function markAllocationReminderSent(installmentIds: string[]): Promise<void> {
  if (!installmentIds.length) return;
  const { error } = await supabaseAdmin
    .from('rep_allocation_installments')
    .update({ reminder_sent_at: new Date().toISOString() })
    .in('id', installmentIds);
  if (error) throw error;
}

// ── 6N: Past program year helpers ─────────────────────────────────────────────

export async function getRepPastProgramYears(orgId: string, scopeTeamIds?: string[]): Promise<RepPastProgramYear[]> {
  let yearsQuery = supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('org_id', orgId)
    .in('status', ['completed', 'archived'])
    .order('year', { ascending: false });
  // Any list filters, an empty one to nothing (a limited member whose levels have no teams sees no past season; Stage 3a).
  if (scopeTeamIds) yearsQuery = yearsQuery.in('team_id', scopeTeamIds);
  const { data: years, error: yErr } = await yearsQuery;
  if (yErr) throw yErr;
  if (!years?.length) return [];

  const teamIds = [...new Set(years.map((y: any) => y.team_id))];
  const { data: teams, error: tErr } = await supabaseAdmin
    .from('rep_teams')
    .select('id, name, color, division')
    .in('id', teamIds);
  if (tErr) throw tErr;
  const teamMap = new Map((teams ?? []).map((t: any) => [t.id, t]));

  const yearIds = years.map((y: any) => y.id);
  const { data: rosterCounts, error: rErr } = await supabaseAdmin
    .from('rep_roster_players')
    .select('program_year_id, status')
    .in('program_year_id', yearIds);
  if (rErr) throw rErr;
  // THE ROSTER RULE (lib/team-season-figures.ts, Club Tier B08): this counted inactive players and
  // call-ups too, so a past season read more players than it ever had on the team.
  const countMap: Record<string, number> = {};
  for (const r of rosterCounts ?? []) {
    if (!countsOnRoster(r)) continue;
    countMap[r.program_year_id] = (countMap[r.program_year_id] ?? 0) + 1;
  }

  return years.map((y: any) => {
    const t = teamMap.get(y.team_id);
    return {
      id: y.id,
      teamId: y.team_id,
      teamName: t?.name ?? '',
      teamColor: t?.color ?? null,
      teamDivision: t?.division ?? null,
      orgId: y.org_id,
      name: y.name,
      year: y.year,
      status: y.status,
      playedAs: playedAsName({ teamName: y.team_name }, { name: t?.name ?? '' }),
      rosterCount: countMap[y.id] ?? 0,
      createdAt: y.created_at,
      updatedAt: y.updated_at,
    };
  });
}

export async function getRepTeamHistory(teamId: string): Promise<RepTeamHistoryYear[]> {
  const team = await getRepTeam(teamId);
  if (!team) return [];

  const { data: years, error: yErr } = await supabaseAdmin
    .from('rep_program_years')
    .select('*')
    .eq('team_id', teamId)
    .in('status', ['completed', 'archived'])
    // Newest first; created_at breaks ties so two seasons sharing a `year` order deterministically
    // (the "this season vs last" comparison + the Overview "Last season" tile take history[0]).
    .order('year', { ascending: false })
    .order('created_at', { ascending: false });
  if (yErr) throw yErr;
  if (!years?.length) return [];

  const yearIds = years.map((y: any) => y.id);

  const [rosterRes, eventRes, tryoutRes] = await Promise.all([
    supabaseAdmin.from('rep_roster_players').select('program_year_id, status').in('program_year_id', yearIds),
    supabaseAdmin
      .from('rep_team_events')
      .select('program_year_id, event_type, is_scrimmage, result, status')
      .in('program_year_id', yearIds)
      // The CANONICAL record rule (lib/season-wrapped.ts `countsTowardRecord`): league + tournament
      // + legacy external_tournament, and NOT a scrimmage — which since mig 306 is a Game with the
      // box ticked, hence the `is_scrimmage` clause beside the kind list. This tally previously used
      // its own set (scrimmage in, tournament_game out) and could disagree with the Overview/Wrapped.
      // ⚠ `status` rides along so CANCELLED games can be dropped below. Cancelling an event keeps
      // its row (dimmed + badged) and does NOT clear a score already entered, so without this a
      // called-off game a coach had scored stayed in this record — while Wrapped, Season's End and
      // the masthead all excluded it. One win too many, on the history page only (/review 2026-08-02).
      // Filtered in JS, not as a SQL `.neq`, to match `computeSeasonWrapped`'s predicate exactly.
      .in('event_type', WRAPPED_RECORD_EVENT_TYPES)
      .eq('is_scrimmage', false)
      .not('result', 'is', null),
    supabaseAdmin
      .from('rep_tryout_registrations')
      .select('program_year_id, status')
      .in('program_year_id', yearIds),
  ]);
  if (rosterRes.error) throw rosterRes.error;
  if (eventRes.error) throw eventRes.error;
  if (tryoutRes.error) throw tryoutRes.error;

  // THE TWO RULES (lib/team-season-figures.ts, Club Tier B08): the roster counts players ACTIVE on
  // the season (this counted inactive players and call-ups too); the record counts finalized games
  // that count. The SQL above only narrows the rows — the rules decide.
  const rosterCount: Record<string, number> = {};
  for (const r of rosterRes.data ?? []) {
    if (!countsOnRoster(r)) continue;
    rosterCount[r.program_year_id] = (rosterCount[r.program_year_id] ?? 0) + 1;
  }

  const gamesByYear = new Map<string, { eventType: string; isScrimmage: boolean; result: string | null; status: string }[]>();
  for (const e of eventRes.data ?? []) {
    const list = gamesByYear.get(e.program_year_id) ?? [];
    list.push({ eventType: e.event_type, isScrimmage: !!e.is_scrimmage, result: e.result, status: e.status });
    gamesByYear.set(e.program_year_id, list);
  }
  const wins: Record<string, number> = {};
  const losses: Record<string, number> = {};
  const ties: Record<string, number> = {};
  for (const [yearId, games] of gamesByYear) {
    const tally = seasonRecordOf(games);
    wins[yearId] = tally.w; losses[yearId] = tally.l; ties[yearId] = tally.t;
  }

  const tryoutTotal: Record<string, number> = {};
  const tryoutAccepted: Record<string, number> = {};
  for (const t of tryoutRes.data ?? []) {
    tryoutTotal[t.program_year_id] = (tryoutTotal[t.program_year_id] ?? 0) + 1;
    if (t.status === 'accepted') {
      tryoutAccepted[t.program_year_id] = (tryoutAccepted[t.program_year_id] ?? 0) + 1;
    }
  }

  return years.map((y: any) => ({
    id: y.id,
    teamId: y.team_id,
    teamName: team.name,
    teamColor: team.color ?? null,
    teamDivision: team.division ?? null,
    orgId: y.org_id,
    name: y.name,
    year: y.year,
    status: y.status,
    playedAs: playedAsName({ teamName: y.team_name }, team),
    rosterCount: rosterCount[y.id] ?? 0,
    wins: wins[y.id] ?? 0,
    losses: losses[y.id] ?? 0,
    ties: ties[y.id] ?? 0,
    tryoutTotal: tryoutTotal[y.id] ?? 0,
    tryoutAccepted: tryoutAccepted[y.id] ?? 0,
    createdAt: y.created_at,
    updatedAt: y.updated_at,
  }));
}

/** The current (active/draft) season's record + counts, shaped like a history year for
 *  side-by-side "this season vs last" comparison. Accounting is layered on by the route
 *  (money-gated), not here. Null when the team has no active program year. */
export interface RepCurrentSeasonSummary {
  id: string;
  teamId: string;
  name: string;
  year: number;
  status: string;
  rosterCount: number;
  wins: number;
  losses: number;
  ties: number;
  tryoutTotal: number;
  tryoutAccepted: number;
}

export async function getRepCurrentSeasonSummary(teamId: string): Promise<RepCurrentSeasonSummary | null> {
  const py = await getActiveRepProgramYear(teamId);
  if (!py) return null;

  const [rosterRes, eventRes, tryoutRes] = await Promise.all([
    supabaseAdmin.from('rep_roster_players').select('id, status').eq('program_year_id', py.id),
    supabaseAdmin
      .from('rep_team_events')
      .select('event_type, is_scrimmage, result, status')
      .eq('program_year_id', py.id)
      // Same canonical record rule as getRepTeamHistory/Wrapped (lib/season-wrapped.ts) —
      // including dropping CANCELLED games that still carry a score (see the sibling above).
      .in('event_type', WRAPPED_RECORD_EVENT_TYPES)
      .eq('is_scrimmage', false)
      .not('result', 'is', null),
    supabaseAdmin.from('rep_tryout_registrations').select('status').eq('program_year_id', py.id),
  ]);
  if (rosterRes.error) throw rosterRes.error;
  if (eventRes.error) throw eventRes.error;
  if (tryoutRes.error) throw tryoutRes.error;

  // The two rules (lib/team-season-figures.ts) — the same ones the history above and the club read.
  const { w: wins, l: losses, t: ties } = seasonRecordOf((eventRes.data ?? []).map((e: any) => ({
    eventType: e.event_type, isScrimmage: !!e.is_scrimmage, result: e.result, status: e.status,
  })));

  const tryoutRows = tryoutRes.data ?? [];
  const tryoutAccepted = tryoutRows.filter((t: any) => t.status === 'accepted').length;

  return {
    id: py.id,
    teamId,
    name: py.name,
    year: py.year,
    status: py.status,
    rosterCount: rosterCountOf(rosterRes.data ?? []),
    wins,
    losses,
    ties,
    tryoutTotal: tryoutRows.length,
    tryoutAccepted,
  };
}

// ── Platform users ────────────────────────────────────────────────────────────

function mapPlatformUser(r: any): PlatformUser {
  return {
    id:          r.id,
    email:       r.email,
    displayName: r.display_name ?? null,
    role:        r.role,
    isActive:    r.is_active,
    invitedBy:   r.invited_by ?? null,
    createdAt:   r.created_at,
    updatedAt:   r.updated_at,
  };
}

export async function getPlatformUsers(): Promise<PlatformUser[]> {
  const { data, error } = await supabaseAdmin
    .from('platform_users')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) {
    console.error('[getPlatformUsers]', error);
    return [];
  }
  return (data ?? []).map(mapPlatformUser);
}

export async function createPlatformUser(fields: {
  email: string;
  displayName?: string | null;
  invitedBy?: string | null;
  role?: string;
}): Promise<PlatformUser> {
  const { data, error } = await supabaseAdmin
    .from('platform_users')
    .insert({
      email:        fields.email.toLowerCase(),
      display_name: fields.displayName ?? null,
      role:         fields.role ?? 'support',
      invited_by:   fields.invitedBy ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapPlatformUser(data);
}

export async function updatePlatformUser(id: string, fields: {
  displayName?: string | null;
  isActive?: boolean;
  role?: string;
}): Promise<PlatformUser> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (fields.displayName !== undefined) patch.display_name = fields.displayName;
  if (fields.isActive    !== undefined) patch.is_active    = fields.isActive;
  if (fields.role        !== undefined) patch.role         = fields.role;
  const { data, error } = await supabaseAdmin
    .from('platform_users')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return mapPlatformUser(data);
}

export async function deletePlatformUser(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from('platform_users').delete().eq('id', id);
  if (error) throw error;
}

// ─── Opponent Scouting book (mig 225) ────────────────────────────────────────────────────
// Overlay tables keyed on normalized opponent names — rep_team_events is never written here.
// Coach-API-only (service role); capability gating lives in the routes.
import type { RepTeamOpponent, RepTeamOpponentObservation } from './types';
import { normalizeOpponentName as normalizeOpponentNameForBook } from './coach-opponents';
import { COACH_GAME_EVENT_TYPES as BOOK_GAME_EVENT_TYPES } from './coach-tournament-games';

function mapRepTeamOpponent(row: Record<string, unknown>): RepTeamOpponent {
  return {
    id: row.id as string,
    teamId: row.team_id as string,
    orgId: row.org_id as string,
    displayName: row.display_name as string,
    normalizedName: row.normalized_name as string,
    summary: (row.summary as string | null) ?? null,
    lastNoteUpdatedAt: (row.last_note_updated_at as string | null) ?? null,
    updatedBy: (row.updated_by as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapRepTeamOpponentObservation(row: Record<string, unknown>): RepTeamOpponentObservation {
  return {
    id: row.id as string,
    opponentId: row.opponent_id as string,
    teamId: row.team_id as string,
    orgId: row.org_id as string,
    eventId: (row.event_id as string | null) ?? null,
    body: row.body as string,
    tag: (row.tag as string | null) ?? null,
    createdBy: (row.created_by as string | null) ?? null,
    createdByName: (row.created_by_name as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

/**
 * How much of a team's history the opponent book reads. ONE constant, because the club layer
 * recomputes a SIBLING team's record with the same builder: two different caps would let the
 * same team's record read differently on its own page and in a club block.
 */
const OPPONENT_BOOK_EVENT_LIMIT = 1000;

/**
 * ⚠ Cross-season read feeding a LIVE instrument (the Scouting book) — the
 * getRepTeamPracticePlansAcrossSeasons pattern, owner-ratified 2026-08-04: team-scoped
 * because a team is permanent and only its program year turns over; reads game events from
 * EVERY season so "our record vs them" spans years; writes nothing anywhere. Deliberately
 * OFF the season-read rail (tests/unit/coach-season-write-guard.test.ts asserts the routes).
 * Capped like its precedent — an unbounded read grows with every game a team ever plays.
 */
export async function getRepTeamGameEventsForOpponentBook(
  teamId: string, opts?: { limit?: number },
): Promise<{
  id: string; name: string; eventType: string; isScrimmage: boolean; startsAt: string; programYearId: string | null;
  opponent: string | null; homeAway: 'home' | 'away' | 'neutral' | null;
  teamScore: number | null; opponentScore: number | null;
  result: 'win' | 'loss' | 'tie' | null; status: string;
}[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_events')
    .select('id, name, event_type, is_scrimmage, starts_at, program_year_id, opponent, home_away, team_score, opponent_score, result, status')
    .eq('team_id', teamId)
    // COACH_GAME_EVENT_TYPES plus legacy `external_tournament`: the wrapped record rule
    // counts those toward the record, so excluding them from the FETCH would make the
    // book's "2–1 vs them" disagree with Wrapped for teams with legacy history — the exact
    // invariant buildOpponentBook promises. Rows without an opponent name are still
    // excluded below (a multi-day container with no opponent can't be attributed anyway).
    // `scrimmage` is the pre-306 KIND, kept in the fetch so a row written in the window between the
    // migration and the deploy still reaches the book (folded by `readStoredEventKind`).
    .in('event_type', [...BOOK_GAME_EVENT_TYPES, 'external_tournament', 'scrimmage'])
    .not('opponent', 'is', null)
    .order('starts_at', { ascending: false })
    .limit(opts?.limit ?? OPPONENT_BOOK_EVENT_LIMIT);
  if (error) throw error;
  return (data ?? []).map(r => ({
    id: r.id, name: r.name,
    ...readStoredEventKind(r),
    startsAt: r.starts_at,
    programYearId: r.program_year_id ?? null, opponent: r.opponent ?? null,
    homeAway: r.home_away ?? null, teamScore: r.team_score ?? null,
    opponentScore: r.opponent_score ?? null, result: r.result ?? null, status: r.status,
  }));
}

export async function getRepTeamOpponents(teamId: string): Promise<RepTeamOpponent[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponents').select('*').eq('team_id', teamId);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamOpponent);
}

export async function getRepTeamOpponentAliases(
  teamId: string,
): Promise<{ id: string; opponentId: string; normalizedAlias: string }[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_aliases').select('id, opponent_id, normalized_alias').eq('team_id', teamId);
  if (error) throw error;
  return (data ?? []).map(r => ({ id: r.id, opponentId: r.opponent_id, normalizedAlias: r.normalized_alias }));
}

/** Idempotent alias write: the (team, alias) pair is unique, and re-declaring it is a no-op. */
export async function createRepTeamOpponentAlias(opts: {
  opponentId: string; teamId: string; orgId: string; normalizedAlias: string;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_opponent_aliases')
    .insert({
      opponent_id: opts.opponentId, team_id: opts.teamId, org_id: opts.orgId,
      normalized_alias: opts.normalizedAlias,
    });
  if (error && (error as { code?: string }).code !== '23505') throw error;
}

/** Un-merge: names regroup naturally on the next read. Returns false when nothing matched. */
export async function deleteRepTeamOpponentAlias(teamId: string, aliasId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_aliases').delete()
    // team_id scoping alongside the PK: defense-in-depth like every sibling delete helper.
    .eq('id', aliasId).eq('team_id', teamId)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/**
 * Execute a merge plan (lib/coach-opponents planOpponentMerge — the decisions live there,
 * unit-tested; this is transport). Supabase has no client transactions, so the sequence is
 * ordered for crash-safety: observations and aliases move first (re-running the merge
 * recovers a partial one), the loser row goes before its name becomes an alias, and the
 * alias insert is idempotent.
 */
export async function executeRepTeamOpponentMerge(opts: {
  teamId: string; orgId: string; winnerId: string; updatedBy: string;
  plan: { absorbOpponentId: string | null; aliasToInsert: string; mergedSummary: string | undefined };
}): Promise<void> {
  const { teamId, orgId, winnerId, plan } = opts;
  if (plan.absorbOpponentId) {
    const { error: obsErr } = await supabaseAdmin
      .from('rep_team_opponent_observations')
      .update({ opponent_id: winnerId })
      .eq('opponent_id', plan.absorbOpponentId).eq('team_id', teamId);
    if (obsErr) throw obsErr;
    const { error: aliasErr } = await supabaseAdmin
      .from('rep_team_opponent_aliases')
      .update({ opponent_id: winnerId })
      .eq('opponent_id', plan.absorbOpponentId).eq('team_id', teamId);
    if (aliasErr) throw aliasErr;
    if (plan.mergedSummary !== undefined) {
      await updateRepTeamOpponentSummary({
        opponentId: winnerId, teamId, summary: plan.mergedSummary, updatedBy: opts.updatedBy,
      });
    }
    // ⚠ Concurrency guard, right before the one destructive step. Two coaches merging the
    // SAME pair in OPPOSITE directions can each pass the route's pre-check (both reads
    // precede both executions); unguarded, both deletes would land and the FK cascade
    // would eat both observation histories. Re-verifying the winner still exists here
    // narrows that window to the millisecond between this check and the delete — not a
    // transaction (supabase-js has none; an atomic RPC needs a migration this feature was
    // scoped not to add), but it turns the realistic race into a loud abort. The
    // observation-POST-during-merge race is likewise accepted: its window is the same
    // milliseconds, its stake is one observation, and the book is low-stakes by ruling.
    const { data: winnerStillThere, error: winnerErr } = await supabaseAdmin
      .from('rep_team_opponents').select('id')
      .eq('id', winnerId).eq('team_id', teamId).maybeSingle();
    if (winnerErr) throw winnerErr;
    if (!winnerStillThere) {
      throw new Error('Merge aborted: the target opponent was changed by someone else — reload and retry.');
    }
    const { error: delErr } = await supabaseAdmin
      .from('rep_team_opponents').delete()
      .eq('id', plan.absorbOpponentId).eq('team_id', teamId);
    if (delErr) throw delErr;
  }
  await createRepTeamOpponentAlias({
    opponentId: winnerId, teamId, orgId, normalizedAlias: plan.aliasToInsert,
  });
}

/** One opponent's observation total — the masthead nudge's "N observations in the book". */
export async function countRepTeamOpponentObservationsForOpponent(
  teamId: string, opponentId: string,
): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('rep_team_opponent_observations')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId).eq('opponent_id', opponentId);
  if (error) throw error;
  return count ?? 0;
}

/**
 * Saved lineups for a SET of events, entries nested — ONE batched read for the card's
 * "what worked" insights (plan §4.6), never a per-meeting loop. Returns only events that
 * actually have a saved lineup with entries.
 */
export async function getRepTeamLineupsForEvents(
  teamId: string, eventIds: string[],
): Promise<Record<string, { playerId: string; starter: boolean; battingOrder: number | null; inningPositions: Record<string, string> }[]>> {
  if (eventIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_lineups')
    .select('event_id, rep_team_lineup_entries(player_id, starter, batting_order, inning_positions)')
    .eq('team_id', teamId)
    .in('event_id', eventIds);
  if (error) throw error;
  const byEvent: Record<string, { playerId: string; starter: boolean; battingOrder: number | null; inningPositions: Record<string, string> }[]> = {};
  for (const row of data ?? []) {
    const entries = ((row.rep_team_lineup_entries as Record<string, unknown>[] | null) ?? []).map(e => ({
      playerId: e.player_id as string,
      starter: (e.starter as boolean | null) ?? false,
      battingOrder: (e.batting_order as number | null) ?? null,
      inningPositions: (e.inning_positions as Record<string, string> | null) ?? {},
    }));
    if (entries.length > 0) byEvent[row.event_id as string] = entries;
  }
  return byEvent;
}

/** Per-opponent observation totals for the list/summary surfaces (one query, counted in-process). */
export async function getRepTeamOpponentObservationCounts(teamId: string): Promise<Record<string, number>> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_observations').select('opponent_id').eq('team_id', teamId);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const r of data ?? []) counts[r.opponent_id] = (counts[r.opponent_id] ?? 0) + 1;
  return counts;
}

/** Resolve a minted opponent by normalized-name key, following aliases. Null = not minted yet. */
export async function getRepTeamOpponentByKey(teamId: string, key: string): Promise<RepTeamOpponent | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponents').select('*')
    .eq('team_id', teamId).eq('normalized_name', key).maybeSingle();
  if (error) throw error;
  if (data) return mapRepTeamOpponent(data);
  const { data: alias, error: aliasErr } = await supabaseAdmin
    .from('rep_team_opponent_aliases').select('opponent_id')
    .eq('team_id', teamId).eq('normalized_alias', key).maybeSingle();
  if (aliasErr) throw aliasErr;
  if (!alias) return null;
  const { data: owner, error: ownerErr } = await supabaseAdmin
    .from('rep_team_opponents').select('*').eq('id', alias.opponent_id).maybeSingle();
  if (ownerErr) throw ownerErr;
  return owner ? mapRepTeamOpponent(owner) : null;
}

/**
 * Lazy mint: return the existing row for this normalized name (via aliases too) or create
 * it. Concurrent first-writes race on the unique pair — 23505 resolves to a re-read (the
 * team-workspace slug-race lesson). Never clobbers an existing display_name.
 */
export async function ensureRepTeamOpponent(opts: {
  teamId: string; orgId: string; displayName: string;
}): Promise<RepTeamOpponent> {
  const normalized = normalizeOpponentNameForBook(opts.displayName);
  if (!normalized) throw new Error('Opponent name is empty');
  const existing = await getRepTeamOpponentByKey(opts.teamId, normalized);
  if (existing) return existing;
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponents')
    .insert({
      team_id: opts.teamId, org_id: opts.orgId,
      display_name: opts.displayName.trim(), normalized_name: normalized,
    })
    .select().single();
  if (error) {
    if ((error as { code?: string }).code === '23505') {
      const raced = await getRepTeamOpponentByKey(opts.teamId, normalized);
      if (raced) return raced;
    }
    throw error;
  }
  return mapRepTeamOpponent(data);
}

export async function updateRepTeamOpponentSummary(opts: {
  opponentId: string; teamId: string; summary: string | null; displayName?: string; updatedBy: string;
}): Promise<RepTeamOpponent> {
  const patch: Record<string, unknown> = {
    summary: opts.summary,
    last_note_updated_at: new Date().toISOString(),
    updated_by: opts.updatedBy,
    updated_at: new Date().toISOString(),
  };
  if (opts.displayName !== undefined) patch.display_name = opts.displayName;
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponents').update(patch)
    // team_id scoping alongside the PK: defense-in-depth like every sibling helper — the
    // helper must not rely on its callers having resolved the id through a scoped read.
    .eq('id', opts.opponentId).eq('team_id', opts.teamId)
    .select().single();
  if (error) throw error;
  return mapRepTeamOpponent(data);
}

export async function getRepTeamOpponentObservations(
  teamId: string, opponentId: string,
  /** `limit` for the surfaces that only glance (the P3 practice bridge reads ONE) —
   *  an opponent's whole observation history should not ride along to show its newest line. */
  opts: { limit?: number } = {},
): Promise<RepTeamOpponentObservation[]> {
  let q = supabaseAdmin
    .from('rep_team_opponent_observations').select('*')
    .eq('team_id', teamId).eq('opponent_id', opponentId)
    .order('created_at', { ascending: false });
  if (opts.limit != null) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(mapRepTeamOpponentObservation);
}

export async function createRepTeamOpponentObservation(opts: {
  opponentId: string; teamId: string; orgId: string; eventId: string | null;
  body: string; tag: string | null; createdBy: string; createdByName: string | null;
}): Promise<RepTeamOpponentObservation> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_observations')
    .insert({
      opponent_id: opts.opponentId, team_id: opts.teamId, org_id: opts.orgId,
      event_id: opts.eventId, body: opts.body, tag: opts.tag,
      created_by: opts.createdBy, created_by_name: opts.createdByName,
    })
    .select().single();
  if (error) throw error;
  return mapRepTeamOpponentObservation(data);
}

export async function getRepTeamOpponentObservationById(
  teamId: string, observationId: string,
): Promise<RepTeamOpponentObservation | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_observations').select('*')
    .eq('team_id', teamId).eq('id', observationId).maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamOpponentObservation(data) : null;
}

export async function deleteRepTeamOpponentObservation(teamId: string, observationId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_opponent_observations').delete()
    // team_id scoping alongside the PK: defense-in-depth like every sibling delete helper.
    .eq('id', observationId).eq('team_id', teamId);
  if (error) throw error;
}

// ─── Club Shared Book (mig 227) — the sibling reads ──────────────────────────────────────
// The club layer is a READ-TIME overlay: these five helpers fetch other teams' existing book
// rows, and nothing here writes to any book.
//
// ⚠ **EVERY ONE OF THEM TAKES `orgId` AND FILTERS ON IT**, even where the team-id list was
// already resolved from an org-scoped query. The whole feature is one promise — book content
// never crosses an organization — and a promise enforced only by the caller is a promise that
// survives exactly until someone writes a second caller. The redundant predicate is the point
// (tests/unit/coach-club-book.test.ts asserts the two-org fixture).

/** How far back a SIBLING team's history is read for its record against one opponent. Same
 *  shape as the viewer's own book cap, one notch lower: a club block is a briefing. */
/** The teams in this org that are SHARING, excluding the viewer's own. Archived teams keep
 *  their history out of the club layer — a folded team is not a voice in this season. */
export async function getClubSharingSiblingTeams(
  orgId: string, excludeTeamId: string,
): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_teams').select('id, name')
    .eq('org_id', orgId)
    .eq('share_club_book', true)
    .eq('is_archived', false)
    .neq('id', excludeTeamId)
    .order('name');
  if (error) throw error;
  return (data ?? []).map(r => ({ id: r.id as string, name: r.name as string }));
}

/** Minted opponent rows for a SET of teams — one batched read, never a per-team loop. */
export async function getRepTeamOpponentsForTeams(
  orgId: string, teamIds: string[],
): Promise<RepTeamOpponent[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponents').select('*')
    .eq('org_id', orgId).in('team_id', teamIds);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamOpponent);
}

/** Aliases for a SET of teams — the sibling side of "their spelling of the same team". */
export async function getRepTeamOpponentAliasesForTeams(
  orgId: string, teamIds: string[],
): Promise<{ opponentId: string; teamId: string; normalizedAlias: string }[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_aliases').select('opponent_id, team_id, normalized_alias')
    .eq('org_id', orgId).in('team_id', teamIds);
  if (error) throw error;
  return (data ?? []).map(r => ({
    opponentId: r.opponent_id as string,
    teamId: r.team_id as string,
    normalizedAlias: r.normalized_alias as string,
  }));
}

/**
 * Observations for a SET of minted opponents, newest first, grouped by opponent id. `cap`
 * bounds what any ONE sibling team can contribute to a single card — the club layer is a
 * briefing, and an unbounded read grows with every note every team ever wrote.
 * `total` is the true count per opponent (what the "All {n} from {team}" label promises),
 * counted from the same read rather than a second round trip.
 */
export async function getRepTeamOpponentObservationsForOpponents(
  orgId: string, opponentIds: string[], cap: number,
): Promise<Record<string, { observations: RepTeamOpponentObservation[]; total: number }>> {
  if (opponentIds.length === 0) return {};
  // ⚠ The cap is applied by the QUERY, per opponent — not by slicing an unbounded result.
  // A shared `.in(…).limit(cap)` cannot do this: one prolific opponent would eat the budget
  // and silently understate every other. `opponentIds` is 1–3 in practice (the matched
  // siblings only), so a bounded read each, concurrently, is cheaper than one read that
  // drags every note a club ever wrote about this team across the wire. The true totals come
  // from a separate id-only pass — uuids, no bodies.
  const pages = await Promise.all(opponentIds.map(async id => {
    // The page and its own total, asked together: a `head: true` count returns no rows at all,
    // so the true total can never be understated by a page-size ceiling the way counting
    // returned rows would be — and `Math.max` keeps the label honest if a concurrent delete
    // lands between the two reads (the count may only ever describe MORE than we are showing).
    //
    // ⚠ `cap === 0` is the COUNT-ONLY caller (the game drawer's one-line teaser, which needs
    // the number and none of the prose). It skips the page query altogether rather than asking
    // for zero rows — not one observation body crosses the wire for a surface that renders none.
    const [page, { count, error: countError }] = await Promise.all([
      cap > 0
        ? supabaseAdmin
          .from('rep_team_opponent_observations').select('*')
          .eq('org_id', orgId).eq('opponent_id', id)
          .order('created_at', { ascending: false })
          .limit(cap)
        : Promise.resolve({ data: [] as Record<string, unknown>[] | null, error: null }),
      supabaseAdmin
        .from('rep_team_opponent_observations').select('id', { count: 'exact', head: true })
        .eq('org_id', orgId).eq('opponent_id', id),
    ]);
    if (page.error) throw page.error;
    if (countError) throw countError;
    const rows = (page.data ?? []).map(mapRepTeamOpponentObservation);
    return { id, rows, total: Math.max(count ?? rows.length, rows.length) };
  }));

  const out: Record<string, { observations: RepTeamOpponentObservation[]; total: number }> = {};
  // EVERY opponent asked about gets an entry, including one with nothing to say. The count-only
  // caller needs the zero as much as the number, and the block builder filters on content
  // anyway, so an empty entry changes nothing there.
  for (const p of pages) out[p.id] = { observations: p.rows, total: p.total };
  return out;
}

/** Observation totals by opponent id across a SET of teams — the opponents-list badge's one
 *  batched lookup (never a query per row). Ids only; no bodies leave the database. */
export async function getRepTeamOpponentObservationCountsForTeams(
  orgId: string, teamIds: string[],
): Promise<Record<string, number>> {
  if (teamIds.length === 0) return {};
  const { data, error } = await supabaseAdmin
    .from('rep_team_opponent_observations').select('opponent_id')
    .eq('org_id', orgId).in('team_id', teamIds);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const r of data ?? []) counts[r.opponent_id] = (counts[r.opponent_id] ?? 0) + 1;
  return counts;
}

/**
 * Game events for a SET of teams, grouped by team — the sibling records, computed through the
 * SAME buildOpponentBook the viewer's own card uses so a club block can never spell a record
 * differently than that team's own page does.
 *
 * Called only for teams that ALREADY matched the opponent (usually one or two), never for
 * every sharing team in the club: the match is decided from the cheap opponent/alias read
 * first, and this heavier read follows it.
 */
export async function getRepTeamGameEventsForOpponentBookByTeam(
  teamIds: string[],
): Promise<Record<string, Awaited<ReturnType<typeof getRepTeamGameEventsForOpponentBook>>>> {
  const out: Record<string, Awaited<ReturnType<typeof getRepTeamGameEventsForOpponentBook>>> = {};
  if (teamIds.length === 0) return out;
  // Deliberately per-team rather than one `.in()` query: the per-team cap that keeps a single
  // team's history bounded (getRepTeamGameEventsForOpponentBook's own limit) cannot be
  // expressed in a combined query — a shared LIMIT would let one long-running team starve
  // the others of rows and silently understate their records. The list is short by
  // construction (matched siblings only), and the reads run concurrently.
  const results = await Promise.all(
    // ⚠ The SAME cap the team's own page reads under. A club block states another team's
    // record; reading fewer of their games than their own opponent page does would print a
    // different number for the same team on two screens one tap apart — which is exactly the
    // disagreement `buildOpponentBook` reuse exists to prevent.
    teamIds.map(id => getRepTeamGameEventsForOpponentBook(id, { limit: OPPONENT_BOOK_EVENT_LIMIT })),
  );
  teamIds.forEach((id, i) => { out[id] = results[i]; });
  return out;
}

/** The head coach's own switch (`notes`-gated in the route). Returns the stored value. */
export async function setRepTeamShareClubBook(teamId: string, sharing: boolean): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_teams')
    .update({ share_club_book: sharing, updated_at: new Date().toISOString() })
    .eq('id', teamId)
    .select('share_club_book').single();
  if (error) throw error;
  return data.share_club_book === true;
}

/** The club admin's switch (owner/admin-gated in the route). Returns the stored value. */
export async function setOrgClubBookSharingEnabled(orgId: string, enabled: boolean): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .update({ club_book_sharing_enabled: enabled })
    .eq('id', orgId)
    .select('club_book_sharing_enabled').single();
  if (error) throw error;
  return data.club_book_sharing_enabled === true;
}

import type { RepTeamGameMoment, RepTeamImportEvent } from './types';
import { possessive } from './utils';

// ─── Game-Day Mode P2 — moments (rep_team_game_moments) ─────────────────────────────────────
// One line a coach captured at the bench. Append-only at the app layer: there is deliberately
// NO update helper here, so "append-only" is a property of the module rather than a rule a
// route is trusted to remember. Every read is team-scoped; nothing here notifies anyone.

function mapRepTeamGameMoment(row: Record<string, unknown>): RepTeamGameMoment {
  return {
    id: row.id as string,
    teamId: row.team_id as string,
    orgId: row.org_id as string,
    programYearId: row.program_year_id as string,
    eventId: row.event_id as string,
    playerId: (row.player_id as string | null) ?? null,
    body: row.body as string,
    happenedAt: row.happened_at as string,
    createdBy: (row.created_by as string | null) ?? null,
    createdByName: (row.created_by_name as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

/** Tonight's moments for one game — what the console reads back and the wrap lists.
 *
 *  Season-scoped alongside the event: an event id already belongs to exactly one program year, so
 *  this is belt rather than braces — but it costs one predicate and it means the query says what
 *  it depends on instead of inheriting it from whoever resolved the event. */
export async function getRepTeamGameMomentsForEvent(
  teamId: string, eventId: string, programYearId: string,
): Promise<RepTeamGameMoment[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_game_moments').select('*')
    .eq('team_id', teamId).eq('event_id', eventId)
    .eq('program_year_id', programYearId)
    .order('happened_at', { ascending: false }).order('id', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamGameMoment);
}

/**
 * ONE player's tagged moments for a season, newest first, capped — plus the honest total.
 *
 * Filtered and counted in the DATABASE rather than by pulling the team's whole season and
 * discarding it in JS: this runs on every player-page load, and a player page has no business
 * fetching every other player's moments to show eight of its own.
 */
/**
 * One player's moments for one season, newest first. `limit` is optional: the player's Notes tab
 * reads them ALL (one player in one season is a bounded set, tighter than the whole-season reader
 * below) — a sentinel "big enough" number would truncate silently the day it was not.
 */
export async function getRepTeamGameMomentsForPlayer(
  teamId: string, programYearId: string, playerId: string, limit?: number,
): Promise<{ moments: RepTeamGameMoment[]; total: number }> {
  let q = supabaseAdmin
    .from('rep_team_game_moments').select('*', { count: 'exact' })
    .eq('team_id', teamId).eq('program_year_id', programYearId).eq('player_id', playerId)
    // The `id` tiebreak matches `sortMomentsNewestFirst` — the "add another" loop makes
    // same-second captures likely, and two of them must not swap places between page loads.
    .order('happened_at', { ascending: false }).order('id', { ascending: false });
  if (limit != null) q = q.limit(limit);
  const { data, error, count } = await q;
  if (error) throw error;
  return { moments: (data ?? []).map(mapRepTeamGameMoment), total: count ?? 0 };
}

/** A whole season's moments — Season Wrapped's one slot (bounded: one team, one season). */
export async function getRepTeamGameMomentsForSeason(
  teamId: string, programYearId: string,
): Promise<RepTeamGameMoment[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_game_moments').select('*')
    .eq('team_id', teamId).eq('program_year_id', programYearId)
    .order('happened_at', { ascending: false }).order('id', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapRepTeamGameMoment);
}

export async function createRepTeamGameMoment(opts: {
  teamId: string; orgId: string; programYearId: string; eventId: string;
  playerId: string | null; body: string; createdBy: string; createdByName: string | null;
}): Promise<RepTeamGameMoment> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_game_moments')
    .insert({
      team_id: opts.teamId, org_id: opts.orgId, program_year_id: opts.programYearId,
      event_id: opts.eventId, player_id: opts.playerId, body: opts.body,
      created_by: opts.createdBy, created_by_name: opts.createdByName,
    })
    .select().single();
  if (error) throw error;
  return mapRepTeamGameMoment(data);
}

/**
 * One moment, scoped by team AND SEASON.
 *
 * ⚠ THE SEASON JOINED ON 2026-08-15, found by `season-scoped-lookup-guard.test.ts` the day it was
 * written. Its route already refused a moment from another season before deleting, so nothing was
 * reachable — but `id + team_id` names this row in every season the team has had, and "the caller
 * remembers" is the arrangement that failed for the archived fundraiser. A scoped write states its
 * own scope; so does the read that gates it.
 */
export async function getRepTeamGameMomentById(
  teamId: string, momentId: string, programYearId: string,
): Promise<RepTeamGameMoment | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_game_moments').select('*')
    .eq('team_id', teamId).eq('id', momentId)
    .eq('program_year_id', programYearId).maybeSingle();
  if (error) throw error;
  return data ? mapRepTeamGameMoment(data) : null;
}

export async function deleteRepTeamGameMoment(
  teamId: string, momentId: string, programYearId: string,
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_game_moments').delete()
    // team_id alongside the PK: defense-in-depth, like every sibling delete helper — and the
    // season with it, because a moment is a record of a night in ONE season (see the read above).
    .eq('id', momentId).eq('team_id', teamId)
    .eq('program_year_id', programYearId);
  if (error) throw error;
}

// ─── Money imports — receipts (rep_team_import_events, migration 231) ────────────────────────
// What the Money hub's `Import ▾ → Recent imports` lists. Append-only at the app layer, like the
// moments above: no update helper exists here, so the property belongs to the module rather than
// to a route's good intentions. The write is best-effort by contract (see recordRepTeamImport).

function mapRepTeamImportEvent(row: Record<string, unknown>): RepTeamImportEvent {
  return {
    id: row.id as string,
    teamId: row.team_id as string,
    orgId: row.org_id as string,
    programYearId: row.program_year_id as string,
    dataset: row.dataset as RepTeamImportEvent['dataset'],
    shape: row.shape as RepTeamImportEvent['shape'],
    source: row.source as RepTeamImportEvent['source'],
    sourceFilename: (row.source_filename as string | null) ?? null,
    rowsCreated: (row.rows_created as number | null) ?? 0,
    rowsUpdated: (row.rows_updated as number | null) ?? 0,
    rowsSkipped: (row.rows_skipped as number | null) ?? 0,
    rowsFailed: (row.rows_failed as number | null) ?? 0,
    createdBy: (row.created_by as string | null) ?? null,
    createdByName: (row.created_by_name as string | null) ?? null,
    createdAt: row.created_at as string,
  };
}

/**
 * Write the receipt for an import that already landed.
 *
 * ⚠ NEVER THROWS. It is called after the commit loop, at which point the coach's rows are in the
 * database and the response is about to be built. A history line is a footnote; failing the
 * request over one would throw away a successful forty-row import and tell the coach it broke.
 */
export async function recordRepTeamImport(opts: {
  teamId: string; orgId: string; programYearId: string;
  dataset: RepTeamImportEvent['dataset'];
  shape: RepTeamImportEvent['shape'];
  source: RepTeamImportEvent['source'];
  sourceFilename: string | null;
  rowsCreated: number; rowsUpdated: number; rowsSkipped: number; rowsFailed: number;
  createdBy: string | null; createdByName: string | null;
}): Promise<void> {
  try {
    await supabaseAdmin.from('rep_team_import_events').insert({
      team_id: opts.teamId, org_id: opts.orgId, program_year_id: opts.programYearId,
      dataset: opts.dataset, shape: opts.shape,
      source: opts.source, source_filename: opts.sourceFilename,
      rows_created: opts.rowsCreated, rows_updated: opts.rowsUpdated,
      rows_skipped: opts.rowsSkipped, rows_failed: opts.rowsFailed,
      created_by: opts.createdBy, created_by_name: opts.createdByName,
    });
  } catch {
    // Deliberately swallowed — see the contract above.
  }
}

/** The newest receipts for one team's season, newest first. Bounded by `limit` at the DB. */
export async function getRepTeamImportEvents(
  teamId: string, programYearId: string, limit: number,
): Promise<RepTeamImportEvent[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_import_events').select('*')
    .eq('team_id', teamId).eq('program_year_id', programYearId)
    // `id` tiebreak: two imports committed in the same second must not swap places between loads.
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map(mapRepTeamImportEvent);
}
