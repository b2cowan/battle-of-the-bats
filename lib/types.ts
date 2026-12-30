import type { CoachCapabilities } from './coach-capabilities';
import type { BudgetLineKind, BudgetItemActualSource } from './coach-budget-totals';
import type { PeriodSplitMode } from './coach-budget-period-modes';

export type OrgPlan = 'tournament' | 'team' | 'tournament_plus' | 'league' | 'club' | 'club_large';

// ── Tournament scope types ────────────────────────────────────────────────────
/** How game timing (duration + buffer) is managed across divisions. */
export type GameTimingScope = 'tournament' | 'allow_override' | 'per_division';
/** How tie-breaker rules are managed across divisions. */
export type TieBreakerScope = 'tournament' | 'allow_override' | 'per_division';
/** How registration fees are managed across divisions. 'free' = no payment tracking. */
export type FeeScope = 'tournament' | 'allow_override' | 'per_division' | 'free';
export type OrgAccountKind = 'organization' | 'team_workspace';
export type TeamWorkspaceStatus = 'active' | 'linked' | 'org_owned' | 'archived';
export type OrgRole = 'owner' | 'admin' | 'staff' | 'official' | 'league_admin' | 'league_registrar' | 'treasurer' | 'coach';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';
export type TournamentStatus = 'draft' | 'active' | 'completed' | 'archived';
export type PublicPageKey = 'news' | 'schedule' | 'standings' | 'teams' | 'rules' | 'register';
/**
 * Tournament structure. 'round_robin_playoffs' (default) = the standard round
 * robin → playoffs flow (bracket seeds from standings). 'playoff_only' =
 * bracket-only: no round robin, the organizer seeds teams directly into the
 * first round (resolved at bracket creation). 'exhibition' = games and
 * standings with no playoff bracket at all — a scrimmage day or an exhibition
 * weekend (owner ruling 2026-09-13).
 *
 * ⚠ Never compare the literal on a surface. Ask `hasRoundRobin()` / `hasPlayoffs()`
 * (lib/tournament-phase.ts) — every screen wants one of those two answers, and a
 * fourth format then needs no sweep. The Event settings page once parsed
 * "not bracket-only" as round robin, which would have read an Exhibition as the
 * wrong format silently.
 */
export type TournamentFormat = 'round_robin_playoffs' | 'playoff_only' | 'exhibition';

/**
 * Organizer-defined thresholds that determine what a "healthy" schedule is, edited
 * inline from the Schedule Health panel. Drives the health score, the same-day /
 * back-to-back / target warnings, and seeds the auto-Generator's per-day default.
 * Absent fields fall back to engine defaults (2 / 15 / no target). See lib/schedule-metrics.ts.
 */
export interface ScheduleHealthRules {
  /** Flag a team scheduled for more than this many games on a single day. Default 2. */
  maxGamesPerDay?: number;
  /** A team's consecutive games closer than this (minutes) count as back-to-back. Default 15. */
  minRestMinutes?: number;
  /** Target games per team; teams under/over are flagged. null/absent = no target (default). */
  targetGamesPerTeam?: number | null;
}

/**
 * Per-tournament display/behaviour preferences stored as JSONB in tournaments.settings.
 * Add new optional keys here as features require them — no migration needed for new keys.
 */
export interface TournamentSettings {
  /**
   * Tournament structure. Absent/`'round_robin_playoffs'` = standard round robin →
   * playoffs; `'playoff_only'` = bracket-only (no round robin; organizer seeds the
   * bracket directly); `'exhibition'` = no playoffs at all. Read through
   * `hasRoundRobin()` / `hasPlayoffs()` in lib/tournament-phase.ts.
   */
  format?: TournamentFormat;
  /** RETIRED (Public tournament pages Stage 8 Part 4a, owner 2026-11-04): the old Rules page's layout choices. Nothing
   *  reads or writes them; stored values stay (like ask C's columns) and still travel with a copied event's rules. */
  rulesLayout?: 'columns' | 'single';
  /** RETIRED with `rulesLayout`. */
  resourcesLayout?: 'list' | 'grid';
  /**
   * Default game duration in minutes for all divisions in this tournament.
   * Individual divisions may override this via DivisionSettings. Default: 90.
   */
  game_duration_minutes?: number;
  /**
   * Minimum gap (in minutes) required between consecutive games at the same venue/facility.
   * Buffer-zone violations are soft warnings; true overlap is a hard block. Default: 15.
   */
  buffer_minutes?: number;
  /**
   * Organizer-entered estimate for how much rest a team should have when it changes parent venues.
   * This is a no-cost manual buffer; it is not calculated from maps or drive-time APIs.
   */
  schedule_travel_venue_buffer_minutes?: number;
  /**
   * Organizer-entered estimate for how much rest a team should have when it changes facilities inside a venue.
   */
  schedule_travel_facility_buffer_minutes?: number;
  /**
   * Organizer-defined "healthy schedule" thresholds, edited inline from the Schedule
   * Health panel (max games/day, min rest, target games/team). See ScheduleHealthRules.
   */
  schedule_health_rules?: ScheduleHealthRules;

  // ── Scope controls (Phase 2 — Divisions UX Rework) ─────────────────────────
  /**
   * How game timing is configured. null = not yet decided (blocks activation).
   * 'tournament' = one value for all divisions.
   * 'allow_override' = tournament default, divisions may override.
   * 'per_division' = each division must set its own value.
   */
  game_timing_scope?: GameTimingScope | null;
  /**
   * Tournament-level tie-breaker priority order. Used when tie_breaker_scope is
   * 'tournament' or 'allow_override'. Divisions may store their own override in
   * division.playoffConfig.tieBreakers. May be a SUBSET (organizers can add/remove
   * breakers) and may include 'coin' (Coin Toss — terminal, admin-resolved).
   * See lib/tie-breakers.ts for the canonical vocabulary.
   */
  tie_breakers?: import('./tie-breakers').TieBreaker[];
  /**
   * How tie-breaker rules are configured. null = not yet decided (blocks activation).
   */
  tie_breaker_scope?: TieBreakerScope | null;
  /**
   * Tournament-level cap on a single game's run differential when ranking
   * standings. A positive integer caps each game's Run Diff contribution
   * (e.g. cap 7 → a 14-0 win counts as +7); null/absent/0 = no cap. Caps the
   * RD column ONLY — Runs For / Runs Against keep the real totals, so RF − RA
   * may not equal the displayed RD when a cap is active. Divisions may override
   * via division.playoffConfig.maxRunDiffPerGame (governed by tie_breaker_scope).
   */
  max_run_diff_per_game?: number | null;
  /**
   * How registration fees are configured. null = not yet decided (blocks activation).
   * 'free' = organizer explicitly chose no payment tracking (valid confirmed state).
   */
  fee_scope?: FeeScope | null;

  // ── Public registration payment display ────────────────────────────────────
  /**
   * Public registration form: when `false`, the fee/payment panel is hidden on the
   * public register page even if a fee schedule is set (the organizer still tracks
   * fees in admin). Absent/`true` = show (preserves legacy behaviour). Set from
   * Event Settings → Fee Schedule.
   */
  show_fees_on_register?: boolean;
  /**
   * Organizer-authored "how to pay" instructions (e.g. e-transfer details, cheque
   * payable-to, deadline mechanics). Included in the acceptance email when set; also
   * rendered on the public register form when `payment_instructions_on_form` is true.
   */
  payment_instructions?: string;
  /**
   * When `true`, `payment_instructions` also render on the public register form.
   * Absent/`false` = instructions appear only in the acceptance email (the default
   * delivery channel — how these are typically sent).
   */
  payment_instructions_on_form?: boolean;

  // ── Automatic coach emails ─────────────────────────────────────────────────
  // Per-tournament on/off switches for the transactional emails sent automatically
  // to a team's coach/contact. Absent/`true` = enabled (legacy behaviour); only an
  // explicit `false` disables. Read via `coachEmailEnabled()` (lib/email.ts), set
  // from Event Settings → Notifications & Contact. Do not gate the org-admin
  // notifications or the manual send tools (announcements, payment reminders, resend
  // access) — these keys only govern the automatic coach emails. The master
  // `coach_email_pause_all` (below) overrides every per-type key when on.
  /** Registration confirmation / waitlist receipt sent when a coach submits a registration. */
  coach_email_confirmation?: boolean;
  /** "Team accepted" email sent when a team's status changes to accepted. */
  coach_email_acceptance?: boolean;
  /** "Registration declined" email sent when a team's status changes to rejected. */
  coach_email_rejection?: boolean;
  /** "Payment recorded" email sent when a team's payment_status changes to paid. */
  coach_email_payment?: boolean;
  /** "Schedule published" email sent to accepted teams when the organizer publishes a schedule. */
  coach_email_schedule?: boolean;
  /** Game-day reminder (Phase 5m) scheduled the evening before a team's first game. Still bypasses the org marketing opt-out, but the organizer can disable it here (5n). */
  coach_email_game_day?: boolean;
  /**
   * Master kill-switch (Phase 5n): when `true`, suppresses ALL automatic coach-facing
   * emails for this tournament — the per-type keys above AND the post-event results email.
   * The organizer is handling coach communication manually; there is NO transactional
   * carve-out. Default OFF (absent/`false` = not paused). OPPOSITE polarity from the per-type
   * keys (`true` DISABLES). Read via `coachEmailsPaused`/`coachEmailEnabled` (lib/email.ts).
   */
  coach_email_pause_all?: boolean;

  // ── Roster requirements (Phase 5 — tournament coach experience) ────────────
  // What an accepted team must provide when it submits its event roster from the
  // Coaches Portal. Authored in Event Settings → Roster Requirements. These apply
  // ONLY to the per-event submission (tournament_roster_players) — they never add
  // required fields to a coach's master roster (basic_coach_team_players stays
  // identity-only, DOB consent-gated). Defaults are all OFF/absent: legacy
  // tournaments require nothing; only an explicit `true`/number activates a
  // requirement. Note: opposite polarity from the coach_email_* keys above
  // (those treat absent as enabled).
  /** Require accepted teams to submit an event roster. When false/absent the coach checklist shows no Roster item and none of the keys below apply. */
  roster_require?: boolean;
  /** Require a date of birth per player on the submitted roster (written to the event snapshot only — never back to the master roster). */
  roster_require_dob?: boolean;
  /** Require a jersey number per player on the submitted roster. */
  roster_require_jersey?: boolean;
  /** Require a waiver acknowledgment checkbox at submit (V1 stores no waiver document). */
  roster_require_waiver?: boolean;
  /**
   * Organizer-authored statement the coach ticks agreement to when
   * `roster_require_waiver` is on (max 2000 chars). Absent/'' = the shared
   * default acknowledgment (DEFAULT_ROSTER_WAIVER_TEXT, lib/roster-requirements.ts).
   */
  roster_waiver_text?: string;
  /**
   * Minimum players on a submitted roster (1–99). null/absent = no minimum.
   * ⚠ min>max IS storable (Event Settings warns but still auto-saves, and the
   * merge-patch API validates each key independently) — readers (5k submit
   * gating) MUST treat min>max as no-minimum (max wins), never as an
   * unsatisfiable gate that would block every submission.
   */
  roster_min_players?: number | null;
  /** Maximum players on a submitted roster (1–99). null/absent = no maximum. See roster_min_players for the min>max rule. */
  roster_max_players?: number | null;
}

/**
 * Per-division settings stored as JSONB in divisions.settings.
 * When set, these override the parent tournament's settings for conflict detection.
 * Add new optional keys here as features require them — no migration needed for new keys.
 */
export interface DivisionSettings {
  /**
   * Game duration override for this division (minutes).
   * If omitted, inherits from TournamentSettings.game_duration_minutes or system default (90).
   */
  game_duration_minutes?: number;
  /**
   * Buffer override for this division (minutes).
   * If omitted, inherits from TournamentSettings.buffer_minutes or system default (15).
   */
  buffer_minutes?: number;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  /** The logo's width / height (mig 458), or absent when there is no logo or it is not measured yet — the admin sidebar
   *  tile shows the logo only within 1 : 2 … 2 : 1 (`lib/logo-aspect.ts`). */
  logoAspect?: number;
  /** The plan every ACCESS decision reads: the club's own, or the plan its running free time gives it (the door,
   *  `lib/entitlement-grants.ts`). A billing action reads `ownPlanOf(org)` instead. */
  planId: OrgPlan;
  /** The plan the club holds and is billed for (`organizations.plan_id`). Set by the door; absent on an org built
   *  without it, where it equals `planId`. Read it through `ownPlanOf()`. */
  ownPlanId?: OrgPlan;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionStatus: SubscriptionStatus;
  subscriptionPeriod?: 'monthly' | 'annual';
  currentPeriodEnd?: string | null;
  /** What the subscription on file charges per period (its price, not the invoice total), from the billing webhook
   *  (Plans & pricing Stage 0, mig 418). Null until its next webhook; the billing page then shows the list price. */
  subscriptionAmountCents?: number | null;
  subscriptionCurrency?: string | null;
  repTeamSubscriptionItemId?: string | null;
  tournamentLimit: number;
  // Effective rep-team capacity (Club Repackaging): per-org override ?? plan band default.
  // 9999 ≈ uncapped. Computed via getEffectiveTeamLimit in the org mapper.
  teamLimit: number;
  isPublic: boolean;
  createdAt: string;
  themePreset?: string;
  themePrimary?: string;
  themeAccent?: string;
  heroBannerUrl?: string;
  themeFont?: string;       // 'system' | 'inter' | 'barlow' | 'dm-serif'
  themeCardStyle?: string;  // 'default' | 'glass' | 'outlined' | 'flat'
  requireScoreFinalization?: boolean;
  onboardingCompletedAt?: string | null;
  enabledAddons: string[];
  contactEmail?: string | null;
  accountKind: OrgAccountKind;
  teamWorkspaceStatus?: TeamWorkspaceStatus | null;
  /** The mappers read it false for a preview club, whatever is stored (Track P: a preview is never listed). */
  isDiscoverable: boolean;
  /**
   * A preview club made for a sales meeting (Track P, mig 535, `organizations.is_preview`): not a customer, silent,
   * unindexed, unlisted. The one rule is `lib/preview-org.ts`. Absent reads false.
   */
  isPreview?: boolean;
  /** Optional external privacy-policy URL. The consent gate links to it when set (see
   *  lib/privacy-policy.ts getOrgPrivacyPolicyHref). NULL/undefined = no policy → no link. */
  privacyPolicyUrl?: string | null;
  /**
   * Club Shared Book (mig 227): has the club admin allowed this org's teams to share their
   * opponent books with each other? Half of a two-key switch — each head coach still opts
   * their own team in (`RepTeam.shareClubBook`). Defaults FALSE, including for a row that
   * predates the migration, so the feature is absent until someone decides otherwise.
   */
  clubBookSharingEnabled: boolean;
  /** When birthdays count from, per normalized sport id (mig 349, Stage 4c-2). Absent sport = January 1. Read it
   *  through `cutoffFor()` in lib/born-years.ts, never directly. */
  birthdayCutoffs?: Record<string, { m: number; d: number }>;
  /** When an owner or admin checked the club's age list (mig 596, Team Structure Stage 1 ruling r). Null = not checked:
   *  every list keeps today's order and only the check window reads the proposal. Read through lib/team-age-group-server.ts. */
  ageGroupsCheckedAt?: string | null;
  /** Who the club lists under Coaches on a team's public page (mig 352). Absent = 'coaches_choose'. Read it through
   *  `coachNameListing()` in lib/coach-names-policy.ts, never by comparing strings. */
  coachNamesPolicy?: import('./coach-names-policy').CoachNamesPolicy;
  /** The club's clock (mig 674, Club time zone Stage 1): one of the seven ids in `CLUB_TIME_ZONES`. Absent = Eastern. Read it
   *  through `orgTimeZone(org)` in lib/timezone.ts, never directly. */
  timeZone?: string;
  /** The club's rule for its tournaments' look (mig 426, Public tournament pages Stage 1a). Absent = 'club_default'. Read
   *  it through `resolveTournamentLook()` in lib/tournament-look.ts, never by comparing strings. */
  tournamentLookPolicy?: import('./tournament-look').TournamentLookPolicy;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  userId: string;
  role: OrgRole;
  invitedAt: string;
  acceptedAt?: string;
}

export interface Tournament {
  id: string;
  organizationId?: string;   // FK → organizations (nullable during migration)
  year: number;        // e.g. 2026
  name: string;        // e.g. "Spring Classic 2026"
  slug: string;        // URL-safe identifier; unique per org among non-archived
  sport: string;       // e.g. 'softball' | 'basketball'; default 'softball'. Drives the Sport Pack (lib/sports). Free-text to match league_seasons/rep_teams.
  status: TournamentStatus;
  isActive: boolean;   // derived: status === 'active'. Kept for compatibility.
  startDate?: string;    // YYYY-MM-DD
  endDate?: string;      // YYYY-MM-DD
  /** Derived, not a column: an active event's first game has started (the game-day rule's second half,
   *  `lib/tournament-phase` `isGameDay`). Sent by the admin tournaments list; absent everywhere else. */
  firstGameStarted?: boolean;
  contactEmail?: string; // shown in coach-facing email footers
  feeScheduleMode?: 'tournament' | 'division';
  depositAmount?: number | null;
  depositDueDate?: string | null;   // YYYY-MM-DD
  totalFeeAmount?: number | null;
  totalFeeDueDate?: string | null;  // YYYY-MM-DD
  // Per-tournament branding: the logo, the colours and the type look (theme_font, mig 426), read through
  // resolveTournamentLook(). The retired columns (hero banner, card style, Dark/Light, the App icon's colour, name and
  // logo size) are not mapped: nothing reads them, and they are queued for a drop (DATA_DICTIONARY, Stage 8 ask C).
  logoUrl?: string | null;
  /** The logo's width / height (mig 460), or null when there is no logo or it is not measured yet — the admin sidebar's
   *  tile shows the event's logo only within 1 : 2 … 2 : 1, else the event's initials (`lib/admin-event-cell.ts`). */
  logoAspect?: number | null;
  themePreset?: string | null;
  themePrimary?: string | null;
  themeAccent?: string | null;
  themeFont?: string | null;
  publicHiddenPages?: PublicPageKey[];
  /** When true, team coach names render on the public tournament pages (Teams cards,
   *  team profile header, schedule search). Defaults to false — coach names are private
   *  on the public site by default (migration 150). Governs the public site only; coach
   *  names stay visible in admin + the Coaches Portal. */
  coachNamesShowOnPublic?: boolean;
  /** Opt-in flag for the public cross-platform discovery directory (/discover).
   *  Default false — a tournament is only listed when the organizer deliberately
   *  turns this on (migration 158). ANDed with the public-status gate at query
   *  time, so a flagged-but-draft tournament never surfaces. */
  listInDirectory?: boolean;
  /** Optional province code (e.g. 'ON') for the directory's location filter;
   *  captured at opt-in time. Null = unset (migration 158). */
  directoryProvince?: string | null;
  /** First time this tournament's playoffs became complete (all playoff games terminal +
   *  a decided championship final) — the one-time guard for the "Champions crowned"
   *  announcement (fan push + staff bell). Null until playoffs finish (migration 176). The
   *  home Champions hero takeover + /champions recap page derive from live game state, not
   *  this timestamp. */
  championsCrownedAt?: string | null;
  /** READ, not a column: crowned, yet a game is still to play (scheduled after the final, or a pool game never scored).
   *  Such an event reads Live now, not Finished (Public tournament pages Stage 2 call 3, owner 2026-11-19: the band
   *  follows the Overview's body). Set by the tournament loaders in lib/db.ts, only for a crowned active tournament. */
  playLeftAfterCrown?: boolean;
  requireScoreFinalization?: boolean | null;
  notifyTeamsOnComplete?: boolean;
  resultsNotifiedAt?: string | null;
  resultsNotificationSentCount?: number;
  /** Per-tournament display/behaviour preferences. See TournamentSettings. */
  settings?: TournamentSettings;
}

// ---------------------------------------------------------------------------
// Venue hierarchy — Venue (facility) → VenueFacility (playing surface)
// ---------------------------------------------------------------------------

export type FacilityType = 'diamond' | 'field' | 'court' | 'rink' | 'gym' | 'other';

export const FACILITY_TYPE_LABELS: Record<FacilityType, string> = {
  diamond: 'Diamond',
  field:   'Field',
  court:   'Court',
  rink:    'Rink',
  gym:     'Gym',
  other:   'Other',
};

export const FACILITY_TYPES: FacilityType[] = ['diamond', 'field', 'court', 'rink', 'gym', 'other'];

/** A playing surface within a tournament venue (e.g. "Diamond 1", "Rink North"). */
export interface VenueFacility {
  id: string;
  venueId: string;
  tournamentId: string;
  name: string;                    // free text: "Diamond 1", "Court Sigma"
  facilityType: FacilityType;
  displayOrder: number;
  notes?: string;
  sourceOrgFacilityId?: string;    // set when imported from org venue library
  gameCount?: number;              // games linked to this facility (set when fetched withGameCounts)
  playedGameCount?: number;        // of those, games with a recorded result (completed/submitted)
}

/** A physical venue/facility location within a tournament (e.g. "Lions Park"). */
export interface Venue {
  id: string;
  tournamentId: string;
  name: string;                    // facility name: "Lions Park"
  address?: string;                // full address for Google Maps
  notes?: string;                  // facility-level notes
  sourceOrgVenueId?: string;       // set when imported from org venue library
  facilities?: VenueFacility[];    // populated when fetched with includeFacilities option
  gameCount?: number;              // games linked to this venue (set when fetched withGameCounts)
  playedGameCount?: number;        // of those, games with a recorded result (completed/submitted)
}

/** A temporary schedule resource that can later be mapped to a real venue/facility. */
export interface ScheduleFacilityLane {
  id: string;
  tournamentId: string;
  divisionId: string;
  label: string;
  sortOrder: number;
  resolvedVenueId?: string | null;
  resolvedVenueFacilityId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** A playing surface within an org venue library entry. */
export interface OrgVenueFacility {
  id: string;
  orgVenueId: string;
  orgId: string;
  name: string;
  facilityType: FacilityType;
  displayOrder: number;
  notes?: string;
  /** How the field splits, as the Venue library route returns it (1, 2 or 4; Club schedules Stage 2). */
  sections?: number;
}

/**
 * One of the club's venues as a Venue field offers it (Club Tier Stage 6a): its name, address and facilities in
 * the club's order. Read-only to a coach — the club keeps it in Organization → Venue library.
 */
export interface ClubVenueOption {
  id: string;
  name: string;
  address: string | null;
  /** The venue's province or territory (two letters; mig 667): only the Events reads carry it (a camp's GST/HST rate). */
  province?: string | null;
  /** `kind` = what the club recorded the facility as — the venue's word follows it (`facilityWordAt`). */
  facilities: { id: string; name: string; kind?: FacilityType }[];
}

/** An org-level venue library entry (persists across tournaments). */
export interface OrgVenue {
  id: string;
  orgId: string;
  name: string;
  address?: string;
  notes?: string;
  isActive: boolean;
  facilities?: OrgVenueFacility[];
}

export interface PlayoffConfig {
  type: 'single';
  /**
   * Bracket elimination format (unified bracket engine — see lib/playoff-bracket.ts).
   * 'single' = single elimination (default), 'consolation' = single elim + a
   * consolation bracket so no team is eliminated after one game (2-game
   * guarantee), 'double' = double elimination. Absent = 'single' (legacy).
   */
  format?: 'single' | 'consolation' | 'double' | 'placement';
  /** Double elimination only: include the if-necessary grand-final reset game. Default true. */
  grandFinalReset?: boolean;
  /**
   * How qualifying teams map into bracket(s):
   * - 'standard' — 2-pool crossover (interleaved pool labels)
   * - 'reseed'   — single bracket, global reseed (Seed #1..N)
   * - 'none'     — one independent bracket per pool (requires ≥2 pools)
   * - 'tiers'    — split ONE division's overall standings into N contiguous
   *                tiered brackets (see tierConfigs). Each tier is independent
   *                and self-seeded from global standings (no cross-tier movement).
   */
  crossover: 'standard' | 'reseed' | 'none' | 'tiers';
  hasThirdPlace: boolean;
  teamsQualifying: number;
  /**
   * Per-division tie-breaker priority order (overrides the tournament order when set).
   * May be a SUBSET and may include 'coin'. See lib/tie-breakers.ts.
   */
  tieBreakers?: import('./tie-breakers').TieBreaker[];
  /**
   * Per-division override for the run-diff-per-game cap. A positive integer caps
   * each game's Run Diff contribution; null/absent = inherit the tournament-level
   * TournamentSettings.max_run_diff_per_game (or no cap). Caps the RD column only.
   */
  maxRunDiffPerGame?: number | null;
  /**
   * Admin-recorded coin-toss results, used when 'coin' is the deciding breaker.
   * Keyed by lib/tie-breakers.coinTossKey(tiedTeamIds) (the SORTED set of the
   * tied teams' ids joined by '|'); the value is the organizer's finishing order
   * for that group (team ids, best → worst). Self-invalidates if the tied set
   * changes, because the key no longer matches.
   */
  coinTossResults?: Record<string, string[]>;
  splitConfigs?: Record<string, { teamsQualifying: number; hasThirdPlace: boolean }>;
  /**
   * Tiered-bracket definitions (crossover === 'tiers'). Each tier covers a
   * contiguous range of OVERALL seeds [fromSeed..toSeed] (1-based) and becomes
   * its own bracket. Ranges must be contiguous (no gaps/overlaps) starting at 1,
   * names unique. Per-tier format/options fall back to the top-level config.
   */
  tierConfigs?: PlayoffTierConfig[];
}

export interface PlayoffTierConfig {
  /** Display name + grouping key, e.g. "Tier 1" / "Gold". Must be unique. */
  name: string;
  /** First overall seed in this tier (1-based, inclusive). */
  fromSeed: number;
  /** Last overall seed in this tier (1-based, inclusive). */
  toSeed: number;
  format?: 'single' | 'consolation' | 'double' | 'placement';
  hasThirdPlace?: boolean;
  grandFinalReset?: boolean;
}

/* ⚰⚰ THE WHOLE `BracketSlot` → `BracketMatchup` → `BracketConfig` FAMILY STOOD HERE and was deleted
   2026-09-01 (cleanup tranche 6). It described a bracket as one config object — slots seeded into
   matchups, matchups grouped into rounds plus a consolation list. Nothing outside this file ever
   referenced any of the three. The live bracket surfaces (including inline tiered editing) build
   and read their rounds through their own shapes; this family was an earlier design that the
   product went around rather than through.

   ⚠⚠ THE LESSON, AND IT IS THE REASON THIS PARAGRAPH IS LONGER THAN THE TYPES WERE. A dead CLUSTER
   hides itself, one layer at a time. `BracketConfig` was the only reference to `BracketMatchup`,
   which was the only reference to `BracketSlot` — so a tool asking "is this export used anywhere?"
   truthfully answered YES for two of the three, and the family read as live. Deleting the outermost
   one is what exposed the next, and deleting THAT is what exposed the third. The first pass of the
   2026-09-01 dead-code report found exactly one of these three.
   **After deleting a dead type, re-run the report before believing it is finished** — and be
   suspicious of any claim that a neighbour is "still live" when its only caller just died. (An
   earlier version of this very tombstone asserted `BracketMatchup` was live. It was not.) */

export interface Division {
  id: string;
  tournamentId: string;
  name: string; // e.g. "U11"
  minAge: number | null;
  maxAge: number | null;
  order: number;
  contactMemberId?: string | null; // FK to organization_members
  isClosed?: boolean; // if true, public registration is disabled
  capacity?: number;  // threshold for waitlist
  /** Number of accepted teams in this division. Populated by admin divisions API; may be absent in other contexts. */
  acceptedCount?: number;
  poolCount?: number;
  poolNames?: string; // (Legacy) Comma separated
  requiresPoolSelection?: boolean; // if true, user picks pool during registration
  pools?: Pool[]; // The new way
  playoffConfig?: PlayoffConfig;
  depositAmount?: number | null;
  depositDueDate?: string | null;
  totalFeeAmount?: number | null;
  totalFeeDueDate?: string | null;
  scheduleVisibility?: 'unpublished' | 'published';
  /** When "Playoffs are set" went for this division (mig 327; once per division, when it is true). Null: not yet. */
  playoffsAnnouncedAt?: string | null;
  /** Per-division game timing overrides. See DivisionSettings. */
  settings?: DivisionSettings;
}

export interface Pool {
  id: string;
  divisionId: string;
  name: string;
  order: number;
  /** Per-pool settings. Reserved for future use. */
  settings?: Record<string, unknown>;
}

export interface PoolSlot {
  id: string;
  poolId: string;
  tournamentId: string;
  divisionId: string;
  slotNumber: number;
  displayName: string;  // e.g. "Pool A Team 1"
  teamId?: string | null;
  teamName?: string;    // joined from teams for display convenience
}

/* ⚰ `Player` AND `RosterPlayer` BOTH STOOD HERE and were deleted 2026-09-01 (cleanup tranche 6,
   dead-code report §3.2) with zero references between them. The pair is worth one paragraph because
   the SECOND one's own docblock explained why the FIRST was dead: `RosterPlayer` (migration 110,
   `tournament_roster_players`) "replaces the vestigial `teams.players` jsonb / `Player[]` for
   tournaments". `Player` was the shape of that retired jsonb column, kept as a type after the data
   it described stopped existing. `RosterPlayer` then went the same way — the surfaces that read a
   tournament roster type it locally (see `components/admin/CheckInBoard.tsx`, which declares its
   own), so the shared export sat here being nobody's contract.
   ⚠ The lesson is the ordering: a type that documents its own predecessor as vestigial is telling
   you the predecessor is deletable, and nobody read it for three migrations. */

/** Game-day arrival state for a tournament team (migration 110). */
export type CheckInStatus = 'not_arrived' | 'checked_in' | 'no_show';

export interface Team {
  id: string;
  tournamentId: string;
  divisionId: string;
  name: string;
  coach: string;
  email: string;
  status: 'pending' | 'accepted' | 'waitlist' | 'rejected';
  paymentStatus: 'pending' | 'paid';
  registeredAt: string;
  adminNotes?: string;
  poolId?: string; // The new way (link to pools table)
  waitlistPosition?: number | null;
  slotId?: string | null;
  /** Optional organizer-assigned seed number within the division (1 = top seed). Null = unseeded. */
  seed?: number | null;
  // ── Game-day check-in (migration 110) — optional; populated by the check-in API ──
  checkInStatus?: CheckInStatus;
  checkedInAt?: string | null;
  checkedInByUserId?: string | null;
  checkedInByName?: string | null;
  rosterSubmittedAt?: string | null;
  rosterConfirmedAt?: string | null;
  paymentCollectedAt?: string | null;
  checkInNotes?: string | null;
}

/**
 * The subset of {@link Team} fields safe to expose on public / anonymous tournament
 * surfaces. Deliberately EXCLUDES coach email, payment status, admin notes, roster
 * players, and all game-day check-in fields — see audit finding J6-001 (anonymous
 * public pages + `/api/public/tournament-data` were leaking coach emails, payment
 * status, and admin notes to every visitor). `coach` (the coach *name*) IS public by
 * design — the public Teams page displays and searches it. Build these via
 * `toPublicTeam` in lib/public-tournament-data.ts; never hand a raw `Team` to a
 * public client component or anonymous response.
 */
export type PublicTeam = Pick<
  Team,
  'id' | 'tournamentId' | 'divisionId' | 'name' | 'coach' | 'status' | 'poolId' | 'seed'
>;

export type TournamentRegistrationFieldType =
  | 'short_text'
  | 'long_text'
  | 'dropdown'
  | 'checkbox'
  | 'file';

export interface TournamentRegistrationField {
  id: string;
  tournamentId: string;
  orgId: string;
  label: string;
  fieldType: TournamentRegistrationFieldType;
  options: string[];
  required: boolean;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TournamentRegistrationFieldAnswer {
  id: string;
  registrationId: string;
  fieldId: string;
  valueText: string | null;
  valueJson: unknown;
  fileUrl: string | null;
  createdAt: string;
  field?: TournamentRegistrationField;
}

// 'forfeit' is a terminal, app-level status (no DB CHECK on games.status).
// A forfeit records a nominal win for the present team (higher score = winner,
// same as a completed game, so W/L and bracket advancement read it identically),
// but the tie-breaker engine EXCLUDES forfeits from RF/RA/RD so invented margins
// can't poison playoff seeding. See lib/tie-breakers.ts and advancePlayoffs.
export type GameStatus = 'scheduled' | 'submitted' | 'completed' | 'cancelled' | 'forfeit';
// 'forfeit' (as a source) marks a result entered as a forfeit. It rides the same
// submit→finalize lifecycle as a score: a PENDING forfeit is status 'submitted'
// with source 'forfeit'; once an admin approves it, it becomes status 'forfeit'.
export type ScoreSubmissionSource = 'scorekeeper' | 'admin_results' | 'system' | 'forfeit';

export interface Game {
  id: string;
  tournamentId: string; // which tournament year this game belongs to
  divisionId: string;
  homeTeamId: string;
  awayTeamId: string;
  date: string; // ISO date string YYYY-MM-DD
  time: string; // HH:MM
  /** Optional per-game length (minutes). Null/undefined = resolved default (division → tournament → 90). */
  durationMinutes?: number | null;
  location: string;          // display name (kept for backward compat)
  venueId?: string;          // links to a managed Venue record (diamonds.id)
  venueFacilityId?: string;  // links to a venue_facilities record
  scheduleFacilityLaneId?: string | null; // temporary generation lane, if venue is TBD
  scheduleFacilityLaneLabel?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  status: GameStatus;
  isPlayoff?: boolean;
  generatorLocked?: boolean;
  bracketId?: string;
  bracketCode?: string;
  /**
   * Display name of the bracket/tier this game belongs to (e.g. "Gold", "Tier 1").
   * null/undefined = an ungrouped single bracket. `bracketId` stays the structural
   * key (one id per tier); `bracketLabel` is the grouping/title name so a tier's
   * name survives saves and the diagrams can split + title tiers.
   */
  bracketLabel?: string | null;
  /** Optional custom display name for this game's bracket COLUMN (null/undefined = auto-derived round name). */
  roundLabel?: string | null;
  homePlaceholder?: string;
  awayPlaceholder?: string;
  homeSlotId?: string;   // FK to pool_slots — set for slot-based games
  awaySlotId?: string;
  notes?: string;
  scoreSubmittedByUserId?: string | null;
  scoreSubmittedByEmail?: string | null;
  scoreSubmittedAt?: string | null;
  scoreSubmissionSource?: ScoreSubmissionSource | null;
}

export interface Announcement {
  id: string;
  tournamentId: string;
  title: string;
  body: string;
  date: string; // ISO date string
  pinned: boolean;
  divisionIds?: string[] | null; // null = all divisions
}

/** Unified communication record — can be a site post, an email send, or both. */
export interface Communication {
  id: string;
  tournamentId: string;
  title: string;
  body: string;
  pinned: boolean;
  divisionIds: string[] | null;
  channelSite: boolean;
  channelEmail: boolean;
  emailTargeting: Record<string, unknown> | null;
  emailRecipientCount: number | null;
  emailSuccessCount: number | null;
  emailFailedCount: number | null;
  emailFailedAddresses: string[] | null;
  /** Who the email was sent to, written by the send (mig 314) — null for a site-only post or an
   *  email sent before the list was kept. Same shape as `lib/announcement-recipients`. */
  emailRecipients: Array<{ email: string; teams: Array<{ id: string; name: string }> }> | null;
  emailSentAt: string | null;
  sentByEmail: string | null;
  createdAt: string;
  deletedAt: string | null;
}

export interface RuleSection {
  id: string;
  tournamentId: string;
  title: string;
  icon?: string;
  order: number;
  items: RuleItem[];
  divisionIds?: string[] | null; // null = all divisions
}

export interface RuleItem {
  id: string;
  ruleId: string;
  content: string;
  order: number;
}

export interface Resource {
  id: string;
  tournamentId: string;
  label: string;
  url: string;
  order: number;
}

export interface OrgPublicSiteContent {
  id: string;
  orgId: string;
  tagline: string | null;
  description: string | null;
  contactEmail: string | null;
  /** The club's mailing address, as typed on the About row (Signed-in family accounts Stage 4a, O3, mig 454): printed in the
   *  sender line of a family invitation (/legal draft (c)). Never the billing address. */
  mailingAddress: string | null;
  socialInstagram: string | null;
  socialFacebook: string | null;
  socialX: string | null;
  socialWebsite: string | null;
  /** The home's middle sections and the tab row, in the club's order (mig 343; normalize with lib/club-site-sections). */
  homeSectionOrder: string[];
  /** Sections the club hid from families (mig 343; replaces the two deprecated show_* switches). */
  homeSectionsHidden: string[];
  /** The About page's lists (mig 343), each in the club's order. */
  contacts: SiteContact[];
  documents: SiteDocument[];
  questions: SiteQuestion[];
  createdAt: string;
  updatedAt: string;
}

/** Who to contact (≤12): a role the club names and its address. */
export interface SiteContact { id: string; role: string; email: string }
/** Documents and policies (≤30): a link under the club's own heading. Links only — never a compliance claim. */
export interface SiteDocument { id: string; heading: string; title: string; url: string }
/** Questions families ask (≤10). */
export interface SiteQuestion { id: string; question: string; answer: string }

/** The club notice (mig 343, org_site_notices): one line at the top of every public page until it ends. */
export interface ClubNotice {
  id: string;
  orgId: string;
  notice: string;
  detail: string | null;
  postedAt: string;
  endsAt: string;
  endedAt: string | null;
}

// ── Accounting Module ─────────────────────────────────────────────────────────

export type AccountingEntityType = 'org' | 'tournament' | 'team' | 'league_season';
export type AccountingEntryType  = 'income' | 'expense' | 'transfer_in' | 'transfer_out';
export type AccountingEntryStatus = 'pending' | 'posted' | 'void';

export interface OrgPayee {
  id: string;
  orgId: string;
  teamId: string | null;   // null = org-wide; set = team-scoped
  name: string;
  notes: string | null;
  isActive: boolean;
  /** A club payee the club shares with its teams (mig 316, Ledger Parity D7) — only these reach a club team's picker. */
  sharedWithTeams: boolean;
  /** When it was last shared; null while unshared. Stage 3b counts a team's payment only from here (D7a). */
  sharedAt: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface AccountingLedger {
  id: string;
  orgId: string;
  entityType: AccountingEntityType;
  entityId: string | null;
  name: string;
  currency: string;
  isArchived: boolean;
  createdAt: string;
}

export interface AccountingEntry {
  id: string;
  ledgerId: string;
  entryDate: string;          // ISO date string YYYY-MM-DD
  description: string;
  amount: number;             // always positive; entry_type gives direction
  entryType: AccountingEntryType;
  status: AccountingEntryStatus;
  category: string | null;
  /** The budget WORD the line is filed under (mig 317, Club Tier Stage 3b, Ask 4a) — category + item from
   *  the one budget library. Null = not filed (every line typed before 3b; every line the money loop
   *  writes, which files itself by its source). */
  budgetCategoryId: string | null;
  budgetItemId: string | null;
  linkedEntryId: string | null;
  sourceModule: string | null;
  sourceEntityId: string | null;
  paymentMethod: string | null;
  payeeId: string | null;
  payeePayer: string | null;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface LedgerSummary {
  ledger: AccountingLedger;
  postedIncome: number;
  postedExpenses: number;
  pendingIncome: number;
  pendingExpenses: number;
  netPosted: number;
  incomeOnly: number;    // income entries only — for org-level totals that exclude inter-ledger transfers
  expensesOnly: number;  // expense entries only — counterpart to incomeOnly
  /** The book's Balance, ALL-TIME (posted in − posted out), whatever window the figures above were
   *  asked for — one scope on every screen (Club Tier Stage 3a, C14). */
  balance: number;
}

/** One champion a sealed record keeps (mig 618's `champions`, one element): the one rule's own row (lib/champions.ts
 *  TierChampion), kept as it is, so the live Champions cards read it unchanged. Written once at seal by lib/tournament-seal.ts. */
export type SealedChampion = import('./champions').TierChampion;

export interface TournamentArchive {
  id: string;
  tournamentId: string | null;  // null if source tournament was deleted post-seal
  orgId: string;
  tournamentName: string;
  season: string;               // String year, e.g. "2026"
  division?: string;            // Comma-separated division names
  finalSnapshot: {
    tournament: Tournament;
    divisions: Division[];
    teams: Team[];
    games: Game[];
  };
  /** Every division's and tier's champion (mig 618). null = sealed before it: read winnerTeamName / runnerUpName. */
  champions: SealedChampion[] | null;
  winnerTeamId?: string;
  winnerTeamName?: string;
  runnerUpName?: string;
  totalTeams?: number;
  totalGames?: number;
  integrityHash: string;
  sealedAt: string;
  sealedBy?: string;
  /** When the club took it off its public site (mig 636); null = on the site. Read through `isOnClubSite`. */
  takenOffSiteAt: string | null;
}

// ── House League Module ───────────────────────────────────────────────────────

export type LeagueSeasonStatus =
  | 'draft' | 'registration_open' | 'registration_closed'
  | 'active' | 'completed' | 'archived';

export type LeagueRegistrationStatus =
  | 'pending_review' | 'active' | 'waitlisted' | 'declined' | 'withdrawn';

export type LeagueGameStatus =
  | 'scheduled' | 'completed' | 'cancelled' | 'postponed';

export interface LeagueSeason {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  sport: string;
  status: LeagueSeasonStatus;
  description: string | null;
  registrationFee: number | null;
  autoGenerateFees: boolean;
  autoApproveUnderCapacity: boolean;
  autoPromoteWaitlist: boolean;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  /** When the convenor pressed Close registration (mig 363); null while open, and on seasons closed before it. */
  registrationClosedAt: string | null;
  /** When registration last opened, a real moment (mig 682); null on seasons opened before it. Not `registrationOpenAt`, the plan. */
  registrationOpenedAt?: string | null;
  seasonStartDate: string | null;
  seasonEndDate: string | null;
  waiverText: string | null;
  /** The season's one early-bird day, the club's day (mig 361, 9b·2); read through lib/league-price.ts. */
  earlyBirdUntil: string | null;
  /** The club's own words on how to pay (mig 361, 9b·9); required before Open registration when any price is above $0. */
  howToPay: string | null;
  /** The form asks the unticked "may email me about future seasons" line (mig 361). */
  askEmailConsent: boolean;
  /** Board Ready Stage 1 (mig 461, ruling A8): friends a family can name per child, 0 (None: the form asks nothing) · 1 · 2.
   *  Asked only on a plan with friend requests (`friendRequestsOn`, lib/league-friends.ts). */
  friendRequestsMax: number;
  /** "Owing" turns amber on Registrations after this many days from acceptance (mig 368, 9b·8; starts at 14). */
  owingAmberDays: number;
  /** Schedule health's rules (mig 412, frame d3): a team may play twice in a day; home and away may differ by this many. */
  twiceInADayAllowed: boolean;
  homeAwayTolerance: number;
  /** Start next season (mig 432, 9f-2): the stored record, raw; read it only through `readStartedFrom`. Null when not started from another. */
  startedFrom?: unknown;
  /** The club's poster choices (mig 664, poster choices session 9E): the stored jsonb, raw; read it only through
   *  `posterChoicesOf` (lib/share-kit-choices.ts), which reads a missing or unknown choice as its default. */
  posterChoices?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface LeagueDivision {
  id: string;
  seasonId: string;
  name: string;
  capacity: number | null;
  sortOrder: number;
  /** Birth years (mig 349, Stage 4c-2): read through lib/born-years.ts with the season's sport's cut-off. */
  bornFromYear: number | null;
  bornToYear: number | null;
  /** The division's own price and early-bird amount (mig 361); null price = the season's. Read through lib/league-price.ts. */
  price: number | null;
  earlyPrice: number | null;
  /** A short line a family reads when two divisions share an age group (mig 361, 9b·13). */
  note: string | null;
  /** Teams published (mig 377, 9c·6): each family told its child's team. Publish schedule waits for it (9d2·8). */
  teamsPublishedAt: string | null;
  /** Schedule published (mig 409, 9d2·1): null = a draft nobody sees. Never cleared. */
  schedulePublishedAt: string | null;
  /** Games per team, Schedule health's third rule (mig 412): null = the number most of its teams were given. */
  gamesPerTeam: number | null;
  /** How long its games are, in minutes (mig 607, Scheduling Stage 8 S8·GL1): a slot holds as many as fit, back to back.
   *  Null = a game takes its whole slot. Saved with the games by Generate games and Generate the rest. */
  gameMinutes: number | null;
  /** Show standings (mig 423, 9e·5): false = no public table and no coach line; the admin table shows either way. */
  showStandings: boolean;
  createdAt: string;
}

export interface LeagueTeam {
  id: string;
  seasonId: string;
  divisionId: string;
  name: string;
  color: string | null;
  coachName: string | null;
  sortOrder: number;
  createdAt: string;
}

/** One address's status in the family app, as the club's registration record window shows it (Stage 4a, Part 8.1). */
export type FamilyAddressStatus =
  | { kind: 'joined'; at: string }
  | { kind: 'invited'; at: string; canSend: boolean }
  | { kind: 'notInvited'; canSend: boolean }
  | { kind: 'left' | 'removed'; at: string; canSend: boolean };

export interface FamilyAppFacts {
  first: FamilyAddressStatus | null;
  second: FamilyAddressStatus | null;
  /** The verified connections to this registration's child (Remove a parent), by address. */
  connected: { linkId: string; email: string }[];
}

export interface LeagueRegistration {
  id: string;
  seasonId: string;
  divisionId: string | null;
  playerFirstName: string;
  playerLastName: string;
  playerDateOfBirth: string | null;
  playerJerseyPref: string | null;
  playerPositionPref: string | null;
  playerNotes: string | null;
  guardianFirstName: string;
  guardianLastName: string;
  guardianEmail: string;
  /** The second parent's email (Signed-in family accounts Stage 3, mig 430): one per sign-up, null when none. It gets
   *  every email about the sign-up; it is NEVER a household key and never reaches a marketing or consent list. */
  guardianEmail2: string | null;
  /** Stage 3b (mig 448): when the second parent's own "stop these emails" cleared this sign-up's second address; set only by the
   *  club's registrations reads (lib/league-second-parent-stop.ts), only while the sign-up has no second address, else absent. */
  secondParentStoppedAt?: string | null;
  /** Signed-in family accounts Stage 4a (Part 8.1): each address's place in the app, set only by the club's registrations reads
   *  (lib/family-registration-status.ts) and only while the guardian tier is on, else absent. */
  familyApp?: FamilyAppFacts;
  guardianPhone: string | null;
  status: LeagueRegistrationStatus;
  waitlistPosition: number | null;
  teamId: string | null;
  registrationFeePaid: boolean;
  feeEntryId: string | null;
  adminNotes: string | null;
  source: 'public_form' | 'admin_manual';
  // When the guardian accepted the season waiver on the public form (mig 252).
  // null = not recorded: admin-manual rows, and every row written before the
  // acceptance was stored at all.
  waiverAcceptedAt: string | null;
  /** One reference shared by every child signed up together, and this child's place in it (mig 361, Q5). */
  signupRef: string | null;
  signupPosition: number | null;
  /** What this child pays, RECORDED at sign-up (mig 361); null = the season's price. Read through registrationOwes. */
  feeAmount: number | null;
  /** When the child was last accepted (mig 368, a trigger on every door); null = accepted before the fact existed, or not
   *  accepted. "Owing N days" counts from it (lib/league-money.ts). */
  acceptedAt: string | null;
  /** How a registration ended (mig 368): when, whether it was a released spot, and what happened to money it had. */
  endedAt: string | null;
  spotReleased: boolean;
  endMoney: 'refunded' | 'kept' | null;
  endMoneyReason: string | null;
  /** The family asked, from the status page, to withdraw this child (mig 370); the note they wrote. */
  withdrawRequestedAt: string | null;
  withdrawRequestNote: string | null;
  /** When the desk last emailed the family the pay link (Stage 12b, mig 374): "Pay link sent" on the row. */
  payLinkSentAt?: string | null;
  /** When the club last sent a new "Your sign-up" link, stopping the old one for the whole sign-up (mig 419, Signed-in
   *  family accounts Stage 1): the history's "New link sent; the old one stopped". */
  linkReplacedAt?: string | null;
  registeredAt: string;
  updatedAt: string;
}

export interface LeagueGame {
  id: string;
  seasonId: string;
  divisionId: string;
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt: string | null;
  /** Optional game end; the clash check assumes 90 minutes when null (mig 229). */
  endsAt: string | null;
  /** Picked venue/surface from the ORG venue library — not per-season copies (mig 229). */
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The part of a split field it takes from its club slot (Club schedules Stage 2, mig 541/552); absent on the whole
   *  field. House league never splits a field itself (round 2 Ask 1 A). */
  sectionMask?: number;
  /** Display cache: server-derived from the picked venue, free text only when none picked. */
  location: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: LeagueGameStatus;
  notes: string | null;
  /** The division game time it sits on: league_slot_uses' key, its slot (mig 409, 9d2b·B). */
  slotUseId: string | null;
  /** Re-dated since families last heard: the date they heard ("Moved · Was …", mig 409, 9d2b·D). Kept by the database. */
  movedFrom: string | null;
  createdAt: string;
  updatedAt: string;
}

export type LeaguePracticeStatus = 'scheduled' | 'cancelled';

export interface LeaguePractice {
  id: string;
  seasonId: string;
  divisionId: string | null;
  teamId: string;
  scheduledAt: string | null;
  endsAt: string | null;
  /** Picked venue/surface from the ORG venue library (mig 229) — one booking pool with games. */
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The part of a split field it takes from its club slot (mig 541/552); absent on the whole field. */
  sectionMask?: number;
  /** Display cache: server-derived from the picked venue, free text only when none picked. */
  location: string | null;
  notes: string | null;
  status: LeaguePracticeStatus;
  recurrenceGroupId: string | null;
  /** The club's slot this practice was handed out from (Practice time, Stage 11b Part 4; mig 392) — null when booked by
   *  hand. A club practice changes only in the club's schedule (9d2·5). */
  clubScheduleSlotId: string | null;
  /** Its schedule's name ("From {schedule}"), when a route reads it alongside (the Practices view does). */
  fromSchedule?: string | null;
  /** Its slot is the season's OWN time (Scheduling end to end Stage 6, S6·3; read alongside `fromSchedule`): it moves and
   *  is removed like a practice placed by hand, never "Only the club can move or remove this practice". */
  ownTime?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Summary shape for the season overview card
export interface LeagueSeasonSummary {
  season: LeagueSeason;
  divisionCount: number;
  activeRegistrationCount: number;
  waitlistCount: number;
  pendingReviewCount: number;
  teamCount: number;
  /** The divisions' spots added up; null when a division has no size (or there are none) — the home then counts players. */
  spotCount: number | null;
  /** Active registrations whose fee is above $0 and not marked received (the status windows' loose end; 0 on a free season). */
  unpaidFeeCount: number;
  /** Required checklist steps still to do before Open registration (lib/house-league-season.ts seasonChecklist). */
  checklistLeft: number;
}

// ── Rep Teams Module ──────────────────────────────────────────────────────────

export type RepProgramYearStatus = 'draft' | 'active' | 'completed' | 'archived';

export interface RepTeamGroup {
  id: string;
  orgId: string;
  name: string;
  displayOrder: number;
  createdAt: string;
}
export type RepTryoutRegistrationStatus = 'pending_review' | 'offered' | 'waitlisted' | 'accepted' | 'declined' | 'withdrawn';
/**
 * What a roster row IS. Two of these are a lifecycle (`active` → `inactive`); the third is a
 * different KIND of entry entirely.
 *
 * `callup` (mig 309) — a player borrowed for one or more individual GAMES. **Not on the roster.**
 * Every roster read in the portal filters `status === 'active'`, so a call-up is excluded from
 * dues, skills & goals, awards, documents, tryouts, family audiences, the roster count, every
 * season-long playing-time figure, Season Wrapped, the closed-season roster shelf and next
 * season's rollover — for free, and for anything built later. That is why this is a status rather
 * than a flag: a flag would have been INCLUDED by all of them and fails open.
 * A call-up reaches a game only through `rep_team_call_up_appearances`.
 *
 * ⚠ `'released'` USED TO BE HERE AND NEVER EXISTED. It was in this type from the beginning and the
 * check constraint never allowed it, so it could be rendered (`season-end` printed "Left during the
 * season") and never written. Removed with mig 309.
 * **The type and the live constraint must agree** — `tests/unit/roster-status-constraint-guard.test.ts`
 * now asserts it, so the next value added here cannot repeat that.
 */
export type RepRosterStatus = 'active' | 'inactive' | 'callup';
/**
 * The KINDS of event on a coach schedule. `league_game` is the stored key for what the product
 * calls a **Game** (label changed 2026-09-20 — the key stays because renaming an enum value is a
 * migration across every reader for no product value). `scrimmage` is NOT a kind since mig 306:
 * a scrimmage is a Game with `isScrimmage` set — a decision about a game, not a kind of event.
 */
export type RepEventType =
  | 'external_tournament'
  | 'tournament_game'
  | 'league_game'
  | 'practice'
  | 'team_event';
/**
 * One attendance answer (mig 483, One attendance record ruling 2026-11-13). `maybe` is a family's (or, where families can answer,
 * a coach's) before the event; a Maybe still standing counts as Not marked in EVERY stat (ruling 2) — `countedAttendanceStatus`.
 */
export type RepAttendanceStatus = 'unknown' | 'attending' | 'absent' | 'late' | 'maybe';
/** Who set the current attendance answer (mig 483). */
export type RepAttendanceSetter = 'coach' | 'family' | 'system';
export type RepDocumentType = 'waiver' | 'medical_consent' | 'code_of_conduct' | 'other';

export interface RepTeam {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  sport: string;
  /** A STANDALONE team's typed division. A club team's age group is read, never typed (lib/team-age-group.ts); its
   *  `division` is neither written nor shown since Team Structure Stage 1. */
  division: string | null;
  /** The team's level (rep_team_groups, shown as "Level"). */
  groupId: string | null;
  groupName: string | null;
  /** The team's optional label from its club's list (rep_team_labels, mig 596). */
  labelId: string | null;
  description: string | null;
  color: string | null;
  isArchived: boolean;
  /**
   * Who may see this team's games and practices (Chunk D, mig 215): `staff` | `families` |
   * `public_link`. Carried on the mapped team so a caller that already loaded it can answer
   * "is anything family-facing switched on here?" without a second query — the public team
   * page reads it to skip the family lookups entirely for the ~all teams that never opt in.
   * It is NOT the enforcement point: every family/public read re-checks it server-side.
   */
  scheduleVisibility: 'staff' | 'families' | 'public_link';
  /** "Families say if they're coming" (mig 476, Signed-in family accounts Stage 4b): off | games | games_and_practices. Normalised
   *  fail-closed (an unknown value is off). NOT the enforcement point: lib/family-availability.ts re-checks every gate. */
  familyAnswers: 'off' | 'games' | 'games_and_practices';
  /**
   * Club Shared Book (mig 227): is this team sharing its opponent book with the club's other
   * sharing teams? The head coach's own switch, and also the RECIPROCITY key — a team reads
   * its siblings' books only while this is true for itself (owner ruling §8 Q2, enforced
   * server-side, never in the client). Lives on the TEAM, not the season: a book spans years.
   */
  shareClubBook: boolean;
  /**
   * The team layer of document branding (mig 259, PDF Export Quality decision 7): the look the
   * "How your documents look" card writes. Every key optional — an absent key inherits the
   * club's (organizations.pdf_settings) at resolve time. Lives on the TEAM, not the season: a
   * crest outlasts a program year. Resolution happens server-side only
   * (lib/export/resolve-pdf-settings.ts); nothing should read this raw to build a document.
   */
  pdfLook: { logoDataUrl?: string; accentColor?: string; footerText?: string } | null;
  /**
   * The team's arrival habit (mig 307, Arrival & Places D2): how many minutes before a game / a
   * practice the team is expected, from the same seven answers the form's Arrival dropdown offers
   * (`ARRIVAL_PRESET_MINUTES` in lib/coach-arrival.ts). `null` = the team asks nothing and a new
   * event's Arrival starts at None. Lives on the TEAM, not the season: a habit, not a fact about a
   * year. A new event is SEEDED from it at open time — the event's own `arrivalTime` is the record,
   * so changing the default later moves nothing already on the calendar.
   */
  arrivalBeforeGameMin: number | null;
  arrivalBeforePracticeMin: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A place the team keeps (mig 307, Arrival & Places D4–D8): the name a coach recognises, the street
 * address that powers the map link, the diamond or field the team usually plays on there, and a
 * note that shows on the event ("park behind the arena"). Per team, crossing seasons. An event
 * that picks a place keeps its OWN copy of name / address / diamond (`RepTeamEvent.location`,
 * `.locationAddress`, `.fieldNumber`) plus `placeId` as the link — editing a place never rewrites
 * a past event; the route offers to update upcoming ones.
 */
export interface RepTeamPlace {
  id: string;
  orgId: string;
  teamId: string;
  name: string;
  address: string | null;
  fieldNumber: string | null;
  note: string | null;
  /** Present on the library GET only: how many of the team's events are linked to this place. */
  count?: number;
  /** Present on the library GET only: the start of the most recent linked event, for "recent first". */
  lastUsedAt?: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// Lineup Intelligence P3 (mig 172). Season-default innings caps for the game-day auto-fill,
// stored on rep_program_years.lineup_settings. App-enforced (lib/lineup-caps.ts); null = OFF.
export interface LineupSettings {
  maxInningsPerPosition: number | null;    // rotation cap: max innings any one player at a field spot (not the mound)
  pitcherMaxInningsDefault: number | null; // team default arm-care ceiling for pitching
  minInningsPerPlayer: number | null;      // min-play floor — everyone gets at least this many on-field innings
}
// Per-game override (rep_team_lineups.rules_override) — any subset; a missing key falls back to the
// season default. Persisted so a tournament with different rules sticks to that game.
export interface LineupRulesOverride {
  maxInningsPerPosition?: number | null;
  pitcherMaxInnings?: number | null;
  minInningsPerPlayer?: number | null;
}

// ⚠ `CoachSeasonOption` — one entry in a team's season switcher — was DELETED on 2026-08-16 with
// the switcher itself (Design A, P2 of COACH_MEMBERSHIP_HISTORY_IN_PLACE_PLAN.md). The working
// season a page renders is resolved from the assignment arrays the shell already holds; see
// `CoachWorkingSeason` in lib/coach-season-view.ts. Nothing crosses the wire per-season any more.

export interface RepProgramYear {
  id: string;
  teamId: string;
  orgId: string;
  name: string;
  year: number;
  status: RepProgramYearStatus;
  /** The team name this season was PLAYED UNDER (mig 630). NULL = read the team's current name. Read it through
   *  lib/season-team-name.ts, never directly. */
  teamName: string | null;
  tryoutOpen: boolean;
  tryoutDescription: string | null;
  /** The season's birth years (mig 349, Stage 4c-2): read through lib/born-years.ts with the club's cut-off for the
   *  team's sport. An empty side is no limit on that side. */
  bornFromYear: number | null;
  bornToYear: number | null;
  /** Start next season wrote the pair one year later; the note under the boxes shows until the club saves them. */
  bornYearsCarried: boolean;
  budgetAmount: number | null;
  autoRemindersEnabled: boolean;
  /** How this team's dues credits meet its bills (mig 233, owner Call 2 2026-08-14). */
  creditApplication: import('./dues-credits').CreditApplicationMode;
  /** The team's standard share (0-100) a player keeps of what they raise or bring in (mig 237).
   *  ⚠ It PRE-FILLS the new-fundraiser and new-sponsor forms and nothing else — never applied to
   *  a record that already exists, the same rule `player_rebate_percent` follows per entry. */
  defaultPlayerCreditPercent: number;
  /**
   * Cash the team was already holding on day one of this season (mig 262).
   *
   * ⚠⚠ NULL IS NOT ZERO. "Nothing was carried" and "we started at zero" are the same number and
   * different facts — the register and the Months report hide the line entirely for the first, so a
   * team's first season shows no opening line rather than a line of dashes. Born at
   * `Start next season` from the closing season's own register figure; corrected in Team settings →
   * Money, which is the ONLY correction path (the carry is a handoff, not a live link).
   */
  openingBalance: number | null;
  /** Which season it was carried FROM (mig 262) — the provenance the settings row reads back.
   *  Null when a coach typed the figure for a first season that began mid-stream. */
  openingBalanceFromYearId: string | null;
  lineupSettings: LineupSettings | null; // P3 season-default caps (mig 172)
  createdAt: string;
  updatedAt: string;
}

export interface RepTeamCoach {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  userId: string;
  coachRole: 'head_coach' | 'assistant_coach';
  /** Per-assistant capability grants (jsonb, mig 173). NULL = assistant least-privilege
   *  defaults; ignored for head coaches. See lib/coach-capabilities.ts. */
  capabilities: import('./coach-capabilities').AssistantCapabilityGrants | null;
  createdAt: string;
}

export interface RepTryoutRegistration {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  /** The child this sign-up is one season of (mig 435; Stage 14 S3 reads it at accept). */
  childId: string;
  playerFirstName: string;
  playerLastName: string;
  playerDateOfBirth: string | null;
  playerNotes: string | null;
  /**
   * Where they played last season, in the family's own words (mig 265) — free text, never a
   * dropdown of levels (A/AA/AAA/Rep/House mean different things per sport and association, and
   * this product is sport-neutral). A CLAIM, not a verified fact: the coach's Add player form
   * pre-fills it from a prior-season ROSTER match and labels it as such, but never locks it.
   * NULL = nobody was asked (every row the public form or club admin wrote); '' = asked, left blank.
   */
  lastSeasonTeam: string | null;
  guardianFirstName: string;
  guardianLastName: string;
  guardianEmail: string;
  guardianPhone: string | null;
  status: RepTryoutRegistrationStatus;
  adminNotes: string | null;
  // Consent capture (PIPEDA/CASL), Phase 1.1. Since 2026-07-30 (CASL unbundling, owner-decided):
  // data-collection + eligibility are REQUIRED to submit — a non-null consentAt means those two
  // were ticked. consentEmailComms is OPTIONAL genuine MARKETING consent (club news / future
  // seasons); tryout STATUS emails are transactional and never gated on it. Rows consented
  // before the unbundling have all three true. NULL consentAt on pre-gate rows = no record.
  consentDataCollection: boolean | null;
  consentEmailComms: boolean | null;
  consentEligibility: boolean | null;
  consentAt: string | null;     // server timestamp at submit
  consentIp: string | null;     // best-effort client IP, captured server-side only
  // Tryout-day candidate fields (Phase 2A, mig 165). One bib + check-in per candidate per tryout.
  bibNumber: string | null;
  isCheckedIn: boolean;
  checkedInAt: string | null;
  // Guardian offer-response loop (Phase 2B.5, mig 170). offerResponse is the family's self-serve
  // answer via the no-login token page; DISTINCT from status (coach still finalizes the roster add).
  // The token hash itself is never mapped to the client. offerExpiresAt is the 7-day deadline.
  offerSentAt: string | null;
  offerExpiresAt: string | null;
  offerResponse: 'accepted' | 'declined' | null;
  offerRespondedAt: string | null;
  /**
   * STICKY — when an offer was FIRST extended (mig 223). Stamped by a DB trigger on the first
   * transition to 'offered' and never cleared.
   *
   * ⚠ NOT interchangeable with `offerSentAt`, which is the live offer-email state and is WIPED by
   * `clearTryoutOffer` on any transition away from 'offered' (correct — a stale accept link must
   * die). That wipe is why offer HISTORY was unprovable before this column, and why the tryout
   * report's funnel could only claim current standing. NULL on rows whose record-only offer left
   * no timestamp behind to backfill from — never inferred from `updatedAt`.
   */
  firstOfferedAt: string | null;
  submittedAt: string;
  updatedAt: string;
}

/** The tryout/evaluation workspace — 1:1 with a program year (mig 165). Owns blind-mode + the
 *  Phase-2B score-lock; FK anchor for sessions and future 2B tables. */
export interface RepTryout {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  isAnonymous: boolean;        // blind evaluation default-ON, freely switchable (owner 2026-08-25)
  /** The FIRST moment names were shown, stamped once and never cleared — the tryout report's
   *  evidence for "blind throughout", which `isAnonymous` stopped being the day the switch became
   *  two-way. NULL = nobody has ever seen a name against a score on this tryout. */
  namesShownAt: string | null;
  scoresLockedAt: string | null;  // reserved for Phase 2B one-way reveal/lock
  scoresLockedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RepTryoutSessionStatus = 'scheduled' | 'cancelled';

/** A scheduled date/time/location block of a tryout (mig 165). Projected onto the coach schedule
 *  at read time as a distinct read-only item — never a rep_team_events row. */
export interface RepTryoutSession {
  id: string;
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  locationAddress: string | null;
  fieldNumber: string | null;
  /** The club's venue and facility (mig 319) — a tryout day joins the clash check (owner, 2026-10-08). */
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  label: string | null;
  status: RepTryoutSessionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RepTryoutRubricCategory {
  key: string;              // stable id a score row references
  label: string;
  weight: number;           // relative weight in the composite ranking
  instructions?: string;    // optional evaluator guidance
}

/** The evaluation scorecard for a tryout — 1 per tryout (Phase 2B, mig 166). */
export interface RepTryoutRubric {
  id: string;
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  name: string | null;
  scaleMax: number;         // 5 or 10
  categories: RepTryoutRubricCategory[];
  createdAt: string;
  updatedAt: string;
}

/** A no-account co-coach scoring link (Phase 2B.2). token_hash is never surfaced. */
export interface RepTryoutEvaluatorSession {
  id: string;
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  evaluatorName: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

/** One evaluator score for one candidate on one rubric category (Phase 2B.2). */
export interface RepTryoutScore {
  id: string;
  evaluatorSessionId: string;
  registrationId: string;
  tryoutId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  categoryKey: string;
  score: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

// Lineup Intelligence player profile (mig 171). Additive richness ON TOP of primary/secondary,
// which stay authoritative for the top-two "Best" positions. Null on legacy rows and on rows
// created by non-picker paths (quick-add, tryout-accept, season rollover). Shape + vocabulary are
// app-enforced (lib/lineup-profile.ts, validated against the team Sport Pack) — no DB CHECK.
//
// Three states per position (owner ruling 2026-09-12, depth-chart three-states plan): a position
// is one of the player's ranked Best spots, a Never, or BLANK — and blank means "fine anywhere
// they're not Never". The former fourth bucket ("Okay" / `canPlay`) was folded into the Best tail
// by migration 291; the normalizer ignores a stray `canPlay` key on a row it has not reached.
export interface LineupPitcherProfile {
  rank: number;              // 1 = ace; lower number = higher priority (P2)
  maxInnings: number | null; // per-player arm-care cap; null = use the season default (P2)
}
export interface LineupProfile {
  morePreferred: string[];   // "Best" positions ranked 3+ (primary/secondary hold ranks 1 & 2)
  never: string[];           // hard exclusions the auto-fill will NEVER assign
  pitcher: LineupPitcherProfile | null; // P2; null = not a pitcher
  aSquad: boolean;           // P4; gold-medal starter
}

export interface RepRosterPlayer {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  tryoutRegistrationId: string | null;
  /** The child this entry is one season of (`org_children`, mig 435 — Club Tier Stage 14 S2). Every entry has one; two
   *  entries share it only by a fact (the roll, an accepted tryout) or a person's yes (a confirmed returning-player link). */
  childId: string;
  source: 'tryout' | 'admin_manual';
  playerFirstName: string;
  playerLastName: string | null;
  playerDateOfBirth: string | null;
  playerNumber: string | null;
  primaryPosition: string | null;
  secondaryPosition: string | null;
  status: RepRosterStatus;
  guardianFirstName: string | null;
  guardianLastName: string | null;
  guardianEmail: string | null;
  guardianPhone: string | null;
  notes: string | null;
  adminNotes: string | null;
  // Wave B player-profile fields (mig 157)
  medicalNotes: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  /** The once-a-season health check (mig 441, Club Tier Stage 14 S4): when someone confirmed - or saved - the medical note
   *  and emergency contact on THIS season's entry. Never copied by the roll or the picker. */
  healthConfirmedAt: string | null;
  bats: string | null;        // 'L' | 'R' | 'S'
  throws: string | null;      // 'L' | 'R'
  jerseySize: string | null;  // YS|YM|YL|AS|AM|AL|AXL
  // Lineup Intelligence profile (mig 171) — enriches auto-fill; null on legacy/non-picker rows.
  lineupProfile: LineupProfile | null;
  /** "Leave out of share pictures" (mig 620, Coach Awards and Goals Stage 4, L4): no award share picture, and Season
   *  Wrapped's picture drops its Most awarded tile for this player. Not the family keepsake. Carried by the roll. */
  leaveOutOfSharePictures: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RepLineupMode = 'nine_player' | 'everyone_bats';

// A labelled resource attached to a coach event (Phase 4). V1 = 'link'; 'file' reserved for V2.
export interface RepEventResource {
  type: 'link' | 'file';
  label: string;
  url: string;
}

// ── Practice plans (mig 213) ─────────────────────────────────────────────────
// The plan that lives on a practice event. SHAPE ONLY lives here (this file is a pure leaf with
// no imports); every rule — validation, caps, the running clock, the random draw and the rotation
// grid — lives in `lib/rep-practice-plan.ts`. Same split as `RepEventResource`/`lib/rep-event-resources`.

/**
 * How long a block runs: a number of minutes, or exactly one "rest of practice" block per plan.
 *
 * ⚠ **Ranges were REMOVED 2026-08-01 (owner), reversing D13's "optional to".** A block that might
 * run 25 *or* 35 minutes makes the next block's start time unknowable — which is the single
 * question the running clock exists to answer, so the feature was undermining its own payoff. A
 * coach who wants slack types one number with the slack already in it. Do not re-add without
 * solving what the clock shows for every block after an open-ended one.
 */
export interface PracticeDuration {
  minutes: number | null;
  restOfPractice?: boolean;
}

/** How a rotation's groups were arrived at (D21). */
export type PracticeGroupSource = 'manual' | 'random' | 'previous';

export interface PracticeGroup {
  id: string;
  name: string;
  playerIds: string[];
}

/** How a set of groups is drawn — so many groups, or so many players in each (D21). */
export type PracticeDrawMode = 'groups' | 'perGroup';

/**
 * A SET OF GROUPS that belongs to the PRACTICE (groups at every level, owner rulings G1–G8,
 * 2026-09-28 — docs/projects/active/COACH_PRACTICE_GROUPS_PLAN.md). "Throwing partners · 5 pairs",
 * "Batteries · 3 pairs", "Circuit groups · 3 groups". A block with no stations, a station that does
 * not rotate, and a rotation each POINT at one set (`groupingId`) — never a copy — so moving a late
 * arrival into a pair moves them in every block that uses the pairs (G1). Until this, groups lived
 * only on a rotating block (`PracticeRotation.groups`); the sanitiser lifts those onto this list on
 * read, so a plan saved before it reads forward with nothing lost (G3).
 *
 * ⚠ People still live at exactly ONE level (owner ruling 2026-08-01): a level holds its own names
 * OR points at a set, never both, and when it points at a set the set's groups ARE its people.
 */
export interface PracticeGrouping {
  id: string;
  /** The coach's own name for it ("Throwing partners"); the one the menus and the fold read. */
  name: string;
  groups: PracticeGroup[];
  groupSource: PracticeGroupSource;
  /**
   * Who the set is FOR — the players a block had chosen when it was split ("Split them into
   * groups…"): the draw deals from them and "Not in a pair" names only them. Absent = the whole team
   * (who replied yes, as every draw has always read it).
   */
  forPlayerIds?: string[];
  /**
   * The set's SHAPE — pairs, or so many groups — as the coach last set it in the room (and how the
   * next Draw deals). It decides the set's words: a set made as pairs keeps saying pairs when hand
   * moves leave it uneven ("3 pairs · one of 3, one of 1"). A TEMPLATE keeps it once its players are
   * gone — the practice then draws its own from that night's roster.
   */
  draw?: { mode: PracticeDrawMode; n: number };
  /**
   * Made from the Groups list itself ("+ Groups for tonight", "+ Make groups") — the one kind of set
   * that may stand on the practice with nothing using it (owner ruling 2026-09-28). Every other set
   * lasts only while a block, a station or a circuit uses it, and leaves the list with its last use.
   * Cleared the moment something uses it: from then on it is an ordinary set.
   */
  standing?: true;
}

/**
 * D27 — a station, split by SOURCE. **A station IS the drill** (owner-confirmed 2026-08-01), and
 * Phase 2 makes that literal: the DRILL supplies the shape + the teaching, the PRACTICE supplies
 * the people + the moment. The two halves are marked below and the divide is load-bearing —
 * `_PracticePlanEditor` renders the drill half read-only when `drillId` is set, and the field
 * screen, the run screen and the printed sheet all read the drill half in preference to the
 * block's.
 *
 * ⚠ **There is NO `count`** (owner ruling 2026-08-01). It read as "how many times" or "how long",
 * would have been 1 almost every time, and a coach wanting three of something adds the drill three
 * times or says so in `note`. A legacy 1a value is simply dropped on the next save.
 */
export interface PracticeStation {
  id: string;
  name: string;

  // ── The DRILL half ──
  // Read-only in the plan whenever `drillId` is set (owner ruling 2026-08-01): a drill is an
  // IDENTITY CLAIM, so "used 8x" has to mean eight of the same thing. Editing detaches instead.
  /** "What you're doing". ⚠ New in Phase 2 — see `drillId` for how older plans still read. */
  description?: string;
  /** "What you're watching for" — D28's direct answer to a coach arriving at a station cold. */
  goal?: string;
  coachingPoints?: string[];
  setup?: string;
  /**
   * Legacy free-text equipment labels — kept for stations saved before the real 'equipment'
   * library existed (mig 266). A station carries EITHER this OR `equipmentTagIds`, never edits
   * both: the picker resolves this against the team's library the moment a coach opens the plan
   * (best-effort NAME match, no auto-minting), and the next save writes `equipmentTagIds` only.
   */
  equipment?: string[];
  /** Real 'equipment' tag ids (mig 266) — the current picker's storage. See `equipment` above. */
  equipmentTagIds?: string[];

  /**
   * PROVENANCE ONLY — which library drill this station was picked from.
   *
   * ⚠ **Nothing renders from this id.** Every word above is COPIED into the plan when the drill is
   * added, so a plan never depends on `rep_team_drills` to display: a retired drill keeps reading
   * for ever, and there is no dangling-id failure of the kind §10.3 refused for staff tags. The id
   * answers "used 8x" — and, since save-over D3 (2026-10-02), it is what a saved drill is RE-COPIED
   * through into practices that haven't started (`refreshPlanFromDrill`); one that has started keeps
   * what it ran. It is CLEARED the moment a coach detaches to edit — at which point it is no longer
   * the same drill, which is the entire point of the read-only rule.
   */
  drillId?: string;
  /**
   * The drill's tag NAMES, SNAPSHOTTED at add time (the `rep_player_measurables.unit` precedent).
   * Lets the focus rail match without a join, and stops a later re-tagging silently rewriting what
   * a past practice was about — the property that makes a read-only past plan honest about what the
   * coach could see AT THE TIME.
   *
   * ⚠ NAMES, not ids, and that is deliberate: a plan must render with no dependency on the tag
   * table, exactly as it renders with no dependency on the drill table. A merged-away tag still
   * reads correctly in every practice already written.
   */
  drillTags?: string[];

  // ── The PRACTICE half — always editable, never written back to the library ──
  /**
   * Legacy free-text staff labels — kept for stations saved before the real 'staff' library
   * existed (mig 266). A station carries EITHER this OR `staffTagIds`, never edits both. Names,
   * never grants — a staff entry carries no account and no capability, tag or not.
   */
  staff?: string[];
  /** Real 'staff' tag ids (mig 266) — the current picker's storage. See `staff` above. */
  staffTagIds?: string[];
  /** ⚠ Only when the block has stations that do NOT rotate. See `blockRotates`. */
  playerIds?: string[];
  /**
   * The practice's set of groups this station uses ("Batteries" at the bullpen) — in place of,
   * never beside, `playerIds`, and only where `playerIds` may live (a station that does not rotate:
   * in a circuit the groups hold the people, and a different group arrives every round — G4).
   */
  groupingId?: string;
  rotationNote?: string;
  /** "Just for tonight" — the one-off note that is never saved back to the drill. */
  note?: string;
}

/**
 * D22–D26 — a real carousel: the grid is computed rather than typed.
 *
 * ⚠ There is deliberately NO `totalMinutes` here (removed 2026-08-01). A rotation runs for exactly
 * as long as its block does, so storing the length twice invited the two numbers to disagree —
 * the block's own `duration` is the single source.
 *
 * `intervalMinutes` is nullable because it has a sensible DERIVED default: the block's length
 * divided by the number of stations, i.e. everyone gets one turn each. Left null it follows the
 * block and the station count as they change; set, it is the coach's choice and stays put.
 */
export interface PracticeRotation {
  intervalMinutes: number | null;
  /**
   * Which of the practice's sets rotates here (G3, 2026-09-28) — absent until the coach chooses or
   * draws one. ⚠ The groups themselves are the SET's (`PracticePlan.groupings`); they used to be
   * stored here, and a stored `groups` list is read once more, lifted onto the plan's list, and
   * never written again (`sanitizePracticePlan`).
   */
  groupingId?: string;
  /**
   * A HAND-ARRANGED rotation (practices re-evaluation stage 3, owner ruling D14, 2026-09-16) —
   * absent for the standard carousel (every group forward one station a round). When present it
   * is read INSTEAD of the carousel by `computeRotation`, but only while it still FITS: the same
   * named stations, the same groups and the same round count it was made for. A change to any of
   * those drops it (the sanitiser and the editor's settle pass both do) and the editor says so —
   * reset and stated, never half-kept. The clock is never in here: WHERE each group stands, not WHEN.
   */
  arrangement?: PracticeRotationArrangement | null;
}

/**
 * Which group stands where, round by round. `placements[r][groupId]` is a station id, or `null`
 * for a group that SITS THAT ROUND OUT; a group missing from a round takes its standard place.
 * `stationIds` / `groupIds` are the sorted ids the arrangement was made for and `rounds` the
 * round count — the fit check (`arrangementFits`), so a renamed or reordered station keeps the
 * arrangement and an added or removed one does not.
 */
export interface PracticeRotationArrangement {
  stationIds: string[];
  groupIds: string[];
  rounds: number;
  placements: Record<string, string | null>[];
}

/**
 * A block is one stretch of the practice. It may hold stations; if it holds two or more, they
 * either ROTATE (groups move between them) or run separately (each station keeps its own players).
 *
 * ⚠ **People live at exactly ONE level** (owner ruling 2026-08-01) — see `blockRotates`:
 *   · no stations       → the block's `playerIds`, or the set it points at (`groupingId`)
 *   · stations, no rotate → each station's `playerIds`, or its set
 *   · stations, rotating  → the rotation's set only (`rotation.groupingId`)
 * Whichever level doesn't apply is stripped on save, so no surface can ever show two different
 * answers to "who's here".
 */
export interface PracticePlanBlock {
  id: string;
  /**
   * Do the stations rotate? **Defaults to TRUE** (undefined = rotate) and is only meaningful
   * with two or more stations — always read it through `blockRotates`, never directly.
   */
  rotates?: boolean;
  title: string;
  description?: string;
  goal?: string;
  duration: PracticeDuration;
  /** Legacy free-text staff labels. A block carries EITHER this OR `staffTagIds`. See `PracticeStation.staff`. */
  staff?: string[];
  /** Real 'staff' tag ids (mig 266). See `PracticeStation.staffTagIds`. */
  staffTagIds?: string[];
  /** ⚠ Only when the block has NO stations. */
  playerIds?: string[];
  /**
   * The practice's set of groups this block uses ("In pairs · Throwing partners") — in place of,
   * never beside, `playerIds`, and only while the block has no stations (it is the activity). A
   * station arriving takes it with the block's other people (D8: people move, never vanish).
   */
  groupingId?: string;
  /**
   * The activity's kit — real 'equipment' tag ids (mig 266), ⚠ only while the block has NO
   * stations (practices re-evaluation stage 2, owner ruling D11, 2026-09-15). Kit lives at exactly
   * ONE level, the same law as people: a block with no stations IS the activity and carries it; once
   * a station exists each station carries its own. Unlike `playerIds`, the sanitiser MOVES this when
   * the first station arrives (onto a written first station, or up into the plan's list when that
   * station is a drill) rather than deleting it — kit typed on a block never vanishes. No legacy
   * free-text twin: the field is younger than the library.
   */
  equipmentTagIds?: string[];
  coachingPoints?: string[];
  stations?: PracticeStation[];
  /** Groups + the clock. Present when the block's stations rotate. */
  rotation?: PracticeRotation | null;
  /**
   * PROVENANCE ONLY — which CIRCUIT this block was placed from (practices re-evaluation stage 4,
   * owner ruling L9, 2026-09-16; mig 302), plus its name snapshotted at placement so the line
   * keeps reading after a rename or a retire. The template's idiom (`PracticePlan.templateId`)
   * one level down, and it follows the TEMPLATE's rule, not the drill's: a placed circuit is
   * SCAFFOLDING — fully editable, and the id SURVIVES every edit, because "started from Skills
   * circuit" stays true however much the coach then changes it. Nothing renders from the circuit
   * row itself. Optional and whitelisted by the sanitiser; no plan version bump.
   */
  circuitId?: string;
  circuitName?: string;
}

export interface PracticePlan {
  version: number;
  goal?: string;
  /**
   * Free text about the practice, under the goal — the paragraph where the goal is the headline
   * (owner ask 2026-09-14). Shape, like the goal: a template keeps it, the sheet prints it.
   */
  description?: string;
  /**
   * What kind of practice this is ("Hitting", "Fielding" …) — COACH-TYPED tags, never a fixed
   * list, because the vocabulary is sport-specific and this platform is not.
   *
   * ⚠ A LABEL ONLY in slice 1a: it does not filter the focus rail. Filtering needs focus areas to
   * carry a category, which the drill library pays for in Phase 2 (D16) — and when it lands,
   * non-matching areas DIM, never hide (owner ruling 2026-08-01), so a player whose only focus
   * areas are off-type never vanishes from a coverage list.
   */
  practiceTypes?: string[];
  /** Legacy free-text equipment labels for the whole practice. A plan carries EITHER this OR `equipmentTagIds`. */
  equipment?: string[];
  /**
   * Real 'equipment' tag ids (mig 266). See `equipment` above.
   *
   * What is STORED here is the coach's extras — kit that belongs to no block (water, the first-aid
   * kit). What the practice SHOWS and PRINTS is the bag: this list ∪ every block's and station's
   * kit, derived at read time (`practiceKitBag`, stage 2 D11) and never written down. A block's
   * kit that had to move up (its first station was a drill) lands here, once, in the sanitiser.
   */
  equipmentTagIds?: string[];
  blocks: PracticePlanBlock[];
  /**
   * Tonight's sets of groups (G1–G8, 2026-09-28) — the practice level. Every set made tonight lives
   * here, whichever block made it; blocks, stations and rotations point at one by id. A set nothing
   * points at is kept (a coach may make "groups for the night" before any block asks for them).
   */
  groupings?: PracticeGrouping[];

  /**
   * PROVENANCE ONLY — which plan TEMPLATE this practice was started from (Phase 3).
   *
   * ⚠ Exactly the `PracticeStation.drillId` idiom, one level up, and it means the same thing:
   * nothing renders from the template row, because loading a template COPIES its shape. Editing
   * the template later cannot rewrite a practice already written, and a retired template keeps
   * reading for ever. The id answers "Started 8 plans".
   *
   * ⚠ **And here the two rules diverge, deliberately.** A loaded DRILL stays read-only and its id
   * is cleared the moment a coach edits it, because a drill is an identity claim. A loaded
   * TEMPLATE is fully editable from the first keystroke and KEEPS this id, because a template is
   * scaffolding: "this plan started from Standard Tuesday" stays true however much the coach then
   * changes. Making these two consistent would break one of them.
   */
  templateId?: string;
  /**
   * The template's NAME, snapshotted at load time — the same reason `drillTags` snapshots names.
   * The provenance line must keep reading after the template is renamed or retired, with no
   * dependency on the template table.
   */
  templateName?: string;
  /**
   * Whether this plan carries "What everyone's working on" — the roster's focus areas, read from
   * Skills & goals — as a section of the sheet (owner ruling 2026-09-14: the rail is an ADDITION
   * a coach puts on a plan, not a standing part of every sheet; a team that never uses goals
   * never sees it). Stored only when true. It is SHAPE, so a template keeps it and a plan started
   * from that template inherits it; the section itself still renders and prints only for a coach
   * who may read goals.
   */
  includeFocusAreas?: boolean;
}

export interface RepTeamEvent {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  eventType: RepEventType;
  name: string;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  location: string | null;          // human-readable place NAME (shows on schedule + the place picker)
  locationAddress: string | null;   // optional street address (mig 161) — powers the Maps link
  /** The place this event's location was picked from (mig 307), or null for a free-typed one. */
  placeId: string | null;
  /**
   * The CLUB's venue and facility this event is booked at (mig 319, Club Tier Stage 6a) — set only when the coach
   * picked one of the club's venues; the event's own location / locationAddress / fieldNumber stay its copy.
   * Never set together with placeId. The clash check compares only these.
   */
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /**
   * The part of that facility (Club schedules Stage 2, mig 541): 0 = the whole field. Only the club's schedule writes a
   * part (a practice takes its slot's); the coach's own pickers offer whole fields. With `fieldSections` it reads as
   * words at read time (`fieldPartName` in lib/field-parts.ts) — never stored as text.
   */
  sectionMask: number;
  /** How the facility splits today (1, 2 or 4), read with the event; 1 for no club facility. */
  fieldSections: 1 | 2 | 4;
  // Game-day detail (mig 160), all optional / UI-shaped free text:
  arrivalTime: string | null;   // "be there by" clock time, HH:mm (same day as startsAt)
  fieldNumber: string | null;   // diamond/field label within the location, e.g. "Diamond 2"
  uniform: string | null;       // game-day uniform/jersey note (games only, UI-gated)
  resources: RepEventResource[]; // per-event labelled links (mig 162), app-validated/capped
  /**
   * The structured practice plan for THIS practice (mig 213), or null when none is written.
   *
   * ⚠ OCCURRENCE-SCOPED (D7): a plan belongs to ONE practice and is never written by the
   * recurrence series update. A "this & future"/"all" edit must never reach it — one careless
   * series write would wipe a season of per-practice thinking.
   */
  practicePlan: PracticePlan | null;
  /**
   * "How it went" — one free-text note a coach writes AFTER a practice, at home (D17, mig 221).
   * Null means nothing was written, which the UI states honestly rather than rendering blank.
   *
   * ⚠ **ABOUT THE PRACTICE, NEVER ABOUT A CHILD** (D17's hard guardrail). *"Tees were too crowded,
   * run four next time"* is the whole value. There is deliberately no per-player equivalent and
   * none may be added — per-child commentary would drift into behavioural profiling on minors.
   *
   * ⚠ **This does NOT reopen D4.** Nothing at the field records anything, and there are still no
   * per-block "ran it" ticks: an unhurried note written at home is a different act from an
   * abandoned tick-box mid-drill. A recap existing therefore does NOT license any other surface to
   * claim the plan happened — coverage still says "planned" (§4).
   *
   * ⚠ Coach-facing only. Families never see it.
   */
  practiceRecap: string | null;
  opponent: string | null;
  homeAway: 'home' | 'away' | 'neutral' | null;
  /**
   * "This is a scrimmage" (mig 306) — a Game that stays on the schedule and in attendance like any
   * game but is LEFT OUT of the season record and the Scouting book's numbers, and whose lineup
   * opens on Development. Only meaningful on `league_game` (a tournament game is scored by its
   * organizer and never carries it — owner ruling D3, 2026-09-20); false on every other kind.
   * Editable at any time, before or after a result; the effect is immediate.
   */
  isScrimmage: boolean;
  // Team-relative scoring (mig 158): your team's score vs the opponent's, NOT literal
  // home/away. `result` derives from these; `homeAway` is independent context for splits.
  teamScore: number | null;
  opponentScore: number | null;
  result: 'win' | 'loss' | 'tie' | null;
  parentEventId: string | null;
  isRecurring: boolean;
  recurrenceRule: Record<string, unknown> | null;
  recurrenceParentId: string | null;
  status: 'scheduled' | 'cancelled';
  /**
   * Batch 4 (mig 207): the tournament-side `games.id` this event MIRRORS, or null for an ordinary
   * coach-created event. Non-null means the ORGANIZER owns its facts — time, opponent, home/away,
   * venue, score, result and whether it happened at all are kept in step by
   * `lib/rep-tournament-game-mirror.ts` and are refused by the events PATCH/DELETE. The coach still
   * owns arrival time, uniform, field, notes, links, tags, attendance and the lineup.
   */
  sourceTournamentGameId: string | null;
  /**
   * Club Tier Stage 11a (mig 326): the club schedule's slot this practice is the club's booking of, or null/absent for a
   * coach's own event. Non-null means the CLUB owns its time, place, name and status — written at Finalize and changed
   * at Send the changes (`lib/club-schedule-send.ts`), refused by the events PATCH/DELETE (`isClubSlotEvent`). The coach
   * keeps arrival, notes, uniform, links, tags, attendance, the lineup and the plan, and can hand it back.
   */
  clubScheduleSlotId?: string | null;
  /**
   * When the practice plan was last SENT to the staff (mig 303, "Send to staff"), or null — the
   * last send only, with who sent it, which audience and how many, and whether the coach's own
   * email went with the bell and push. A last-send stamp, overwritten by the next send.
   */
  practicePlanSent: PracticePlanSentStamp | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * The audiences a coach can send a practice plan to — see `lib/practice-plan-send.ts`. Three
 * GROUPS, and 'chosen' (mig 305): the people the coach ticked by name — one assistant to read
 * it over before the group gets it.
 */
export type PracticePlanSendAudience = 'named' | 'coaches' | 'staff' | 'chosen';

export interface PracticePlanSentStamp {
  at: string;
  by: string | null;
  audience: PracticePlanSendAudience | null;
  count: number | null;
  email: boolean;
  /** Who it reached — user ids (mig 305); `[]` on a stamp written before the column existed. */
  to: string[];
}

/**
 * Opponent Scouting book (mig 225) — one row per (team, normalized opponent name).
 * An overlay: NO FK from events; identity resolved at read via normalizeOpponentName()
 * + aliases (lib/coach-opponents.ts). Rows are minted lazily on first write.
 */
export interface RepTeamOpponent {
  id: string;
  teamId: string;
  orgId: string;
  displayName: string;
  normalizedName: string;
  /** "The book line" — coach-distilled read (≤500, `notes`-gated). Null renders honestly. */
  summary: string | null;
  lastNoteUpdatedAt: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Scouting book capture log — attributed, append-only in spirit (delete = head coach / author-own). */
export interface RepTeamOpponentObservation {
  id: string;
  opponentId: string;
  teamId: string;
  orgId: string;
  /** The game it was learned in; null = logged from the card ("General"). */
  eventId: string | null;
  body: string;
  /** Sport-pack-supplied vocab (scoutingTagsForSport), app-validated — no DB CHECK. */
  tag: string | null;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
}

/**
 * Game-Day Mode P2 — one line a coach captured at the bench (`rep_team_game_moments`).
 * Append-only at the app layer (no UPDATE route); DELETE removes a mistake. Feeds no
 * analytics, no coverage surface and no notification — see lib/coach-game-moments.ts.
 */
export interface RepTeamGameMoment {
  id: string;
  teamId: string;
  orgId: string;
  programYearId: string;
  /** The game it was captured at. Required — a moment without a night is not a moment. */
  eventId: string;
  /** Optional player tag; null = a moment about the night. */
  playerId: string | null;
  body: string;
  happenedAt: string;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
}

/**
 * A receipt for a COMMITTED coach money import (migration 231) — what the Money hub's
 * `Import ▾ → Recent imports` lists. Append-only: there is no update shape and no update
 * helper, because a receipt that can be edited is not a receipt.
 */
export interface RepTeamImportEvent {
  id: string;
  teamId: string;
  orgId: string;
  programYearId: string;
  /** The Import menu's own vocabulary, so the history reads back in the words it was offered in. */
  dataset: 'budget_lines' | 'payables';
  /** The sheet shape the coach chose — a month grid and a simple list build very different plans. */
  shape: 'month-grid' | 'list' | 'payables';
  /** 'paste' is the phone path the phone-header rule (2026-08-13 decision 4) relies on surviving. */
  source: 'paste' | 'file';
  sourceFilename: string | null;
  rowsCreated: number;
  rowsUpdated: number;
  rowsSkipped: number;
  rowsFailed: number;
  createdBy: string | null;
  createdByName: string | null;
  createdAt: string;
}

export interface RepTeamEventAttendance {
  id: string;
  eventId: string;
  playerId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  status: RepAttendanceStatus;
  note: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** When the current status was set, by anyone (mig 483's `set_at`, was 479's `marked_at`); null when nobody has set it. */
  setAt: string | null;
  /** Who set it: the coach's side, a family, or the system; null when nobody has. Never names the person (that read is the
   *  attendance-capability room's alone). */
  setByKind: RepAttendanceSetter | null;
}

export interface RepTeamLineup {
  id: string;
  eventId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  lineupMode: RepLineupMode;
  inningCount: number;
  notes: string | null;
  rulesOverride: LineupRulesOverride | null; // P3 per-game cap override (mig 172)
  updatedBy: string | null;
  // Coach-marked readiness (mig 304). `status` resets to 'draft' on every ordinary save made before
  // the event's start time; at or after it the save leaves readiness alone (D11d — a game-day
  // substitution is the game, not a reopened plan). Only the dedicated mark-ready write path sets
  // 'ready', and it requires no clash and at least one assignment — NOT full coverage, so a 'ready'
  // lineup may hold blank cells on purpose (D11). readyBy may go null on account deletion without
  // status changing (same convention as updatedBy); status alone is the fact.
  status: 'draft' | 'ready';
  readyAt: string | null;
  readyBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepTeamLineupEntry {
  id: string;
  lineupId: string;
  playerId: string;
  battingOrder: number | null;
  starter: boolean;
  inningPositions: Record<string, string>;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A call-up tied to ONE game (mig 309, owner ruling R3 2026-09-22).
 *
 * This is what keeps the builder clean: a call-up is offered in a game's lineup builder ONLY if one
 * of these links them to that game. However many call-ups a team has saved, a fresh game shows none
 * of them — the saved pool lives behind the "Call up a player" button and in the roster page's
 * Call-ups section, and nowhere else.
 */
export interface RepTeamCallUpAppearance {
  id: string;
  eventId: string;
  playerId: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  createdAt: string;
}

/**
 * A row in the "Call up a player" sheet: a saved call-up plus the count the sheet shows. The count
 * is not decoration — several leagues cap how many games a borrowed player may appear in, and today
 * a coach tracks that on paper or not at all.
 */
export interface RepCallUpPoolEntry {
  player: RepRosterPlayer;
  /** Games this call-up has been linked to, this season. */
  gamesCalledUp: number;
}

// A per-player slot inside a saved lineup TEMPLATE (mig 159). Keyed by player_id so the
// loader can remap to the current roster; mirrors a lineup entry minus the stored notes.
export interface RepTeamLineupTemplateEntry {
  playerId: string;
  battingOrder: number | null;
  starter: boolean;
  inningPositions: Record<string, string>;
}

// A named, reusable "base start" lineup, program-year-scoped (mig 159 / Phase 4).
export interface RepTeamLineupTemplate {
  id: string;
  orgId: string;
  teamId: string;
  programYearId: string;
  name: string;
  lineupMode: RepLineupMode;
  inningCount: number;
  entries: RepTeamLineupTemplateEntry[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Coach Tags (Coach Tags & Player Awards, Phase 1 game tags + Phase 3 expense tags).
 *
 * `focus` (Practice Plans Phase 3, mig 221) is the ONE shared vocabulary behind drills, plan
 * templates, practice plans and players' focus areas — named for what it describes (what the work
 * is about), not for any single surface that uses it. It REPLACED the free-text `category` mig 218
 * put on drills and focus areas: the case-insensitive unique index tags have carried since mig 181
 * makes the "Hitting" vs "hitting" split structurally impossible, and `merge_rep_team_tags`
 * atomically re-points history when a coach ends up with two near-duplicates.
 *
 * `staff` / `equipment` (mig 266) — real libraries behind the practice plan's two remaining
 * free-text fields. ⚠ **Different from every kind above them**: `merge_rep_team_tags` re-points
 * RELATIONAL links, but a plan's staff/equipment picks live as ids inside `PracticePlan` jsonb — no
 * FK, no cascade. Every merge or delete of a 'staff'/'equipment' tag MUST also walk and rewrite the
 * team's plans via `lib/rep-practice-plan-tag-repoint.ts`, or the id is left dangling in history.
 * (COACH_PRACTICE_PLANS_PLAN.md §10.3 chose plain names instead, specifically to avoid this; this
 * pair of kinds deliberately reopens that call — see mig 266's header.)
 */
export type RepTagKind = 'game' | 'expense' | 'focus' | 'staff' | 'equipment';

export interface RepTeamTag {
  id: string;
  orgId: string;
  // null = org-authored shared tag (visible to every team in the org); a UUID = a team's own
  // private tag. Widened to nullable in migration 184 for the org shared library (Phase 3).
  teamId: string | null;
  kind: RepTagKind;
  name: string;
  /**
   * How many of the TEAM's records wear this tag — present on library GET responses only (One
   * Tag Idiom P0, 2026-09-01), team-scoped even for an org-shared tag. The manager reads it; the
   * picker deliberately does not (owner ruling: counts belong to the manager, the picker stays
   * clean).
   */
  count?: number;
  /**
   * 'staff' kind, team tags only (mig 303): the portal user this word IS. A label, never a grant —
   * linking gives the person nothing; it decides "that's you" on the field, the "You're on …" line
   * on the plan, and who "Named in this plan" reaches. One person per tag per team.
   */
  userId?: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// Player Awards (Coach Tags & Player Awards, Phase 2). No merge tool (unlike tags) — a coach
// picks from a short curated library rather than free-typing per game, so rename + retire is
// sufficient. Retiring flips isActive; every past award keeps resolving the type's current
// name/emoji at render time, same as a rename does.
export interface RepTeamAwardType {
  id: string;
  orgId: string;
  // null = org-authored shared award type (visible to every team); a UUID = a team's own.
  // Widened to nullable in migration 184 for the org shared library (Phase 3).
  teamId: string | null;
  name: string;
  emoji: string | null;
  sortOrder: number;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// event_id and tournamentLabel are mutually optional — a row can carry neither, meaning a
// general/season recognition not tied to any single occasion.
export interface RepPlayerAward {
  id: string;
  orgId: string;
  teamId: string;
  playerId: string;
  awardTypeId: string;
  eventId: string | null;
  tournamentLabel: string | null;
  awardedAt: string;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  // Denormalized for list/report reads (joined at query time, not persisted columns).
  awardType?: RepTeamAwardType;
  playerName?: string;
  /** What the award was FOR — "vs Oakville A's", "Practice", "Team pizza night", a typed label, or
   *  "General" (`awardOccasionLabel` in lib/rep-award-occasion.ts; any event can carry an award). */
  occasionLabel?: string;
  /** The linked event's type (`rep_team_events.event_type`), or null for an award tied to no event. */
  eventType?: string | null;
}

// Player Development (roadmap Phase 3, slice 3A — migration 189)

/** A metric is a measured TEST (a number with a unit) or an observed SKILL (descriptors, no unit). */
export type MeasurableKind = 'test' | 'skill';
/** What a better result looks like. `record` = record only — no direction is claimed. */
export type MeasurableAim = 'lower' | 'higher' | 'range' | 'record';
/** Which attempt a session's rows and charts lead with. `in_range` is a range test's only extra. */
export type MeasurableHeadline = 'best' | 'average' | 'last' | 'in_range';

/**
 * A metric DEFINITION (`rep_team_measurable_types`, migs 189 + 293). Was a name and a unit; the
 * development lifecycle (Phase 1, 2026-09-12) made it the whole contract of plan §7 — kind, aim,
 * range, method, attempts per session, headline, descriptors — so a result can be read honestly.
 * ⚠ A legacy row reads kind `test`, aim `record`, one attempt, headline `last`, method null:
 * "record only · method not recorded". No meaning was backfilled as fact.
 */
export interface RepTeamMeasurableType {
  id: string;
  orgId: string;
  teamId: string;
  name: string;
  kind: MeasurableKind;
  // Free-text unit ("seconds", "mph") — snapshotted onto each entry at log time, and FIXED once a
  // result exists (the route refuses a change; a new unit is a new test). NULL on a skill
  // (`isMeasuredTest` narrows).
  unit: string | null;
  aim: MeasurableAim;
  /** The band, in the unit, when `aim === 'range'`; null otherwise. */
  rangeFrom: number | null;
  rangeTo: number | null;
  /** How the test is run, in the coach's words. null = not recorded (legacy). */
  method: string | null;
  /**
   * 1–5 — NO LONGER THE DEFINITION'S FACT (re-evaluation stage 2, C1, 2026-09-15): the count is
   * planned on the SESSION, per test (`RepTeamEvaluationSession.scopeAttempts`). The sheet stops
   * writing this (a new test writes 1); it is read only as the seed for a session's pre-fill when
   * no session has run the test since the count moved. Do not build on it.
   */
  attemptsPerSession: number;
  headline: MeasurableHeadline;
  /** A skill's coach-written descriptors, in the coach's order. Empty on a test. */
  descriptors: string[];
  /** The position codes this metric is for (mig 622); empty = everyone. The rule: `lib/test-audience.ts`. */
  forPositions: string[];
  sortOrder: number;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A saved practice shape (Practice Plans Phase 3, migration 221). Rules live in
 * `lib/rep-plan-templates.ts`.
 *
 * ⚠ **A TEMPLATE IS SCAFFOLDING, NOT AN IDENTITY** — and that is the seam a later session will be
 * tempted to "fix". Loading a template gives a FULLY EDITABLE plan (D14 copy-on-load): of course a
 * coach adapts a practice, and adapting it is the point. A loaded DRILL, one level down inside that
 * same plan, stays READ-ONLY, because a drill's name is a claim about what was run. **Both rules
 * are correct and they sit one screen apart. Do not unify them.**
 *
 * ⚠ **`planCount` counts PLANS STARTED, never practices run.** Nothing records what actually
 * happened (D4), so "used 8×" would be a claim the data cannot support. On screen: "Started 8
 * plans" / "Not started a plan yet".
 *
 * ⚠ **Scoped to the TEAM, not the program year** — deliberately NOT the `rep_team_lineup_templates`
 * shape (mig 159). A team is permanent and only its program year turns over, so templates cross a
 * season rollover with nothing to import; year-keying them would strand a coach's library every
 * autumn.
 */
export interface RepTeamPlanTemplate {
  id: string;
  orgId: string;
  /** NOT nullable: club-wide templates were never asked for and are not built. See mig 221. */
  teamId: string;
  name: string;
  /** Several, from the same 'focus' vocabulary as drills, plans and focus areas. */
  tags: RepTeamTag[];
  /**
   * The plan SHAPE — same structure as `rep_team_events.practice_plan`. Copied on load.
   *
   * ⚠ It carries NO PEOPLE: `planToTemplateShape` strips players, staff, rotation groups and
   * "just for tonight" notes on every write. The same D20 divide a drill draws, one level up —
   * the template supplies the shape and the teaching, the practice supplies the people and the
   * moment, which is what lets one template work in April with twelve and July with nine.
   */
  plan: PracticePlan;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A template plus its honest usage figures. */
export interface RepTeamPlanTemplateWithUsage extends RepTeamPlanTemplate {
  /** ⚠ Plans STARTED from this template — never practices run. See the note above. */
  planCount: number;
  /** ISO date of the most recent plan started from it, or null. ⚠ "last planned", never "last run". */
  lastPlannedAt: string | null;
  // ⚠ The block count and total minutes are deliberately NOT fields here. They are derived from
  // `plan` at render time by `templateShapeLabel`, which every surface shares — sending them as
  // numbers alongside the plan they come from would be the second source of truth this row's
  // original note already warned against.
}

/**
 * A CIRCUIT — a saved block WITH STATIONS, the third size of reusable thing (practices
 * re-evaluation stage 4, owner ruling L9, 2026-09-16; mig 302). A drill is one station's worth
 * and an identity; a template is a whole practice and scaffolding; a circuit sits between them
 * and follows the TEMPLATE's rule one level down: placed on a practice it is copied, fully
 * editable, and carries `circuitId` + `circuitName` as provenance. Rules live in
 * `lib/rep-circuits.ts`.
 *
 * ⚠ It carries NO PEOPLE: `blockToCircuitShape` strips staff, players, groups, "just for tonight"
 * notes and any hand-arranged grid on every write and every read. The drill-backed stations
 * INSIDE it keep their `drillId` (the template's own rule — stripping them would silently break
 * every drill's count).
 */
export interface RepTeamCircuit {
  id: string;
  orgId: string;
  /** NOT nullable: club-wide circuits were never asked for and are not built. See mig 302. */
  teamId: string;
  name: string;
  /** Several, from the same 'focus' vocabulary as drills, templates, plans and focus areas. */
  tags: RepTeamTag[];
  /** ONE block's shape — the same structure as an entry of `PracticePlan.blocks`. Copied on placement. */
  block: PracticePlanBlock;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A circuit plus its honest usage figures. */
export interface RepTeamCircuitWithUsage extends RepTeamCircuit {
  /** ⚠ Plans this circuit was PLACED on — never practices run ("Started N plans"). */
  planCount: number;
  /** ISO date of the most recent plan it was placed on, or null. ⚠ "last planned", never "last run". */
  lastPlannedAt: string | null;
}

/**
 * A reusable drill (Practice Plans Phase 2, migration 218) — the SHAPE of one activity and its
 * TEACHING, and nothing else. Rules live in `lib/rep-drills.ts`.
 *
 * ⚠ **A drill carries NO PEOPLE** (D20) — no coaches, no players, no groups. That is what keeps
 * one drill working in April with twelve and July with nine.
 *
 * ⚠ **A drill is ONE activity — one station's worth.** Picking a second drill into the same block
 * is what produces two stations, and therefore a rotation. There is no nested station list.
 */
export interface RepTeamDrill {
  id: string;
  orgId: string;
  /**
   * NULL = an ORG-AUTHORED shared drill, offered to every team in the club and writable only by an
   * org owner/admin (owner ruling 2026-08-01; the mig-184 shape adopted up front).
   */
  teamId: string | null;
  name: string;
  /**
   * Tags from the shared 'focus' vocabulary (Phase 3, mig 221) — SEVERAL per drill, replacing the
   * single free-text `category` Phase 2 shipped.
   *
   * ⚠ NEVER a fixed or seeded list — every tag is coach-typed, because a supplied
   * "Hitting / Fielding / Pitching" set is one sport talking to a platform serving many. What tags
   * add over free text is that duplicate spellings are now IMPOSSIBLE rather than discouraged, and
   * that two near-duplicates can be merged with their history intact.
   */
  tags: RepTeamTag[];
  /** ONE number. Ranges were removed at owner QA (§10.5) and must not return via the library. */
  usualMinutes: number | null;
  /** "What you're doing". */
  description: string | null;
  /** "What you're watching for". */
  goal: string | null;
  coachingPoints: string[];
  setup: string | null;
  /**
   * Legacy free-text kit labels — kept for drills saved before the real 'equipment' library
   * reached drills (mig 272). A drill carries EITHER this OR `equipmentTagIds` as its live kit;
   * on-screen the picker resolves these by NAME (best-effort, no auto-minting) and the next save
   * writes `equipmentTagIds` only. Never partially rewritten.
   */
  equipment: string[];
  /** Real 'equipment' tag ids (mig 272) — the current picker's storage. See `equipment` above. */
  equipmentTagIds: string[];
  /** Retire, never delete — every plan the drill already sits in keeps working untouched. */
  isActive: boolean;
  sortOrder: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A drill plus how many plans it appears in. Assembled by the API, never stored. */
export interface RepTeamDrillWithUsage extends RepTeamDrill {
  /**
   * How many stations across this team's practice PLANS were picked from this drill.
   *
   * ⚠ A fact about the DRILL, never about a child — the one count this feature is allowed to show
   * (§4). Zero renders as "Not in a plan yet" rather than a 0, so an unused drill does not read as
   * a failing score.
   *
   * ⚠ **It counts PLANS, not practices, and every surface must say so.** Nothing in this product
   * records what was actually run (D4), so "used 8×" would be a claim the data cannot support —
   * a coach may well have planned this drill and skipped it in the rain. The name is `planCount`
   * for the same reason the copy says "In 8 plans": the honest word, in the type as well as on the
   * screen.
   */
  planCount: number;
  /**
   * ISO date of the newest of those plans' practices, or null (columns follow-up, owner ruling
   * T2, 2026-09-17 — the Drills tab's "Last planned" column). ⚠ "Last planned", never "last used":
   * the same honesty as the count, and a drill in next Tuesday's plan shows next Tuesday.
   */
  lastPlannedAt: string | null;
}

export interface RepPlayerMeasurable {
  id: string;
  orgId: string;
  teamId: string;
  playerId: string;
  measurableTypeId: string;
  value: number;
  // Unit snapshot (see RepTeamMeasurableType.unit) — render THIS, never re-join to the type.
  unit: string;
  recordedOn: string;
  note: string | null;
  // Evaluation-session back-reference (mig 190) — null = logged as a single from the
  // player profile. Both doors write the same rows.
  sessionId: string | null;
  /**
   * Which attempt within its session, 1–5 (mig 295; owner ruling 2026-09-11: every attempt is
   * recorded). Every row written before 2026-09-13 is attempt 1 — the truth, one reading was taken.
   * A single reading (no session) is always 1. ⚠ ROWS ARE NEVER PEOPLE: derive every "how many
   * players" per `playerId`; best / average / spread come from `lib/measurable-series.ts`.
   */
  attemptNo: number;
  /**
   * The correction record (plan §9, mig 295): the ORIGINAL value when this reading was edited after
   * saving (set once — a second edit keeps the first original), and who / when LAST corrected it.
   * All null = never corrected. One active reading; its history on the row.
   */
  correctedFrom: number | null;
  correctedAt: string | null;
  correctedBy: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// The Evaluation Session artifact (Player Development 3B, mig 190) — a grouping of
// measurable readings collected in one sitting; stats are derived at read time.
export interface RepTeamEvaluationSession {
  id: string;
  orgId: string;
  teamId: string;
  programYearId: string;
  sessionDate: string;
  /**
   * D10 (mig 213) — the practice (any scheduled event) this session was taken at, or null.
   *
   * ⚠ A LINKED SESSION'S DATE IS THE PRACTICE'S DATE (re-evaluation stage 2, C10, 2026-09-15 —
   * reversing Practice Plans §10.2 ruling 1 on its reason). "When?" is one question: at a practice
   * (the date is derived from the event on every write) or on a date (no event; typed). A session
   * is created AT the practice, so a practice whose day changes after results were taken is a date
   * correction and the results follow — with one confirm on the practice side, and the re-stamp.
   * A deleted practice leaves the session on the date it had (SET NULL): "on a date".
   */
  eventId: string | null;
  /** Derived by the sessions reader (never stored): the linked event's name, for "at Team practice 5 ›". */
  eventName?: string | null;
  note: string | null;
  /**
   * The session's SCOPE (mig 295, mockup screen 3): the metric definitions (tests AND observed
   * skills) and the roster rows the coach chose at "Start session" — both or neither. Null on
   * every session created before 2026-09-13: no scope was stated, and the screen counts "N of M
   * entered" against the active roster and the recorded rows only. A scoped session counts against
   * its scope. No review state is stored — "Review session" is a read-back, never a completion mark.
   */
  scopeMetricIds: string[] | null;
  scopePlayerIds: string[] | null;
  /**
   * The attempts PLANNED per test in this session — metric id → 1..5 (mig 298, re-evaluation stage 2,
   * C1). Null on every session from before the count existed: it claims only what was recorded (as
   * many boxes as a row holds, no "of N run", no "fewer than planned"). A skill has no count. ⚠ A
   * FLOOR, never a ceiling (C2): a row may hold more attempts than planned, up to five, and a
   * lowered count never hides a saved attempt. Keys ⊆ `scopeMetricIds` — the route proves it.
   */
  scopeAttempts: Record<string, number> | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  // Derived (never stored): how many players/tests/readings the session touched.
  playerCount?: number;
  typeCount?: number;
  entryCount?: number;
  /**
   * Derived (never stored) — the in-scope (player, metric) cells that hold NOTHING: no reading, no
   * "not assessed" mark, no observation — over `scopeCellCount`, the cells that COUNT. Both null when
   * the session stated no scope (nothing to count against). The Overview's "left unfinished" line
   * reads them (re-evaluation stage 0, 2026-09-14) — the DERIVED completeness the walk's station 4
   * asked for instead of a stored "reviewed" mark.
   * ⚠ The denominator is `sessionScopeCounts`' (lib/development-session-view.ts): a scoped player
   * who has since left the active roster is listed on the session but never counted, so the
   * Overview and the session page agree on "N of M" (/simplify, 2026-09-14).
   */
  unrecordedCount?: number | null;
  scopeCellCount?: number | null;
}

/**
 * A per-(session, player, metric) STATE (`rep_evaluation_not_assessed`, mig 295): the coach chose
 * not to assess this player on this metric in this session, with a neutral optional reason. Never a
 * value, never a zero; "not observed" for a skill is the same row.
 */
export interface RepEvaluationNotAssessed {
  id: string;
  sessionId: string;
  playerId: string;
  measurableTypeId: string;
  reason: string | null;
  createdBy: string | null;
  createdAt: string;
}

/**
 * An OBSERVATION (`rep_player_observations`, mig 295) — the second kind of development record: a
 * dated note of what the coach SAW against an observed SKILL, the note and/or one of the skill's
 * descriptors (snapshotted text), optionally as evidence for a goal, optionally in a session.
 * Read on Internal notes; written on the Development grant AND notes. Never averaged, never scored.
 */
export interface RepPlayerObservation {
  id: string;
  orgId: string;
  teamId: string;
  playerId: string;
  measurableTypeId: string;
  observedOn: string;
  note: string | null;
  descriptor: string | null;
  goalId: string | null;
  sessionId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Where a goal came from (mig 295). Null on goals written before 2026-09-13 — not recorded, not claimed. */
export type RepDevelopmentGoalOrigin = 'coach' | 'carried' | 'tryout';

/**
 * An APPEND-ONLY review event on a goal (`rep_development_goal_reviews`, mig 295; F08): the status
 * chosen (required — F19), an optional note, the next review date and evidence references. Never
 * overwrites the previous one; the goal's `status` is the latest review's.
 */
export interface RepDevelopmentGoalReview {
  id: string;
  goalId: string;
  playerId: string;
  reviewedOn: string;
  status: RepDevelopmentGoalStatus;
  note: string | null;
  nextReviewOn: string | null;
  /** Ids, deliberately not resolved here — a deleted record reads as "no longer on record". */
  evidenceMeasurableIds: string[];
  evidenceObservationIds: string[];
  /**
   * The result the review sheet showed, kept as a COPY (Coach Awards and Goals Stage 1, mig 610):
   * the test's or skill's name, the result in its own words ("79 km/h", "2 of 3 in range", a
   * rating word) and the result's date. Null when the goal named nothing or nothing was recorded.
   * Worked out by the server at save; an edit never changes it; a later correction never reaches it.
   */
  shown: RepDevelopmentGoalReviewShown | null;
  createdBy: string | null;
  createdAt: string;
}

export interface RepDevelopmentGoalReviewShown {
  typeId: string;
  typeName: string;
  result: string;
  /** YYYY-MM-DD — the result's date, not the review's. */
  on: string;
}

export type RepDevelopmentGoalStatus = 'working' | 'achieved' | 'parked';

/**
 * A dated GENERAL note a coach wrote about a player (`rep_player_notes`, mig 296) — the one kind of
 * entry on the player's Notes tab that has no other source. Moments, observations and goal reviews
 * are written where they belong and only READ on that tab; this is the note that fits none of
 * them. Same sensitivity class as a goal (read on notes, written on the Development grant + notes;
 * never a family surface). Season-scoped through the roster row.
 */
export interface RepPlayerNote {
  id: string;
  orgId: string;
  teamId: string;
  playerId: string;
  /** When the coach noticed it — a date, coach-chosen, defaults to today. */
  notedOn: string;
  body: string;
  /** The goal it is about, when it is about one. */
  goalId: string | null;
  /** The game or practice it was noticed at, when it was. */
  eventId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepPlayerDevelopmentGoal {
  id: string;
  orgId: string;
  teamId: string;
  playerId: string;
  focusArea: string;
  note: string | null;
  status: RepDevelopmentGoalStatus;
  /**
   * ONE optional grouping tag from the shared 'focus' vocabulary (Phase 3, mig 221 — replaces the
   * free-text `category` of mig 218).
   *
   * ⚠ **A FOCUS AREA IS FREE TEXT FIRST, TAGGED SECOND** (owner ruling 2026-08-01). `focusArea`
   * above stays the coach's own specific words — *"loading their back hip"*, *"changeup accuracy"* —
   * because that is what a coach actually coaches from. **The tag never replaces it.** It exists
   * only so the focus rail can tell this area belongs to tonight's practice.
   *
   * ⚠ Hence the deliberate asymmetry with drills and templates, which carry SEVERAL tags: a focus
   * area is MORE SPECIFIC than a plan tag by design, so one grouping handle is the whole need.
   * Do not "make them consistent".
   *
   * ⚠ NULL means "the coach hasn't said" and renders at FULL strength in the focus rail — never
   * dimmed, never hidden. Nothing is back-filled and nothing is inferred from keywords: free text
   * does not cluster, and guessing would be a confident lie (§4).
   */
  tagId: string | null;
  /** Denormalised for render — the tag's name, or null when `tagId` is null. */
  tagName: string | null;
  /** "What success looks like", in the coach's words — optional (mig 295). */
  success: string | null;
  /** The next review date the coach chose (mig 295). Moves only when one is entered: on the goal, or in a review. */
  reviewOn: string | null;
  /** Set with the player · carried from a prior season · seeded from the tryout. Null = not recorded. */
  origin: RepDevelopmentGoalOrigin | null;
  /**
   * The team's own test or skill this goal is shown by (Coach Awards and Goals Stage 1, mig 610),
   * or null. A link shows and never grades: a result never changes `status`. A retired definition
   * stays named; a definition deleted while nothing was recorded against it leaves this null.
   */
  shownByTypeId: string | null;
  createdBy: string | null;
  createdAt: string;
  /** ⚠ Never read as "last reviewed" (F08) — the latest review's `reviewedOn` is. */
  updatedAt: string;
}

// ── Tryout development baseline (Tryout Insights Phase 2, mig 223) ───────────────────────────
// "Where this player's season started": ONE frozen copy of their tryout evaluation, written once
// by an explicit coach act. Shape only lives here (this file is a pure leaf); every rule — how a
// snapshot is assembled, and which categories become suggestions — lives in lib/tryout-baseline.ts,
// the same split RepEventResource/lib/rep-event-resources uses.

export interface RepTryoutBaselineCategory {
  key: string;
  label: string;
  /** Cross-evaluator average on the scorecard's scale; null when nobody scored this category. */
  avg: number | null;
}

/**
 * ⚠ A COPY, NOT A JOIN. Every label and number is snapshotted at seed time so a later rubric edit
 * or corrected score can never rewrite a baseline the coach already chose focus areas from (R4).
 * Bump `version` if the shape changes — stored rows are historic records and are never migrated
 * in place.
 */
export interface RepTryoutBaselineSnapshot {
  version: 1;
  /** Provenance; null on a snapshot assembled without a tryout workspace row. */
  tryoutId: string | null;
  seasonLabel: string;
  /** Human date span of the tryout ("Aug 12–13"), or null when no session dates existed. */
  dateLabel: string | null;
  scaleMax: number;
  /** Weighted composite on the scorecard scale; null when this player was never scored. */
  composite: number | null;
  evaluatorCount: number;
  /** Whether the evaluation was still blind when the snapshot was taken — a fairness fact. */
  blindUsed: boolean;
  categories: RepTryoutBaselineCategory[];
}

export interface RepPlayerTryoutBaseline {
  id: string;
  orgId: string;
  teamId: string;
  programYearId: string;
  rosterPlayerId: string;
  /** Provenance only — nullable, and null after a registration is purged. */
  tryoutRegistrationId: string | null;
  snapshot: RepTryoutBaselineSnapshot;
  seededBy: string | null;
  seededAt: string;
}

// Returning-player continuity (Player Development 3C, mig 191 — DBA Finding #31).
// One row per (current, prior) pair for its whole lifecycle; a rejected row is the
// never-re-suggest tombstone. Exactly one FK per side; sides are immutable.
export type RepContinuityStatus = 'suggested' | 'confirmed' | 'rejected';

export interface RepPlayerContinuityLink {
  id: string;
  orgId: string;
  teamId: string;
  currentRosterId: string | null;
  currentRegistrationId: string | null;
  priorRosterId: string | null;
  priorRegistrationId: string | null;
  status: RepContinuityStatus;
  confidence: 'high' | 'possible';
  decidedBy: string | null;
  decidedAt: string | null;
  // One-time rollover carry-forward answer (3D, mig 192). ⚠ DORMANT since 2026-09-16: the product
  // neither reads nor writes these — the per-player offer left the player's page (owner ruling
  // E9, plan §20.1; dictionary gotcha 9). Rows stamped before then are history; the UAT seed
  // still writes 'fresh'.
  carryStatus: 'carried' | 'fresh' | null;
  carryDecidedBy: string | null;
  carryDecidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepDocumentTemplate {
  id: string;
  orgId: string;
  teamId: string | null;
  name: string;
  documentType: RepDocumentType;
  storagePath: string;
  fileName: string;
  fileSize: number;
  isActive: boolean;
  /** Mig 441 (Stage 14 S4, Ask 10 A): whether a signed copy answers one season or stays on file until replaced. */
  validity: 'signed_each_season' | 'good_until_replaced';
  publishedBy: string | null;
  createdAt: string;
}

export interface RepPlayerDocument {
  id: string;
  playerId: string;
  teamId: string;
  orgId: string;
  documentType: RepDocumentType;
  storagePath: string;
  fileName: string;
  fileSize: number;
  templateId: string | null;
  uploadedBy: string | null;
  createdAt: string;
}

export interface RepCostAllocation {
  id: string;
  orgId: string;
  sourceEntryId: string | null;
  description: string;
  totalAmount: number;
  createdBy: string | null;
  createdAt: string;
}

export interface RepAllocationSplit {
  id: string;
  allocationId: string;
  teamId: string;
  programYearId: string;
  orgId: string;
  amount: number;
  splitMethod: 'percentage' | 'sessions' | 'fixed';
  splitValue: number;
  paymentSchedule: 'standard' | 'custom';
  notes: string | null;
  createdAt: string;
}

export interface RepAllocationInstallment {
  id: string;
  splitId: string;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  /** RECEIVED BY THE CLUB — the moment it was recorded (mig 275's stamp). The day it came is `paidOn`. */
  paidAt: string | null;
  paidBy: string | null;
  accountingEntryId: string | null;
  reminderSentAt: string | null;
  createdAt: string;
  /** The coach says the team SENT it (mig 315, Ask 1): writes nothing to any ledger until the club confirms. */
  sentOn: string | null;
  sentMethod: DuesPaymentMethod | null;
  sentReference: string | null;
  sentBy: string | null;
  sentAt: string | null;
  /** How the money reached the club, as the club recorded it (mig 315). NULL before 3a. */
  paidOn: string | null;
  paidMethod: DuesPaymentMethod | null;
  paidReference: string | null;
  /** The club's LAST undo of a recorded payment, with its reason (mig 315, Ask 3). */
  undoneAt: string | null;
  undoneBy: string | null;
  undoneReason: string | null;
  /** What credits took off this payment (Club Tier Stage 11d, mig 328 — `credited_amount`): the sum of its
   *  `rep_allocation_credit_parts`, written in the same step. Its DUE is `amount − credited` (`clubInstallmentDue`). */
  credited: number;
}

export interface RepPlayerDuesSchedule {
  id: string;
  programYearId: string;
  playerId: string;
  teamId: string;
  orgId: string;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RepPlayerDuesInstallment {
  id: string;
  scheduleId: string;
  playerId: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  paidAt: string | null;
  reminderSentAt: string | null;
  reminder30SentAt: string | null;
  reminder7SentAt: string | null;
  accountingEntryId: string | null;
  createdAt: string;
}

export type DuesPaymentMethod = 'etransfer' | 'cash' | 'cheque' | 'card' | 'other';
/**
 * The accepted methods, as a value — so the record door and the correct-a-receipt door validate
 * against ONE list. They each carried their own copy, with a comment on the second promising it
 * mirrored the first and nothing enforcing it; a fifth method added to one and not the other
 * would have been accepted by one door and refused by the other, silently.
 *
 * ⚠ 'card' joined 2026-08-22 (mig 260, one-method-list ruling): the product's one shared method
 * list is E-transfer · Cash · Cheque · Card · Other, and dues was the surface that couldn't say
 * Card. The DB CHECKs on payments AND payouts widened with it — they share this type.
 */
export const DUES_PAYMENT_METHODS: readonly DuesPaymentMethod[] = ['etransfer', 'cash', 'cheque', 'card', 'other'];
/**
 * What each stored token is CALLED on screen — one map, every reader (2026-08-22). The payout
 * sheet and the dues panel each carried their own copy; the recording conversation would have
 * been the third. Casing follows the product's established method vocabulary
 * (`lib/payment-methods.ts`). 'E-transfer' starts a label; inside a sentence use `paymentMethodInSentence`
 * (owner 2026-11-22, sponsorships round 2 ask 6).
 */
export const DUES_PAYMENT_METHOD_LABEL: Record<DuesPaymentMethod, string> = {
  etransfer: 'E-transfer',
  cash:      'Cash',
  cheque:    'Cheque',
  card:      'Card',
  other:     'Other',
};

/**
 * A method word inside a sentence: "by e-transfer", "by cheque 2210", "(online, card)". Only the leading method word is
 * lowercased (an old stored "E-Transfer" included). ⚠ Pass it words that START with a method the product named, never a
 * bare typed reference ("Cash App @jlee" is a person's own text): a caller whose record may have no method checks first.
 */
export function paymentMethodInSentence(how: string): string {
  return how.replace(/^(e-transfer|cheque|cash|card|other|online)\b/i, w => w.toLowerCase());
}

/** A dues payment FACT (mig 232): what arrived, when, how much. Installments are the plan;
 *  coverage is derived (lib/dues-payments.ts) and projected onto installment paidAt. */
export interface RepDuesPayment {
  id: string;
  programYearId: string;
  playerId: string;
  amount: number;
  /** The day the money arrived (org-timezone date) — also the ledger entry's date. */
  receivedDate: string;
  method: DuesPaymentMethod;
  note: string | null;
  accountingEntryId: string | null;
  source: 'recorded' | 'migrated_mark_paid';
  createdAt: string;
}

/**
 * The OUTBOX (mig 234) — cash handed back to a family against their credits. Deliberately the
 * mirror of RepDuesPayment: a credit is money the team owes a family, and this is one of the
 * three ways it settles. WHICH credits a payout settles is derived at read time, never stored.
 */
export interface RepDuesPayout {
  id: string;
  programYearId: string;
  playerId: string;
  amount: number;
  /** The day the money LEFT (org-timezone date) — also the ledger entry's date. */
  paidDate: string;
  method: DuesPaymentMethod;
  note: string | null;
  accountingEntryId: string | null;
  /** 'recorded' = the Pay out sheet; 'season_settlement' = the season's bulk settlement. */
  source: 'recorded' | 'season_settlement';
  createdAt: string;
}

export interface RepDueReminderCandidate {
  installmentId: string;
  scheduleId: string;
  playerId: string;
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string | null;
  guardianLastName: string | null;
  guardianEmail: string | null;
  teamId: string;
  teamName: string;
  installmentNumber: number;
  totalInstallments: number;
  /** The installment's face value. */
  amount: number;
  /** What the family is asked to SEND — cash remainder minus credits applied to this
   *  installment (owner model 2026-08-14; before credits landed on bills this was the cash
   *  remainder alone). The reminder email quotes exactly this figure. */
  remainingAmount: number;
  /** Credit dollars applied to this installment — the email names the earning (owner Call 4). */
  creditApplied: number;
  /** Where the credit came from ("Bottle Drive"), when one source can be named. */
  creditNote: string | null;
  dueDate: string;
  /** Already past its due date (org-timezone calendar). Only the coach's ad-hoc send produces
   *  these — the automated 30/7 waves look forward by construction. */
  overdue: boolean;
  /** The 7-day courtesy would hold this installment back today. Only ever true when the query was
   *  asked to keep such rows (`includeRecentlyReminded`); the default result never contains one. */
  recentlyReminded: boolean;
}

export interface RepAllocationReminderCandidate {
  installmentId: string;
  splitId: string;
  teamId: string;
  teamName: string;
  allocationDescription: string;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
}

export interface RepPastProgramYear {
  id: string;
  teamId: string;
  teamName: string;
  teamColor: string | null;
  teamDivision: string | null;
  orgId: string;
  name: string;
  year: number;
  status: 'completed' | 'archived';
  /** The name the season was played under when it is NOT today's name (mig 630), else null. */
  playedAs: string | null;
  rosterCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RepTeamHistoryYear extends RepPastProgramYear {
  wins: number;
  losses: number;
  ties: number;
  tryoutTotal: number;
  tryoutAccepted: number;
}

export interface RepTeamExpense {
  id: string;
  programYearId: string;
  teamId: string;
  orgId: string;
  expenseType: 'expense' | 'tournament_payable';
  description: string;
  category: string | null;
  /** WHAT THIS COST IS (mig 240) — the item, in the same words the budget uses, and the key
   *  Budget vs. Actual groups on. Null for a row recorded before this shipped, an imported row, or
   *  one whose item was later deleted. ⚠ Whether it was BUDGETED is not stored anywhere: it is
   *  derived, by asking whether a budget line exists for the same category and item. */
  budgetItemId: string | null;
  /** The item's category — derived from it, and the surviving link if that item is deleted. */
  budgetCategoryId: string | null;
  amount: number;
  eventId: string | null;
  notes: string | null;
  paymentMethod: string | null;
  payeeId: string | null;
  /** The payee's name as it was TYPED when the bill was entered — stale after a rename or a merge.
   *  Print a bill's payee through `expensePayeeName`, never this field. */
  payeePayer: string | null;
  /** The payee `payeeId` points at, as it is named NOW (Ledger Parity D9b) — null when the read did
   *  not embed it, or the bill names no listed payee. */
  payeeName?: string | null;
  /** Out-of-pocket (mig 234, owner Call 5): a family covered this cost directly. Counts in the
   *  budget exactly as a team-paid expense; NO team cash left, so cash figures exclude it; and
   *  the team owes that family, carried as an ordinary `reimbursement` credit. */
  paidByPlayerId: string | null;
  /** The ledger entry a lump expense's payment created (mig 236), so a delete could void exactly
   *  it rather than matching on an editable description.
   *  ⚠ NOTHING READS THIS ANY MORE. Since the Payables Rebuild every payment carries its own
   *  `accountingEntryId`, and that is what adoption and reversal read — see
   *  `adoptLedgerLinksForExpense`. Its per-half twins (`depositEntryId`/`balanceEntryId`) went
   *  with mig 270's dead columns; this one was left in place deliberately, because it is the only
   *  link a pre-mig-236 row has and dropping it was not in that migration's scope. A null here has
   *  never meant unpaid — the commitment's payments answer that. */
  accountingEntryId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Money coming IN (mig 243) ────────────────────────────────────────────────

/**
 * What kind of arrival this is. ⚠ ONLY THE COACH CAN DECIDE — a club grant and a club
 * reimbursement arrive as the same amount, from the same club, on the same day.
 */
export type MoneyInKind = 'income' | 'money_back';

/** An optional LABEL on a refund. Never a behaviour: `family` touches no dues credit. */
export type MoneyInSource = 'club' | 'vendor' | 'sponsor' | 'family' | 'other';

/**
 * Money arriving on a rep team, in the same category+item vocabulary spending uses (mig 243).
 *
 * ⚠⚠ `money_back` IS NOT `rep_team_expenses.paidByPlayerId`. A coach describes both as "a parent
 * paid me back". Out of pocket = the team's cash never moved and it now OWES that family a credit;
 * money back = the team's cash went out and some returned, and it owes nobody. Merging them
 * credits a family twice or loses a credit entirely.
 *
 * ⚠ A refund is NOT a negative expense and NOT income. It nets into the row it repaid, so no list
 * of expenses ever shows a negative amount and no revenue total ever counts it.
 */
export interface RepTeamMoneyIn {
  id: string;
  programYearId: string;
  teamId: string | null;
  orgId: string;
  kind: MoneyInKind;
  /** Always positive on both kinds — the kind carries the sign, never the amount. */
  amount: number;
  /** `YYYY-MM-DD`, the day it ARRIVED. Format with `formatStoredDate()`. */
  receivedDate: string;
  /** What this is, in the budget's own words. Null = the "Not itemized" bucket. */
  budgetItemId: string | null;
  budgetCategoryId: string | null;
  /**
   * The names those two ids resolve to, read with the record.
   *
   * ⚠ NOT DENORMALIZED — joined on read, so renaming an item in the library renames it here too.
   * The money-OUT sibling stores a free-text `category` copy instead, for a reason that does not
   * apply here: those rows predate the taxonomy and many carry text and no id at all.
   *
   * ⚠ THEY LIVE HERE SO ONE PLACE RESOLVES THEM. Before this, the list, the export and the report
   * route each invented their own lookup, and the report's simply gave up — it passed a null item
   * name, so an arrival on an item the plan never mentions rendered as "Not itemized" while the
   * list two tabs away showed its real name. Null only when the id is null, or the row it pointed
   * at was deleted.
   */
  budgetItemName: string | null;
  budgetCategoryName: string | null;
  /** A note. ⚠ NEVER a grouping key — the item names the row. */
  description: string | null;
  notes: string | null;
  /** Offered on `money_back` only. */
  receivedFrom: MoneyInSource | null;
  /** The team-ledger income entry this posted, so a delete can void it. Cash on hand, not dues. */
  accountingEntryId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ── Budget category & item library ───────────────────────────────────────────

export type BudgetScope = 'org' | 'team' | 'both';

export interface BudgetCategory {
  id: string;
  orgId: string | null;       // null = platform default (read-only)
  /** Who owns this heading (mig 277). null with orgId null = platform; null with orgId set =
   *  CLUB-SHARED (every team plans under it, Owner/Treasurer renames it); set = that TEAM'S OWN
   *  (offered to that team only, renamed by that team, read but never edited by the club). Same
   *  three tiers as `BudgetItem.teamId` — read them through the shared predicates in
   *  `lib/coach-budget-item-tiers.ts`, never a local `!teamId`. */
  teamId?: string | null;
  /** The owning team's NAME, on club-facing reads only — the club's category panel lists teams' own
   *  headings and has to say whose they are. Absent on coach-facing reads, where it is always "ours". */
  teamName?: string | null;
  name: string;
  scope: BudgetScope;
  sortOrder: number;
  isDefault: boolean;
  /**
   * Who fills in the money-in words on this shelf (mig 285): `typed` = the coach records each
   * arrival themselves, `fundraiser` = a drive reports it, `sponsor` = a sponsor does.
   *
   * ⚠⚠ THIS IS WHAT A NEW WORD'S `BudgetItem.actualSource` IS DERIVED FROM, on the server, at
   * creation — "the category a word sits in decides who fills its number in and where it reports"
   * (owner ruling 2026-09-08). It reaches the client for two jobs and no others: the create panel's
   * footer says where a `typed` shelf's word will report, and the "Raising for" pickers on a
   * fundraiser and a sponsor filter the list to their own shelf.
   *
   * ⚠ OPTIONAL, because not every category read carries it — the club's category panel and the
   * cross-team reads have no use for it. A reader that needs it says so; a reader that omits it must
   * never fall back to a guess, since "which shelf is this?" has exactly one answer.
   */
  incomeSource?: BudgetItemActualSource;
  createdAt: string;
  items?: BudgetItem[];
}

/**
 * Which side of the books a budget word belongs to (mig 243, mandatory since mig 246).
 *
 * ⚠ DECLARED HERE RATHER THAN IN `lib/coach-budget-items.ts`, which owns the behaviour around it —
 * that module imports this one, so the type has to sit on this side of the edge or the import
 * becomes a cycle. `coach-budget-items` re-exports it, so callers can take both from the module
 * whose rules they are already using.
 */
export type BudgetItemDirection = 'in' | 'out';

export interface BudgetItem {
  id: string;
  categoryId: string;
  orgId: string | null;       // null = platform default (read-only)
  /** mig 240 — set = this TEAM's own item, visible in its picker only. Null with an orgId = the
   *  club published it to every team. See lib/coach-budget-items.ts for the one-way rule. */
  teamId: string | null;
  name: string;
  suggestedAmount: number | null;
  sortOrder: number;
  isDefault: boolean;
  /** ⚠ RETIRED AS A CHOICE 2026-08-15. The item names the budget row now, and a report row called
   *  "Misc" answers nothing — the coach picker no longer offers these, though historic lines keep
   *  pointing at them. */
  isMisc: boolean;
  /**
   * Which side of the books this word belongs to: `in` = money the team receives, `out` = money it
   * spends. Added mig 243, **made mandatory by mig 246**.
   *
   * ⚠⚠ THIS COMMENT USED TO SAY THE OPPOSITE, and it was already false when /simplify found it.
   * Mig 243 called it "a picker HINT that sorts, never a constraint", null on every club- and
   * coach-created item by design. The owner's 2026-08-16 ruling — *a coach clicking income must not
   * be offered expense items* — made it the thing the item list is FILTERED by, so mig 246
   * backfilled every untagged row and set the column NOT NULL. Not nullable any more; a reader
   * writing a `null` branch is defending against a state the database cannot produce.
   *
   * ⚠ The REPORT still never reads this. A row's direction comes from what was actually filed
   * against it, which is why moving an item to the other side re-files nothing and moves no money.
   */
  direction: BudgetItemDirection;
  /**
   * Who reports this word's actual figure (mig 280): `typed` = the coach records each arrival
   * themselves, `fundraiser` = the team's drives report it, `sponsor` = the team's sponsors do.
   *
   * ⚠⚠ THIS IS WHAT A BUDGET LINE'S KIND IS DERIVED FROM, which is why the add-a-line form asks ONE
   * question instead of two. It used to be a question the coach answered — "This line is: Expense /
   * Expected fundraising / Expected sponsorship / Expected other income" — and it could contradict
   * the item picked underneath it, silently, producing a row whose actual was sought in the wrong
   * place forever. See `budgetLineKindForItem` in lib/coach-budget-totals.ts.
   *
   * ⚠ NOT NULL, default `typed`, and NO WRITE PATH ACCEPTS IT — a word a coach or a club invents
   * has no machinery behind it, so it is born typed and stays typed. Only the platform library
   * carries the other two.
   *
   * ⚠ A money-OUT word is always `typed` (database CHECK). Every cost's actual is recorded by the
   * coach; nothing reports one.
   */
  actualSource: BudgetItemActualSource;
  createdAt: string;
}

/* ⚠ THE COMMENT ABOVE `actualSource` IS NOW HALF-RIGHT AND THE OTHER HALF IS RECORDED HERE, beside
   the type it changed: since mig 285 a money-IN word takes its source from its category's
   `incomeSource` at creation (owner ruling 2026-09-08 — a word filed on the Fundraising shelf is a
   fundraising word from birth). What survives verbatim is "NO WRITE PATH ACCEPTS IT": the value is
   still never read off a request body, on either the coach's door or the club's. Only the shelf
   decides, and only a migration moves a shelf. */

export interface BudgetCategoryWithItems extends BudgetCategory {
  items: BudgetItem[];
  /**
   * Set only on a hosted tournament's own shelf (mig 342), and only by the club's `forPlanning` read: which
   * tournament it belongs to and when it runs. It lets the club's filing picker show the event's shelf where it
   * belongs instead of every event's, everywhere (lib/club-event-shelves.ts). Absent everywhere else.
   */
  hostedEvent?: { tournamentId: string; startDate: string | null; endDate: string | null } | null;
}

/**
 * How the budget-word picker shows its shelves (BudgetItemPicker's `shelves` prop; decided by the host, e.g.
 * lib/club-event-shelves.ts). Shelf ids only — the picker learns a state, never a domain. The list handed to the
 * picker is never replaced: hiding is a state here, so the picker's own words created inline are never reset.
 */
export interface PickerShelves {
  /** This shelf first, in the lead accent; `leadNote` is the quiet word at its right. */
  lead?: string | null;
  leadNote?: string;
  /** One heading row with its word count; opens on a tap, while typing, and when the chosen word lives there. */
  folded?: ReadonlySet<string>;
  /** Absent until someone types, then an ordinary shelf. */
  searchOnly?: ReadonlySet<string>;
  /** Not offered at all (the chosen word, if it lives there, still shows). */
  hidden?: ReadonlySet<string>;
}

// ── Rep team budget planner ───────────────────────────────────────────────────

export interface RepBudgetLine {
  id: string;
  orgId: string;
  teamId: string;
  programYearId: string;
  categoryId: string | null;
  itemId: string | null;
  description: string;
  totalAmount: number;
  /** Is this money the team SPENDS or money it expects to bring IN (fundraising, sponsorship,
   *  a grant)? The amount is always positive — the kind carries the sign (migration 230). */
  lineKind: BudgetLineKind;
  /** HOW the period split was entered (mig 274) — months / quarters / dates / names. Null =
   *  written before the column (or no split): the editor falls back to `inferSplitMode`. */
  splitMode: PeriodSplitMode | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface RepBudgetPeriod {
  id: string;
  budgetLineId: string;
  periodLabel: string;
  periodDate: string | null;
  amount: number;
  sortOrder: number;
  createdAt: string;
}

export interface RepBudgetLineWithPeriods extends RepBudgetLine {
  periods: RepBudgetPeriod[];
  categoryName: string | null;
  itemName: string | null;
}

export interface RepBudgetPlan {
  lines: RepBudgetLineWithPeriods[];
  /** Σ COST lines only. Funding lines are not part of what the season costs — they are what
   *  offsets it — so a payload that lumped them together would report a smaller season. */
  totalBudget: number;
  hasInstallments: boolean;
  rosterCount: number;
}

// Installment preview row returned before generating dues installments
export interface RepInstallmentPreviewRow {
  playerId: string;
  playerFirstName: string;
  playerLastName: string | null;
  installments: { installmentNumber: number; dueDate: string; amount: number }[];
}

/** 'forgiven' and 'reimbursement' joined in mig 233 (owner model 2026-08-14): forgiveness is
 *  debt relief — lowers bills, never owed back, never paid out; a reimbursement is born from an
 *  out-of-pocket expense. One credit mechanism for every kind. */
export type DuesCreditType = 'contribution' | 'fundraiser' | 'overpayment' | 'other' | 'forgiven' | 'reimbursement';

export interface DuesCredit {
  id: string;
  programYearId: string;
  playerId: string;
  amount: number;
  description: string;
  creditDate: string;
  creditType: DuesCreditType;
  notes: string | null;
  /** Set only on overpayment credits auto-created by recording a payment (mig 232) — the credit
   *  is removed with its payment (DB CASCADE), so the UI hides its delete button. */
  paymentId?: string | null;
  /**
   * The other two provenance links. **A credit with ANY of these three set was created by another
   * record, and that record states its amount** — a fundraiser rebate is the entry's raised × rate,
   * a reimbursement is the out-of-pocket expense, an overpayment is the payment's excess. Editing
   * such a credit directly would leave two disagreeing numbers with no way to tell which is true,
   * and the next reconcile would quietly overwrite whichever the coach had just corrected. The
   * ledger drawer offers Edit only when all three are null.
   */
  fundraiserEntryId?: string | null;
  expenseId?: string | null;
  /** The payments this credit was ARRANGED to cover, as installment positions (Sponsorship Applies
   *  To, mig 308) — copied from the sponsorship's credit plan by the arrivals writer. Null = the
   *  team default. The engine (lib/dues-credits.ts) lands it in its own pass; the drawer names it. */
  appliesTo?: number[] | null;
  /** When the arrangement was made or last confirmed (from the sponsorship's share) — the dues
   *  GET fills it for arranged credits; other readers leave it absent. */
  arrangedAt?: string | null;
  /** The family's schedule was re-run after the arrangement (D4) — the drawer's cue. */
  arrangementNeedsCheck?: boolean;
  createdAt: string;
}

/* The season settlement's shapes live with its arithmetic (lib/season-settlement.ts) and its
   assembly (lib/coach-season-settlement.ts) — SettlementSheet, SettlementSheetRow,
   SettlementFamily. The old `SeasonSurplus` (a hand-typed pot) and `SeasonRefundRow` (a
   four-number breakdown that could not re-add to it) were deleted with the calculator they
   described, 2026-08-14. */

// ── Platform (FieldLogicHQ company) users ────────────────────────────────────

export interface PlatformUser {
  id: string;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
  invitedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationEventType =
  | 'registration_new'
  | 'registration_status_changed'
  | 'payment_received'
  | 'payment_failed'
  | 'roster_change_requested'
  | 'score_submitted'
  | 'score_disputed'
  | 'registration_deadline_approaching'
  | 'waitlist_opened'
  | 'team_no_show'
  | 'coach_access_requested'
  | 'house_league_registration_new'
  // A family asked to withdraw a child (Club Tier 9b-2, the status page): a Needs-attention kind, clears when it ends.
  | 'house_league_withdraw_request'
  // The club's Send the changes moved or cancelled house-league practices (Club Tier 11b Part 5, ruling 9d2·13): the league
  // admins are told in the bell. A 'know' kind; TS-union change only (no DB CHECK on event_type).
  | 'club_schedule_league_changes'
  // Club Tier Stage 13d (Ask 14 A, 13d-1 A): a send gave (or took back) house league time — owners, admins and league admins,
  // the sender left out, one per season; its door opens House league's time. Bell only (email copy off by default).
  | 'house_league_time_given'
  // Stage 13d (13d-2 A): a league admin pressed "Ask for time" — one bell to the owner(s). The ask itself waits on the
  // owner's and admins' This morning until the season has time. 'know' kinds; TS-union change only (no DB CHECK).
  | 'house_league_time_asked'
  // Club seats Stage 4 (rulings 1 to 4, 2026-12-23): a member pressed "Ask for access" on a page wall — one bell to each owner and
  // member manager, never the asker ('act': deleted when the ask is answered, left or its asker leaves; lib/access-asks-server.ts);
  // and the asker's one notice once the access is given ('know'). Bell only. TS-union change only (no DB CHECK).
  | 'access_asked'
  | 'access_given'
  // Club seats Stage 4 (ruling 14, re-ruled 2026-12-25): a team's coach pressed "Ask for this time" on a booking line — one bell to each
  // owner and Fields and permits holder, never the asker ('act': deleted when the ask ends; lib/team-time-asks-server.ts). TS-union only.
  | 'team_time_asked'
  // Coach Chat (Project 1 — Tournament Chat). These default push ON (the chat-app model).
  | 'chat_message'
  // A targeted @mention — a DISTINCT, higher-priority event so it still reaches a coach who has muted
  // general chat_message notifications. Defaults push ON; intentionally not in the settings UI yet
  // (so it can't be silenced there). No DB CHECK on event_type, so this is a TS-union change only.
  | 'chat_mention'
  // A tryout family responded (Accept/Decline) to an offer via the no-login link (Phase 2B.5) — the
  // coach still finalizes. Bell default on; TS-union change only (no DB CHECK on event_type).
  | 'tryout_offer_response'
  // Chunk D 1.11 — a connected family's team moved, cancelled or reinstated a game (a final score
  // stopped notifying 2026-10-06, owner). Reaches
  // FAMILY accounts (not org staff), who are not organization members, so it is always
  // dispatched with an explicit recipient list. Deliberately NOT in PUSH_DEFAULT_ON_EVENTS:
  // Android/prod push delivery is still unverified (discovery G9), and promising a family a
  // push we cannot prove arrives would be the dishonest kind of feature. Bell + email only;
  // the email half is sent by lib/family-notify.ts so it honours the family opt-out list.
  // TS-union change only (no DB CHECK on event_type).
  | 'family_game_update'
  // Signed-in family accounts Stage 4b (ask 2): the coach pressed Remind on an event a family has not answered. Reaches FAMILY
  // accounts with an explicit recipient list, like family_game_update; bell + email (the email through sendFamilyEmail), no push.
  | 'family_availability_reminder'
  // Stage 4b (ask 12): a family said Out, or changed an answer in the 48 hours before an event. To the coaches who can mark
  // attendance on that team. Bell on, email and push off by default; its row is on the coach card of Account → Notifications.
  | 'family_availability_response'
  // Assistant Coaches Phase 2 — an assistant accepted an invite (→ the head coach) / a head coach
  // requested approval (→ org admins). Bell default on; TS-union change only (no DB CHECK).
  | 'assistant_coach_joined'
  | 'assistant_coach_approval_requested'
  // The playoff bracket was materialized for a tournament (fires once, the first time).
  // Reaches org staff (bell + push) AND anonymous fans following a team (push). Defaults
  // push ON — it's a headline, time-sensitive moment. TS-union change only (no DB CHECK).
  | 'playoffs_set'
  // The tournament's playoffs became complete — champion(s) crowned (fires once, the first
  // time the whole bracket resolves). Reaches org staff (bell + push) AND anonymous fans
  // following a team (push). Defaults push ON — the payoff moment. TS-union change only.
  | 'champions_crowned'
  // A day-of / operational tournament announcement (e.g. a rain-delay "shift the day" notice) was
  // posted with the notify intent. Reaches org staff + Coaches-Portal coach members (bell + push);
  // anonymous fans get it via the separate fan-push channel, external team coaches via email.
  // Defaults push ON — day-of, action-worthy. TS-union change only (no DB CHECK on event_type).
  | 'tournament_announcement'
  // Insights weekly digest — the Sunday "week in review" sent to a rep team's coaches, built
  // per-recipient from what that coach's capabilities allow (quiet week ⇒ no send). Defaults
  // push ON. TS-union change only (no DB CHECK on event_type).
  | 'coach_insights_digest'
  // A coach pressed "Send to staff" on a practice plan (mig 303). Reaches the chosen audience of the
  // team's staff — never the sender, never someone whose access excludes the schedule — one
  // dispatch per person so the body can name THEIR stations. Push ON by default (it is
  // time-sensitive: read this before 6:00 p.m.); the pipeline's email channel stays off — the
  // coach's own email is a separate, explicit act (`lib/practice-plan-email.ts`). TS-union change
  // only (no DB CHECK on event_type).
  | 'practice_plan_sent'
  // Club Tier Stage 2 (2026-09-28) — the club closed, started or reopened a team's season. Reaches
  // the team's ACTIVE staff (memberships), never the person who pressed the button. A targeted
  // lifecycle bell like 'assistant_coach_joined': it explains why the coach's screens changed, so it
  // has no toggle row. Push ON by default (rare, and it changes what the coach can do). Verified
  // 2026-09-28 that neither database constrains event_type (pg_constraint on dev and prod), so a
  // TS-union change only.
  | 'club_season_changed'
  // Coach names (mig 352) — the club's choice newly lists a coach on their team's public page. Targeted lifecycle bell,
  // 'know' (never Needs attention); TS-union only (neither database constrains event_type).
  | 'club_coach_listed'
  // Club Website Stage 8B (T9, mig 612): the ONE reminder to a club team's staff, two days after an outside tournament ended with no
  // finish sent ("tell us how you finished"). Raised on read (owner 2026-12-07: no scheduled job), bell only: no preferences row, push
  // and email off (/legal Redraw §2). Also the club's "Remind the coaches". 'know'; TS-union only.
  | 'trophy_finish_asked'
  // Club Tier Stage 2 — a coach the club invited from a team's Coaches page accepted (mig 312).
  // Reaches the person at the club who sent the invitation. Targeted lifecycle bell; TS-union only.
  | 'club_coach_joined'
  // Club Tier Stage 2, session 3 — the invitee DECLINED that invitation from their home page
  // (specimen 6 · 2b: "Declining tells Dana"). Same recipient, same targeted bell; TS-union only.
  | 'club_coach_declined'
  // A person DECLINED a club staff invitation (Owner, Admin, Treasurer …) from their home page (owner 2026-11-18:
  // the coach decline told the club and this one did not — the invitation just vanished). Reaches whoever sent it
  // (the audit log's member_invited row), or the owners when that person has left. Targeted bell; TS-union only.
  | 'member_invite_declined'
  // Club Tier Stage 2, B04 (mig 313) — a coach's own team moving into a club. 'team_move_requested'
  // reaches the side that must answer (the team's head coaches, or the club's owner and admins);
  // 'team_move_answered' tells the other side how it ended (moved / declined). Targeted lifecycle
  // bells with no toggle row, like the two above; TS-union only (no DB CHECK on event_type).
  | 'team_move_requested'
  | 'team_move_answered'
  // Club Tier Stage 3a (mig 315, Ask 5c) — money between a club and its team, both ways. Each ships
  // with its event (Stage 1's rule: never a toggle with nothing behind it). TS-union only (no DB CHECK
  // on event_type, verified on dev and prod 2026-09-28).
  //   To the team's head coaches and money staff ("Your club" on a club coach's card):
  | 'club_money_received'      // the club recorded or confirmed a payment from the team
  | 'club_money_undone'        // the club undid a recorded payment (with its reason)
  | 'club_request_approved'    // the club approved a request
  | 'club_request_declined'    // the club declined a request (with its reason)
  | 'club_request_reversed'    // the club reversed an approval (with its reason)
  //   To the club's accounting people (the Accounting rows on the org card):
  | 'team_money_sent'          // a coach says a payment is sent: confirm it when it arrives
  | 'team_request_filed'       // a coach filed a request
  | 'team_request_holding_payout' // a waiting request holds up the team's payout to families
  // Club Tier Stage 11a (mig 326) — the club scheduler. Each ships with its send (Stage 1's rule: never a toggle with
  // nothing behind it). TS-union only (no DB CHECK on event_type, verified on dev and prod 2026-09-28).
  //   To a team's head coaches and staff with schedule access ("Your club"):
  | 'club_schedule_review'       // the club sent its schedule (and the team's bill) for review: Looks good / Ask for a change
  | 'club_schedule_final'        // the club's schedule is on the team's schedule
  | 'club_schedule_changes'      // the club sent changes to the team's slots
  | 'club_bill_arrived'          // the club billed the team for the time it got (on Money › Club)
  // Board Ready Stage 5 Part 5 Session 2 — to a team's head coaches. TS-union only (no DB CHECK on event_type).
  | 'club_event_team_list'       // the club offered a club event to the team: send its list from the schedule (and Remind the coach)
  | 'club_event_team_answer'     // the club answered the team’s take-off request (yes or no), or took a name off its billed list
  | 'club_event_team_moved'      // Part 4: the club moved an event the team sent a list to (the new day; take-offs open until it)
  | 'club_event_team_cancelled'  // Part 4: the club cancelled an event the team sent a list to (its bill, credit note, what comes back)
  // Club Tier Stage 5b (Families, Ask 4) — to a team's head coach. TS-union only (no DB CHECK on event_type).
  | 'club_guardians_asked'       // the club asked for the guardians of players with no family on file (on the Roster)
  // Club Tier Stage 5c (Families, Ask 26; mig 338) — a payment the club received for a rep child, handed to the head coach.
  | 'club_payment_handed_off'    // to the head coaches: Record it (their Record money, filled in) / Not received — Needs attention
  | 'club_payment_not_received'  // to the club person who sent it: the coach says it never reached the team
  // Club Tier Stage 12a (mig 358) — online payments. TS-union only (no DB CHECK on event_type); all three Needs attention.
  | 'payouts_need_attention'     // to the owner and the treasurer: Stripe needs something from the club
  | 'online_payment_not_recorded' // to whoever runs tournaments + the treasurer: Stripe took a payment that couldn't be recorded
  | 'card_refund_failed'         // to whoever refunded it + the treasurer: a refund couldn't reach the card
  // Club Tier Stage 12c (mig 384) — a refund made in the club's Stripe dashboard. All three Needs attention, to the desk.
  | 'card_refund_whose'          // a part refund on a payment for two or more children: choose the child
  | 'card_refund_still_enrolled' // a child's fee went back in Stripe while the child is registered: withdraw, link or keep
  | 'card_refund_unmatched'      // a refund on a payment we haven't recorded yet (Stripe's events out of order)
  // Board Ready Stage 6 fixes Part A (mig 542) — a sponsor's refund made in the club's own Stripe dashboard. Both clear themselves.
  | 'sponsor_refund_to_finish'   // it is in the books: finish it on the deal (the reason, the credit note, the email)
  | 'sponsor_refund_twice'       // made after the sponsor's bank already took the payment back: ask them to send it back
  // Board Ready Stage 5 Part 4 Session 3 (mig 581) — to the club's owners. TS-union only. Says what happened; no Needs attention.
  | 'event_late_refund'          // a paid club event's card or bank payment arrived after its spots were gone: refunded in full by us
  | 'event_refund'               // Session 4A: a club event refund that didn't reach, isn't finished, was made in Stripe, or a payment taken back
  | 'event_withdraw_request'     // Session 4B (mig 589): a family asked to withdraw from a paid club event; Needs attention until answered
  | 'event_team_take_off_request' // Part 5 part 3 (mig 638): a billed team’s head coach asked the club to take people off its list; Needs attention until answered
  // Club Tier Stage 12d-2 (mig 401) — to the owners, from the daily job. Both Needs attention; both clear themselves.
  | 'payments_terms_changed'     // FieldLogicHQ's payments terms changed: read and agree (payments stay on)
  | 'payments_ending'            // online payments stop through an ending the owner didn't choose (a comp, a failed payment)
  | 'debit_returned'             // 12c: a bank debit came back while it was clearing (nothing taken; the family emailed)
  | 'debit_reversed'             // 12c: the bank reversed a debit after it cleared (out of the book; owing again)
  // Club Tier Stage 12d-1 (mig 390). All three Needs attention.
  | 'online_payment_over'        // a team's online payment landed past what it owed: refund the extra, or keep it
  | 'card_disputed'              // a card payment is disputed: amber for the person who set up payouts, info for the desk
  | 'card_dispute_lost'          // the bank took back a disputed payment: out of the book, owing again
  //   To the people who built the schedule:
  | 'club_schedule_reply'        // a team answered the review round
  | 'club_schedule_handed_back'  // a team handed a club practice back
  | 'club_schedule_taken_back'   // Stage 11d part C (Ask 11): a team took back practices it had handed back
  | 'club_schedule_traded'       // Club schedules Stage 4, Session 4D: two teams' coaches traded practices (T1, Ask 12 A:
                                 // the builders, else every owner and admin; bell and push, email only if turned on)
  // Club Tier Stage 11d (mig 328) — a hand-back that asks for money back. TS-union only (no DB CHECK on event_type).
  //   To the schedule's builders and the club's money movers:
  | 'club_hand_back_asked'       // a team asks to hand back practices, with money back: Answer it
  | 'club_hand_back_withdrawn'   // the team withdrew an ask nobody had answered
  //   To the team's head coaches and money staff ("Your club"):
  | 'club_hand_back_answered'    // the club accepted (with what it did to the money) or declined (with its reason)
  | 'club_hand_back_lapsed'      // every practice in an unanswered ask started: it closed, nothing changed
  //   To the team's people with money WRITE access (part C, Ask 13):
  | 'club_hand_back_unasked'     // someone without money access handed back billed time: ask for it from the practice
  // Club schedules Stage 4 (mig 567) — coaches trade practices like for like. To the coaches who can change each team's
  // schedule, by bell and push, never the person who acted (Ask 12 A). TS-union only.
  | 'club_schedule_trade_offered'   // another team offers to trade practices: answer it (the asked team; act-on-it)
  | 'club_schedule_trade_sent'      // a coach of your team offered another team a trade (the offering team's other coaches)
  | 'club_schedule_trade_accepted'  // a trade was accepted: your practices moved (both teams, but the one who accepted)
  | 'club_schedule_trade_declined'  // the asked team declined your offer
  | 'club_schedule_trade_withdrawn' // the offering team withdrew its offer
  | 'club_schedule_trade_ended'     // an offer ended unanswered: it lapsed, a practice in it changed, or trades were turned off
  // Club schedules Stage 5, Session 5D:
  | 'club_schedule_trade_owed'        // the club's money people: a give or uneven trade left the club owing a team that had paid (act-on-it: record paying it)
  // Free coach header parity (owner 2026-10-13, B1) — a FREE coach's own notices about their team in another
  // club's tournament. Filed under the HOST club (`org_id` is NOT NULL) but never read by any club's bell:
  // `TEAM_COACH_EVENTS` (lib/notification-labels.ts) is excluded from every org-scoped read and is the only
  // thing the free portal's bell reads. Bell-only, written by lib/team-coach-notices.ts — never notify(),
  // which would email the coach a second time. TS-union only (no DB CHECK on event_type).
  | 'team_coach_registered'      // the team is registered, or on the waitlist (the public form)
  | 'team_coach_accepted'        // the host accepted the team
  | 'team_coach_declined'        // the host declined the team
  | 'team_coach_payment_recorded' // the host recorded the team's fee as paid in full
  | 'team_coach_payment_reminder' // the host sent a payment reminder (waits under Needs attention, B4)
  | 'team_coach_schedule_published' // the host published the team's schedule
  | 'team_coach_game_changed'    // one of the team's games moved, was cancelled, or is back on
  | 'team_coach_announcement'    // the host posted an announcement by email
  | 'team_coach_results_posted'  // the host posted the tournament's final results
  | 'team_coach_invitation';     // a club invited this coach to coach one of its teams (A8)

/**
 * A follower's kept alerts (One app R1 Session 2, mig 661). NOT a `NotificationEventType` on purpose: these are not rows of
 * `notifications` and `notify()` can never send one — they live in `follower_alerts`, and only the Inbox reads them (never a
 * portal bell). The Inbox's list draws them like any notice (`InboxEventType`).
 */
export type FollowerAlertEventType =
  | 'follower_score'             // a score for a game of a team they follow (one row per game)
  | 'follower_schedule_change'   // a followed team's game moved, was cancelled, or is back on
  | 'follower_playoffs'          // a division's playoffs are set
  | 'follower_champions'         // the tournament's champions are crowned
  | 'follower_announcement';     // the organizer's announcement to followers

/** Every kind of row the Inbox lists: a bell's notice or a follower's kept alert. */
export type InboxEventType = NotificationEventType | FollowerAlertEventType;

export interface AppNotification {
  id: string;
  orgId: string;
  eventType: InboxEventType;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  /**
   * When the recipient said they were FINISHED with this one (the "Clear" button on a
   * "Needs attention" row — mig 278). ⚠ Not a second `readAt`: read means the words were seen,
   * cleared means the thing was handled, and the zone pins an 'act' event until THIS is set.
   * Clearing also sets `readAt` when it is still null; the reverse never happens. Since 2026-10-16 the
   * platform writes it too, for everyone a notification went to, once the thing it asks about stops
   * waiting (Needs attention clears itself — lib/needs-attention.ts).
   */
  clearedAt: string | null;
  createdAt: string;
  metadata: Record<string, unknown>;
  /** A Needs-attention notification whose request is SETTLED: what happened, read live from the record
   *  by the list route (absent while it still waits, and on every other kind). */
  settled?: SettledNotice;
  /** Who sent it — the club or organizer the row is filed under, by name. Only the Inbox's read (every bell at once,
   *  One app R1) fills it: a portal's bell is one club's, so it names no sender. */
  senderName?: string | null;
}

/**
 * A settled notification's line in the reader (Needs attention clears itself, A2 — owner 2026-10-16): the outcome
 * ("You accepted it"), the moment it happened when the record keeps one (the reader prints it in its own stamp),
 * and what it did where it did something. `link` replaces the notification's own when present: a string is where
 * the record lives now, `null` means there is nothing to open (A3); absent keeps the notification's link.
 */
export interface SettledNotice {
  outcome: string;
  at: string | null;
  then: string | null;
  link?: string | null;
}

export interface NotificationPreference {
  eventType: NotificationEventType;
  channelBell: boolean;
  channelPush: boolean;
  channelEmail: boolean;
}

/* ⚰ `TournamentNotificationPreference` ({ eventType, optedOut }) stood here and was deleted
   2026-09-01 (cleanup tranche 6) with zero references. The preference row above it is the live
   shape; this per-event opt-out pair never had a reader. */

export type CloneCopiedCounts = {
  venues?: number;
  divisions?: number;
  pools?: number;
  slots?: number;
  rules?: number;
  resources?: number;
  welcome?: boolean;
  registrationFields?: number;
};
