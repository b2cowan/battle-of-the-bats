import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import {
  updateRepProgramYear,
  getRepProgramYears,
  getRepRosterPlayers,
  createRepRosterPlayer,
  getRepTeamCoachForUserYear,
  suggestContinuityLinksBulk,
  getActiveRepProgramYear,
  getLatestClosedRepProgramYear,
  updateRepTeam,
  renameRepTeam,
  renameTeamWorkspace,
} from './db';
import { START_NAME_WORDS } from './team-rename-words';
import { addStaffMember, projectMembershipsOntoProgramYear } from './coach-membership';
import { seasonClosingCashCents } from './coach-register-book';
import { openingBalanceFor, carriesProvenance, type SeasonCarryChoice } from './season-carry';
import { carryBudgetPlan, shiftDateYears } from './rep-budget-carry';
import { createRepPlayerDuesSchedule, replaceRepDuesInstallments } from './db';
import { decideStrayOpenSeasons, isLiveSeasonStatus, twoOpenSeasonsMessage } from './season-live';
import {
  bornYearsForPath, pickCarriedPlayers, rollPlayerChoices, ROLL_PLAYERS_STALE,
  type RollPlayer, type SeasonRollPath, type SeasonWindowFacts,
} from './season-roll-path';
import { playerName } from './coach-roster-name';
import { cutoffFor } from './born-years';
import { carriedEntryFields } from './past-player-rules';
import type { RepDocumentType, RepProgramYear, RepRosterPlayer } from './types';
import { getRepDocumentTemplates } from './db';
import { validityForType } from './forms-coverage';
import { documentsSignedLine, type RollDocuments } from './season-roll-path';
import { discardTeamWork } from './bank-check-work-server';

/**
 * Coach Premium — Phase 5: "Start next season" for a standalone Premium coach.
 * ⚖ Club Tier Stage 2 (Ask 1 (a), owner 2026-09-28): the SAME roll is also the club's door for a
 * club-owned team, called by the club's owner or admin — `managedBy` says which, and the two
 * differ in exactly two places (the stray-open-season rule and the no-staff fallback).
 *
 * Rolls a team into a NEW rep_program_years season WITHOUT an org admin (today admin-only).
 * Per the locked owner decisions (docs/projects/active/COACH_PREMIUM_PHASE5_SEASON_DIVISION_PLAN.md):
 *
 * - ⚖ THE WINDOW ASKS WHAT THE TEAM IS DOING (Club Tier Stage 14a, ruled 2026-11-04, Asks 1–3): `path` is
 *   REQUIRED. (a) `moving_up` — the players the window ticked come, the birth years STAY, and the division
 *   may move up (`division`); (b) `new_group` — no players unless ticked anyway, the birth years move one
 *   year later. Which players come is `carryPlayerIds`, checked against the closing season before anything
 *   is written (`pickCarriedPlayers`, pure, in `lib/season-roll-path.ts`). It used to carry every active
 *   player AND move the birth years, both paths at once. The team's NAME is never touched.
 * - The coach OPTIONALLY carries (a) a fee template (prior dues structure, paid state stripped) and
 *   (b) the previous season's PLANNED budget (line items + periods + the budget envelope). The
 *   SCHEDULE starts fresh; actual spending / dues payments / paid history do NOT carry.
 *   ⚖ ONE NARROW EXCEPTION (Club Tier Stage 11a, Ask 15, ratified 2026-10-11): a CLUB SCHEDULE'S UPCOMING PRACTICES
 *   carry into the new season. "The schedule starts fresh" is about the old season's OWN events — the coach's; a
 *   club practice is the CLUB's booking (`rep_team_events.club_schedule_slot_id`, mig 326), written onto whichever
 *   season was running when the club finalized, and the club's winter does not end because the team rolled. Left
 *   behind, it would strand on a closed season's one page and vanish from the team's schedule (P11-06). Only the
 *   upcoming ones, with each player's replies following them to the new roster (`club_practices_carry`).
 * - The previous season becomes READ-ONLY history (status -> 'completed').
 *
 * Shape mirrors lib/coach-upgrade-migration.ts: the structural swap (new active season + coach
 * assignments + active-pointer) is the critical core (revert + throw on failure so the coach is never
 * stranded); the data carry is per-entity best-effort and surfaced in the returned summary, never thrown.
 *
 * No schema change: every operation uses existing tables/columns and existing lib/db.ts helpers.
 */

export type RepSeasonRolloverSummary = {
  ok: boolean;
  newSeason: { id: string; name: string; year: number };
  previousSeason: { id: string; name: string; year: number };
  coaches: { copied: number };
  /** Which way the window answered "What is the team doing next season?" (Stage 14a). */
  path: SeasonRollPath;
  /** `stayed`: last season's players who did not come (call-ups never listed) — the success view names them. */
  roster: { copied: number; failed: number; stayed: { firstName: string; name: string }[] };
  /** The team's division once the roll is done (moved up on path (a) when the window said so). */
  division: string | null;
  budget: { carried: boolean; linesCopied: number; periodsCopied: number; failed: number };
  fees: { carried: boolean; playersCopied: number; failed: number; dueDatesShifted: boolean };
  /**
   * What the new season OPENS with (mig 262) — the closing season's own cash, carried forward.
   *
   * ⚠ THE AMOUNT IS THE SERVER'S, NOT THE DIALOG'S, and it is reported back so the coach can see
   * which figure actually landed. The browser showed a number when the form was drawn; the season
   * starts on the one computed at the moment it was created.
   */
  openingBalance: { carried: boolean; amount: number };
  /** The club schedule's upcoming practices moved into the new season (Ask 15 — the header's one exception). */
  clubPractices: { carried: number };
  /** The name the team had before Start renamed it (null: not renamed, or the rename failed and a warning says so). */
  renamedFrom: string | null;
  notes: string[];
  warnings: string[];
};

/* ⚠ THE CARRY DECISION AND ITS TYPE LIVE IN `lib/season-carry.ts`, NOT HERE — this module imports
   `server-only` and touches the database, so anything defined in it is unreachable from a unit
   test, which is exactly how its failure path shipped wrong. That module's header carries the whole
   story. Re-exported so every existing importer of `SeasonCarryChoice` keeps working. */
export type { SeasonCarryChoice } from './season-carry';

export class SeasonRolloverError extends Error {
  code: string;
  status: number;
  /** Structured detail a screen can draw from (the two open seasons, for `two_open_seasons`). */
  details?: Record<string, unknown>;
  constructor(code: string, status: number, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'SeasonRolloverError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/* `shiftDateYears` moved to lib/rep-budget-carry.ts with the budget copy (§6.3) — the dues carry
   below still imports it from there; one clamping rule, one home. */

/** Best-effort rollback of a half-created new season (delete coach rows, then the empty year). */
async function cleanupNewSeason(newSeasonId: string, coachIds: string[]): Promise<void> {
  try {
    if (coachIds.length > 0) {
      await supabaseAdmin.from('rep_team_coaches').delete().in('id', coachIds);
    }
    await supabaseAdmin.from('rep_program_years').delete().eq('id', newSeasonId);
  } catch (e) {
    console.error('[rep-season-rollover] cleanup of half-created season failed:', e);
  }
}

export async function startNextRepSeason(params: {
  orgId: string;
  teamId: string;
  workspaceId: string | null;
  currentSeason: RepProgramYear;
  initiatorUserId: string;
  newName: string;
  newYear: number;
  carryBudget: boolean;
  carryFees: boolean;
  /** What to do with the money the closing season is holding (mig 262). Absent ⇒ carry nothing,
   *  which is what every roll did before this existed. */
  carryCash?: SeasonCarryChoice;
  /**
   * WHO HOLDS THIS TEAM'S SEASON DOORS (Club Tier Stage 2, Ask 1 (a)) — required, so neither caller
   * can inherit the other's rules by omission. `'coach'`: a standalone portal's head coach (the
   * self-heal below completes a stray open season). `'club'`: a club owner or admin (it refuses
   * instead, and never mints the initiator onto the team's staff).
   */
  managedBy: 'coach' | 'club';
  /** For the two-open-seasons refusal's sentence. */
  teamName?: string;
  /** The window's answer (Stage 14a) — required, so no caller rolls without asking. */
  path: SeasonRollPath;
  /** The closing season's entries that come with the team (never a call-up). Empty on path (b) unless ticked anyway. */
  carryPlayerIds: string[];
  /** Path (a) only: the division the window's box held. Absent = leave it; null = no division. */
  division?: string | null;
  /** The team's division as it stands, so an unchanged box writes nothing. */
  currentDivision: string | null;
  /**
   * NEXT YEAR'S TEAM NAME (owner 2026-12-11): each season is that year's team. Absent = the team keeps its name. Checked
   * (and, for a coach, the owner's alone) by the caller before the roll; applied LAST, once the old season is closed, so the
   * one rename routine stamps it with the old name and the new season reads the new one. Best-effort like the carries.
   */
  newTeamName?: string;
}): Promise<RepSeasonRolloverSummary> {
  const { orgId, teamId, workspaceId, currentSeason, initiatorUserId, newName, newYear, carryBudget, carryFees, managedBy, path } = params;
  const carryCash: SeasonCarryChoice = params.carryCash ?? { mode: 'none' };

  const summary: RepSeasonRolloverSummary = {
    ok: true,
    newSeason: { id: '', name: newName, year: newYear },
    previousSeason: { id: currentSeason.id, name: currentSeason.name, year: currentSeason.year },
    coaches: { copied: 0 },
    path,
    roster: { copied: 0, failed: 0, stayed: [] },
    division: params.currentDivision,
    budget: { carried: carryBudget, linesCopied: 0, periodsCopied: 0, failed: 0 },
    fees: { carried: carryFees, playersCopied: 0, failed: 0, dueDatesShifted: false },
    openingBalance: { carried: false, amount: 0 },
    clubPractices: { carried: 0 },
    renamedFrom: null,
    notes: [],
    warnings: [],
  };

  const delta = newYear - currentSeason.year;
  let dataIssue = false; // set when a whole data-carry pass (roster/budget/fees) fails — flips summary.ok

  // ── Pre-checks ────────────────────────────────────────────────────────────
  const existing = await getRepProgramYears(teamId);
  if (existing.some(y => y.year === newYear)) {
    throw new SeasonRolloverError('year_exists', 409, `A ${newYear} season already exists for this team. Pick a different year.`);
  }
  // A SECOND open season. For a standalone team it is the residue of an earlier roll that failed on
  // its last step, and completing it restores the single-open invariant (a transient failure must
  // not block every future roll). ⚠ For a CLUB team it may be a season somebody made on purpose, so
  // the roll refuses and names both — the rule and its reasons live in `decideStrayOpenSeasons`
  // (pure, unit-tested both ways) rather than in this database-bound module.
  const stray = decideStrayOpenSeasons(existing, currentSeason.id, managedBy);
  if (stray.action === 'refuse') {
    throw new SeasonRolloverError(
      'two_open_seasons', 409,
      twoOpenSeasonsMessage(params.teamName ?? 'This team', stray.open),
      { openSeasons: stray.open },
    );
  }
  /* WHO COMES (Stage 14a, Ask 2) — decided BEFORE anything is written. The window ticked entries of the
     season being closed; an id that is not one of them, or is a call-up, refuses the whole roll with nothing
     changed, rather than quietly leaving behind a child the person ticked. A failed read refuses too: a
     roll that cannot see the roster cannot honour the ticks. */
  let lastRoster: RepRosterPlayer[];
  try {
    lastRoster = await getRepRosterPlayers(currentSeason.id);
  } catch (e) {
    console.error('[rep-season-rollover] roster read before the roll failed:', e);
    throw new SeasonRolloverError('roster_read_failed', 500, 'Could not read last season’s roster. Nothing was changed — please try again.');
  }
  const picked = pickCarriedPlayers(lastRoster, params.carryPlayerIds);
  if (!picked.ok) throw new SeasonRolloverError('players_changed', 409, ROLL_PLAYERS_STALE);
  summary.roster.stayed = picked.stayed.map(p => ({
    firstName: p.playerFirstName,
    name: playerName(p),
  }));

  // A season the roll meant to close but could not: renaming then would hand it the NEW name (the rename stamps
  // only closed seasons), so the name it was played under would be lost. The rename stands down instead.
  let leftOpen = false;
  if (stray.action === 'complete') {
    for (const staleId of stray.seasonIds) {
      try {
        await updateRepProgramYear(staleId, { status: 'completed' });
      } catch (e) {
        leftOpen = true;
        console.error('[rep-season-rollover] could not auto-complete a stale open season:', e);
      }
    }
  }

  /* ── What the new season opens with (mig 262, owner ruling 2026-08-23) ──────────────────────
     ⚠⚠ COMPUTED BEFORE THE INSERT AND WRITTEN WITH IT, in one statement, so a season can never
     exist for a moment holding money it was not given — nothing else in this function is allowed to
     see a half-carried year either.
     ⚠⚠ AND COMPUTED FROM THE REGISTER'S OWN WALK, never from the figure the dialog displayed. That
     is the difference between a number a coach saw and a number the team had; this one is written
     to the database and corrected afterwards only by hand.
     ⚠ A FAILURE HERE DOES NOT STOP THE ROLL. Starting next season is the ordinary thing to do at
     the end of a year, and refusing it because a cash read stumbled would be the product holding a
     season hostage to a figure the coach can type in Team settings in ten seconds. It warns, in the
     same voice unsettled money does.

     ⚠⚠ AND A FAILURE CARRIES **NOTHING**, NEVER ZERO — `null` is the initial value for exactly that
     reason (fixed 2026-08-25 by `/review` during money centralization P3; the bug is written up in
     Owner QA §104). This started at `0` and the catch only logged, so a transient read error fell
     through to `openingBalance = 0` — which is not merely a wrong figure, it is a wrong FACT: the
     provenance stamp below fires on `openingBalance !== null`, so the new season was recorded as
     *"carried from the 2025 Season: $0.00"*, confidently and permanently, for a team that may have
     closed holding thousands. The modal's warning is shown once and then gone; the false record is
     not, and it reads back on the register's first line, on Budget vs. Actual and in Team settings.
     ⚠ That is this file's own rule below — *null is not zero* — losing on the one path where it
     mattered most. A `catch` that leaves a money variable at its initialiser is how a failure gets
     promoted to a measurement: initialise to the value that means "we do not know". */
  /** null = we do not know what it closed at. NEVER "it closed at zero" — see `openingBalanceFor`. */
  let closingCents: number | null = null;
  if (carryCash.mode === 'all') {
    try {
      closingCents = await seasonClosingCashCents(currentSeason, teamId);
    } catch (e) {
      console.error('[rep-season-rollover] closing cash read failed; carrying nothing:', e);
      summary.warnings.push(
        'We could not work out what the last season closed with, so the new season starts with '
        + 'nothing carried forward. Set it under Team settings → Money.');
    }
  }
  /* ⚠ NULL, NOT ZERO, WHEN NOTHING WAS CARRIED. A season that starts at zero because nobody carried
     anything shows no opening line on the register or the report; one deliberately carried at $0
     shows a line saying so. Same number, different facts — decided in ONE tested place. */
  const openingBalance = openingBalanceFor(carryCash, closingCents);

  /* BIRTH YEARS FOLLOW THE PATH (Stage 14a, Ask 1; was Club Tier Stage 4c-2, Ask 4 A, which always rolled them).
     (b) a new group: one year later — the next cohort, so a September showing last year's years would be wrong.
     (a) the same players moving up: they STAY, because the children are the same children. An empty box stays
     empty either way; `bornCarried` is the marker the team page's note reads ("Moved one year later when the 2028
     season started…") until the admin saves the years or the first game starts — set only when the years MOVED.
     Nothing is sent to anyone. The pair rides the same single insert as the season. */
  const born = bornYearsForPath(path, { from: currentSeason.bornFromYear ?? null, to: currentSeason.bornToYear ?? null });
  const rolledYears = born.years;
  const bornCarried = born.carried;

  // ── Critical core: new active season + coaching access (revert + throw on failure) ──
  // Insert the season already-active in ONE statement (no draft->active window that could strand a
  // half-created year and block retries via the duplicate-year guard).
  let newSeason: { id: string };
  const createdCoachIds: string[] = [];
  try {
    const { data, error } = await supabaseAdmin
      .from('rep_program_years')
      .insert({
        org_id: orgId, team_id: teamId, name: newName, year: newYear, status: 'active',
        tryout_open: false,
        born_from_year: rolledYears.from,
        born_to_year: rolledYears.to,
        born_years_carried: bornCarried,
        opening_balance: openingBalance,
        /* The provenance the settings row and the register's first line read back. Null on a
           hand-typed amount: "carried from the 2026 Season" would be vouching for a figure the
           coach chose rather than one the season closed at.
           ⚠ AND NULL WHEN THE READ FAILED, which this expresses only because `openingBalance` is
           null on that path — see the block above. This line is what turns a wrong figure into a
           wrong CLAIM, so the two must be changed together or not at all. */
        opening_balance_from_year_id: carriesProvenance(carryCash, openingBalance)
          ? currentSeason.id : null,
      })
      .select('id')
      .single();
    if (error) throw error;
    newSeason = { id: data.id as string };
  } catch (e) {
    if ((e as { code?: string })?.code === '23505') {
      throw new SeasonRolloverError('year_exists', 409, `A ${newYear} season already exists for this team. Pick a different year.`);
    }
    console.error('[rep-season-rollover] create new season failed:', e);
    throw new SeasonRolloverError('create_failed', 500, 'Could not create the new season. Nothing was changed — please try again.');
  }
  summary.newSeason.id = newSeason.id;
  summary.openingBalance = { carried: openingBalance !== null, amount: openingBalance ?? 0 };

  try {
    // M1 (2026-08-16): the new season's staff RECORD is written from the team's MEMBERSHIPS —
    // role AND capability grants — not copied from last season's rows. This is the change that
    // ends the silent yearly reset of customized grants (rows used to be re-minted with NULL
    // capabilities) and it means a member added between seasons is not skipped. Access itself
    // never derives from these rows any more; they are the record + what the write routes read.
    let memberIds = await projectMembershipsOntoProgramYear(teamId, orgId, newSeason.id);
    // ⚠ STANDALONE ONLY. There the initiator IS the team's head coach, so a membership-less team is
    // a pre-M1 data gap to repair. A club's initiator is an owner or admin, NOT a coach — minting
    // them as head coach would put the club's board on the team's staff. A club team with no staff
    // simply starts its season with none, and the club's board says "No head coach".
    if (memberIds.length === 0 && managedBy === 'coach') {
      // The initiator reached this code as the team's head coach; a team with zero memberships is
      // a data gap (pre-M1 stragglers), and the roll must not strand them — mint theirs now.
      // addStaffMember also projects onto the live year, which IS the just-created active season,
      // so the row lands there; point-read it back for the rollback bookkeeping.
      await addStaffMember({ orgId, teamId, userId: initiatorUserId, coachRole: 'head_coach' });
      const initiatorRow = await getRepTeamCoachForUserYear(newSeason.id, initiatorUserId);
      memberIds = initiatorRow ? [initiatorRow.id] : [];
    }
    createdCoachIds.push(...memberIds);
  } catch (e) {
    console.error('[rep-season-rollover] coach assignment failed; rolling back new season:', e);
    await cleanupNewSeason(newSeason.id, createdCoachIds);
    throw new SeasonRolloverError('assign_failed', 500, 'Could not set up coaching access for the new season. Nothing was changed — please try again.');
  }
  summary.coaches.copied = createdCoachIds.length;

  // ── Re-point the workspace's active-season pointer (hygiene; non-blocking) ──
  if (workspaceId) {
    const { error } = await supabaseAdmin
      .from('team_workspaces')
      .update({ active_program_year_id: newSeason.id, updated_at: new Date().toISOString() })
      .eq('id', workspaceId);
    if (error) {
      console.error('[rep-season-rollover] active_program_year_id repoint failed (non-blocking):', error);
    }
  }

  // ── Roster carry: the players the window chose (Stage 14a); build old->new id map for the fee carry ──
  // ⚠ `picked.carried` never holds a call-up (`pickCarriedPlayers` refuses one): a player borrowed for one game is
  // never carried onto next season's roster. A ticked INACTIVE player comes as active — they are coming with the team.
  const playerIdMap = new Map<string, string>();
  try {
    for (const p of picked.carried) {
      try {
        const created = await createRepRosterPlayer({
          programYearId: newSeason.id,
          teamId,
          orgId,
          source: 'admin_manual', // a season roll is a coach action, not a tryout conversion
          // ONE copy list with the past-player picker (Stage 14 S3): name, birth date, number, positions, family,
          // notes, the player-intrinsic profile (medical, emergency contact, bats/throws, jersey size) and Best/Never +
          // pitcher/A-squad (`p` came from getRepRosterPlayers, whose reader already strips a legacy "Okay" key).
          // adminNotes + tryoutRegistrationId are never copied (stale staff/tryout provenance).
          ...carriedEntryFields(p),
          // ⚠ THE SAME CHILD, a fact (Club Tier Stage 14 S2, Ask 4): the new season's entry is this player carried
          // forward, so it is that entry's child — never a new one. Set here rather than left to the confirmed link
          // minted below, because that mint is best-effort; a failed link must not split the child.
          childId: p.childId,
        });
        playerIdMap.set(p.id, created.id);
        summary.roster.copied++;
      } catch (e) {
        summary.roster.failed++;
        console.error('[rep-season-rollover] roster player carry failed:', e);
      }
    }
  } catch (e) {
    dataIssue = true;
    summary.warnings.push('The roster import hit a problem; some players may be missing from the new season.');
    console.error('[rep-season-rollover] roster carry pass failed:', e);
  }
  // Club Tier Stage 14 S4: the papers stay on last season's entries; what is signed each season shows "Needs signing" on
  // the new one, and what is good until replaced stays on file. The note names the team's own forms (drawing 2B).
  if (summary.roster.copied > 0) {
    try {
      const line = documentsSignedLine(await rollDocuments(currentSeason), newName);
      if (line) summary.notes.push(line);
    } catch (e) {
      console.error('[rep-season-rollover] documents note failed:', e);
    }
  }

  // ── Continuity links (Player Development 3D): the roll copied each row itself, so the
  // (new, old) pair is factual provenance — mint the history links CONFIRMED so every
  // carried player's Skills & goals tab carries its Previous seasons fold without a
  // "possible returning player — verify" step. (The per-player "bring forward last season's
  // goals?" offer that used to ride this link left the player's page — owner ruling
  // 2026-09-16: linking and what follows it are decided for the TEAM, never one profile at a
  // time; a team-level surface is its next home.) Best-effort: a failed mint warns, never
  // fails the roll; the pair-unique index makes re-runs safe.
  if (playerIdMap.size > 0) {
    try {
      const minted = await suggestContinuityLinksBulk(
        [...playerIdMap.entries()].map(([oldId, newId]) => ({
          orgId,
          teamId,
          currentRosterId: newId,
          priorRosterId: oldId,
          confidence: 'high' as const,
        })),
        { status: 'confirmed', decidedBy: initiatorUserId },
      );
      if (minted.length > 0) {
        summary.notes.push('Each carried player’s history is linked to last season — it reads under Previous seasons on their Skills & goals tab.');
      }
    } catch (e) {
      summary.warnings.push('Player development history could not be linked automatically — last season’s goals and results will not show under Previous seasons for the carried players.');
      console.error('[rep-season-rollover] continuity link mint failed (non-blocking):', e);
    }
  }

  /* ── The age group moves up (Stage 14a, Ask 3) — path (a) only, and only what the window's box held ──
     ⚠ The DIVISION, never the team's name: a name is part of the team's public web address. Both callers may
     write it — the coach route admits only a standalone head coach (the same person Team settings lets edit the
     division) and the club route only the club. Best-effort like the data carries: the season has started, so a
     failure warns rather than undoing it.
     ⚖ STANDALONE ONLY since Team Structure Stage 1 (2026-12-04): a club team's age group is READ from its birth years
     against the club's list, so the roll never writes a club team's division, whatever the caller sends. */
  if (params.managedBy !== 'club' && path === 'moving_up' && params.division !== undefined
    && (params.division ?? null) !== (params.currentDivision ?? null)) {
    try {
      const team = await updateRepTeam(teamId, { division: params.division });
      summary.division = team.division ?? null;
    } catch (e) {
      summary.warnings.push(`The team’s division could not be changed to ${params.division ?? 'none'}. Change it where you edit the team’s details.`);
      console.error('[rep-season-rollover] division move failed:', e);
    }
  }

  // ── Planned budget carry (optional): lines + periods + the legacy budget envelope ──
  // ⚠ The line/period copy EXTRACTED to lib/rep-budget-carry.ts (§6.3, 2026-09-02): the empty-plan
  // "Bring last season's plan" door runs the same copy, and two spellings of it would be two
  // places to re-learn the carried-never-defaulted line_kind lesson (the comment rode along).
  if (carryBudget) {
    try {
      const carried = await carryBudgetPlan({
        orgId,
        teamId,
        fromProgramYearId: currentSeason.id,
        toProgramYearId: newSeason.id,
        yearDelta: delta,
      });
      summary.budget.linesCopied += carried.linesCopied;
      summary.budget.periodsCopied += carried.periodsCopied;
      summary.budget.failed += carried.failed;

      // Carry the estimated total too — whenever set it IS the season's plan total
      // (`computeBudgetTotals`), so a rolled plan without it would change what the season costs.
      if (currentSeason.budgetAmount != null) {
        await updateRepProgramYear(newSeason.id, { budgetAmount: currentSeason.budgetAmount });
      }
    } catch (e) {
      dataIssue = true;
      summary.warnings.push('The budget import hit a problem; some planned budget lines may be missing.');
      console.error('[rep-season-rollover] budget carry pass failed:', e);
    }
  }

  // ── Fee template carry (optional): prior per-player dues structure, paid state stripped ──
  if (carryFees) {
    try {
      const { data: oldSchedules } = await supabaseAdmin
        .from('rep_player_dues_schedules')
        .select('id, player_id, total_amount, notes')
        .eq('program_year_id', currentSeason.id)
        .eq('org_id', orgId);
      for (const sched of (oldSchedules ?? []) as Array<{ id: string; player_id: string; total_amount: number; notes: string | null }>) {
        const newPlayerId = playerIdMap.get(sched.player_id);
        if (!newPlayerId) continue; // player not carried (unticked, inactive or pruned) — their dues don't carry
        let createdScheduleId: string | null = null;
        try {
          const newSchedule = await createRepPlayerDuesSchedule({
            programYearId: newSeason.id,
            playerId: newPlayerId,
            teamId,
            orgId,
            totalAmount: sched.total_amount,
            notes: sched.notes,
          });
          createdScheduleId = newSchedule.id;
          const { data: oldInst } = await supabaseAdmin
            .from('rep_player_dues_installments')
            .select('installment_number, amount, due_date')
            .eq('schedule_id', sched.id)
            .order('installment_number');
          const installments = ((oldInst ?? []) as Array<{ installment_number: number; amount: number; due_date: string }>).map(i => ({
            installmentNumber: i.installment_number,
            amount: i.amount,
            dueDate: shiftDateYears(i.due_date, delta), // paid_at / reminders / ledger links all reset to null
          }));
          if (installments.length > 0) {
            await replaceRepDuesInstallments(newSchedule.id, newPlayerId, installments, orgId, teamId);
            summary.fees.dueDatesShifted = true;
          }
          summary.fees.playersCopied++;
        } catch (e) {
          summary.fees.failed++;
          // Remove the just-created schedule if its installments failed to land, so an installment-less
          // orphan schedule (total_amount > 0, no installments) can't overcount outstanding dues.
          if (createdScheduleId) {
            try { await supabaseAdmin.from('rep_player_dues_schedules').delete().eq('id', createdScheduleId); }
            catch (delErr) { console.error('[rep-season-rollover] orphan dues-schedule cleanup failed:', delErr); }
          }
          console.error('[rep-season-rollover] fee template carry failed for a player:', e);
        }
      }
      if (summary.fees.dueDatesShifted) {
        summary.notes.push('Fee due dates were shifted forward a year — confirm them for the new season.');
      }
    } catch (e) {
      dataIssue = true;
      summary.warnings.push('The fee import hit a problem; some dues may be missing from the new season.');
      console.error('[rep-season-rollover] fee carry pass failed:', e);
    }
  }

  // ── The club's upcoming practices move with the team (Club Tier Stage 11a, Ask 15 — the header's one exception) ──
  // After the roster carry, so each player's replies follow them to the new roster (`playerIdMap`). Best-effort like the
  // data carries: a failure warns and leaves them on the old season, where the club's Send the changes can reach them.
  try {
    const { data, error } = await supabaseAdmin.rpc('club_practices_carry', {
      p_org: orgId, p_team: teamId, p_from: currentSeason.id, p_to: newSeason.id,
      p_after: new Date().toISOString(), p_players: Object.fromEntries(playerIdMap),
    });
    if (error) throw error;
    summary.clubPractices = { carried: Number(data ?? 0) };
  } catch (e) {
    summary.warnings.push('The club’s upcoming practices could not be moved to the new season. Refresh, or ask the club to send its schedule’s changes.');
    console.error('[rep-season-rollover] club practices carry failed:', e);
  }

  // ── Finalize: complete the previous season so it becomes read-only history ──
  // ⚠ Only a LIVE one. Rolling from a team's newest CLOSED season (the between-seasons door) used to
  // write 'completed' over it too — harmless on a completed season, but it silently un-archived an
  // archived one (Club Tier Stage 2: the club's door rolls from closed seasons as often as live ones).
  try {
    if (isLiveSeasonStatus(currentSeason.status)) {
      await updateRepProgramYear(currentSeason.id, { status: 'completed' });
    }
  } catch (e) {
    leftOpen = true;
    summary.warnings.push('The previous season could not be marked complete — it may still show as active. Refresh, or contact support if it persists.');
    console.error('[rep-season-rollover] complete previous season failed:', e);
  }

  // Bank check S7 (ruling 2): every person's saved bank work on the team's account goes when the season rolls over (its
  // dates belong to the old season). Best-effort: the roll has landed; the 30 days are the backstop.
  try {
    await discardTeamWork(teamId);
  } catch (e) {
    console.error('[rep-season-rollover] saved bank work not discarded on the roll (it expires on its own):', e);
  }

  // `ok` reflects the DATA carry only — a soft finalize hiccup (completing the old season, re-pointing
  // the active pointer) records a warning but must not mark an otherwise-successful roll as failed.
  summary.ok =
    !dataIssue &&
    summary.roster.failed === 0 &&
    summary.budget.failed === 0 &&
    summary.fees.failed === 0;

  // Next year's name, last: the old season is closed now (see `newTeamName`). A failure warns; the season has started.
  if (params.newTeamName && leftOpen) {
    summary.warnings.push(START_NAME_WORDS.notRenamed(managedBy === 'club' ? 'Team details' : 'Team settings'));
  } else if (params.newTeamName) {
    try {
      if (managedBy === 'club') summary.renamedFrom = await renameRepTeam(teamId, params.newTeamName);
      else { await renameTeamWorkspace(teamId, params.newTeamName); summary.renamedFrom = params.teamName ?? null; }
    } catch (e) {
      console.error('[rep-season-rollover] the team rename after the roll failed:', e);
      summary.warnings.push(START_NAME_WORDS.notRenamed(managedBy === 'club' ? 'Team details' : 'Team settings'));
    }
  }

  return summary;
}

/**
 * WHAT THE SEASON WINDOW NEEDS TO ASK (Stage 14a) — read by both preflights (the portal's and the club's
 * `GET …/seasons`), from the season the roll would close. The words are the window's (`lib/season-roll-path.ts`);
 * this is only the facts: last season's players as the list shows them (call-ups left out, active first), the
 * team's division, the season's birth years and the club's cut-off for the team's sport.
 * ⚠ Names and numbers only — the people who open this window (a standalone head coach, the club's owner or
 * admin) see the roster already, and nothing private (dates of birth, families) is sent.
 */
/**
 * Which of the team's forms the roll asks to sign again and which carry (Club Tier Stage 14 S4): its active templates
 * by their setting (two of one type set differently: the stricter wins, as on the player page), plus any type on file
 * this season with no template (the type's default). Null when there is neither — the window then says nothing.
 */
export async function rollDocuments(season: RepProgramYear): Promise<RollDocuments | null> {
  const [templates, docsRes] = await Promise.all([
    getRepDocumentTemplates(season.orgId, season.teamId),
    supabaseAdmin
      .from('rep_player_documents')
      .select('document_type, rep_roster_players!inner(program_year_id)')
      .eq('org_id', season.orgId)
      .eq('team_id', season.teamId)
      .eq('rep_roster_players.program_year_id', season.id)
      .limit(1000),
  ]);
  if (docsRes.error) throw docsRes.error;
  const asked = templates.filter(x => x.isActive).map(t => ({ document_type: t.documentType, validity: t.validity }));
  const types = new Set<RepDocumentType>(asked.map(t => t.document_type as RepDocumentType));
  for (const d of (docsRes.data ?? []) as { document_type: RepDocumentType }[]) types.add(d.document_type);
  if (types.size === 0) return null;
  const validity = (t: RepDocumentType) => validityForType(asked, t);
  return {
    eachSeason: [...types].filter(t => validity(t) === 'signed_each_season'),
    untilReplaced: [...types].filter(t => validity(t) === 'good_until_replaced'),
  };
}

export async function seasonWindowFacts(p: {
  season: RepProgramYear;
  team: { division: string | null; sport: string | null };
  cutoffs: unknown;
}): Promise<SeasonWindowFacts> {
  const documents = await rollDocuments(p.season).catch(e => {
    console.error('[rep-season-rollover] window documents read failed:', e);
    return null;
  });
  const players = rollPlayerChoices(await getRepRosterPlayers(p.season.id)).map(r => ({
    id: r.id,
    name: playerName(r),
    number: r.playerNumber,
    status: r.status as RollPlayer['status'],
  }));
  return {
    players,
    division: p.team.division ?? null,
    born: { from: p.season.bornFromYear ?? null, to: p.season.bornToYear ?? null },
    cutoff: cutoffFor(p.cutoffs, p.team.sport),
    documents,
  };
}

// ── Close and reopen — the other two season doors, one copy for both callers ─────────────────
//
// ⚠ ONE HOME, like the roll above (Club Tier Stage 2 /simplify): the portal's seasons route and the
// club's seasons route both close and reopen through these, so the race-safe WHERE and the staff
// re-seat cannot drift between the two doors. Each route keeps its own gate and its own words.

export interface SeasonRowSummary { id: string; name: string; year: number; status: string }

/**
 * Close one OPEN season. ⚠ NOTHING IS CREATED, MOVED OR DELETED — a status flip on one row, with
 * every condition re-asserted in the WHERE: two people (or a close and a roll) acting in the same
 * second must not close a season that has already moved on. Null when it was no longer open (the
 * losing side of a race); throws on a database error.
 */
export async function closeOpenSeason(teamId: string, seasonId: string): Promise<SeasonRowSummary | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .update({ status: 'completed', updated_at: new Date().toISOString() })
    .eq('id', seasonId)
    .eq('team_id', teamId)
    .in('status', ['draft', 'active'])
    .select('id, name, year, status')
    .maybeSingle<SeasonRowSummary>();
  if (error) throw error;
  // Bank check S7 (ruling 2): the close takes every person's saved bank work on the team's account with it. Best-effort.
  if (data) {
    await discardTeamWork(teamId).catch(e => {
      console.error('[rep-season-rollover] saved bank work not discarded on the close (it expires on its own):', e);
    });
  }
  return data ?? null;
}

export type ReopenOutcome =
  | { ok: true; season: SeasonRowSummary }
  /** A newer season is live — giving the old one back would mean deleting it (plan §3.4, unbuilt). */
  | { ok: false; reason: 'live_season_exists'; liveSeasonName: string }
  /** No completed season to reopen (an ARCHIVED one is never reopened). */
  | { ok: false; reason: 'nothing_to_reopen' }
  /** It stopped being closed between the read and the write. */
  | { ok: false; reason: 'no_longer_closed' };

/**
 * Reopen the team's NEWEST closed season — the safe half only: refused while any season is live.
 * Throws on a database error.
 *
 * ⚠ RE-SEATS THE CURRENT STAFF on the reopened season (found building Club Tier Stage 2). Staff
 * belong to the team, but a season's write routes admit people through that season's record rows —
 * and a coach added, promoted or re-granted while the team sat between seasons has no row (or a
 * stale one) on a season that closed before they arrived. Without this, reopening locks out exactly
 * the people the team gained since it closed. The projection is collision-tolerant and converges
 * existing rows to each membership; a removed coach is not a member, so their record row stays a
 * record. Best-effort: the reopen has landed.
 */
export async function reopenLatestClosedSeason(teamId: string, orgId: string): Promise<ReopenOutcome> {
  const live = await getActiveRepProgramYear(teamId);
  if (live) return { ok: false, reason: 'live_season_exists', liveSeasonName: live.name };
  const closed = await getLatestClosedRepProgramYear(teamId);
  if (!closed || closed.status !== 'completed') return { ok: false, reason: 'nothing_to_reopen' };
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    // ⚖ Owner 2026-12-12 (walk §661, call 1): a running season is never stamped, so a reopened one takes today's name.
    .update({ status: 'active', team_name: null, updated_at: new Date().toISOString() })
    .eq('id', closed.id)
    .eq('team_id', teamId)
    .eq('status', 'completed')
    .select('id, name, year, status')
    .maybeSingle<SeasonRowSummary>();
  if (error) throw error;
  if (!data) return { ok: false, reason: 'no_longer_closed' };

  /* ⚠ THE SECOND CHECK — the one that holds (review 2026-09-28). The WHERE above re-asserts THIS row,
     but "no season is live" is a fact about the whole team: a roll (or a first season) landing in
     the same instant leaves two live seasons, the state a club must never reach silently. So the
     team is read again AFTER the flip and, if another season is now live, this one is put back —
     the convergence `setStaffMemberRole` uses for its own count-then-act. A failed re-read keeps the
     reopen (the old behaviour) rather than turning a landed reopen into an error. */
  try {
    const otherLive = (await getRepProgramYears(teamId))
      .filter(s => isLiveSeasonStatus(s.status) && s.id !== data.id);
    if (otherLive.length > 0) {
      await supabaseAdmin
        .from('rep_program_years')
        // Put back exactly as it was, including the name it was played under.
        .update({ status: 'completed', team_name: closed.teamName ?? null, updated_at: new Date().toISOString() })
        .eq('id', data.id)
        .eq('team_id', teamId)
        .eq('status', 'active');
      return { ok: false, reason: 'live_season_exists', liveSeasonName: otherLive[0].name };
    }
  } catch (e) {
    console.error('[rep-season-rollover] reopen re-check failed (kept the reopen):', e);
  }

  try {
    await projectMembershipsOntoProgramYear(teamId, orgId, data.id);
  } catch (e) {
    console.error('[rep-season-rollover] staff re-seat on reopen failed (season reopened):', e);
  }
  return { ok: true, season: data };
}
