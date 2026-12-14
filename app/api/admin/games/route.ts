import { createClient } from '@supabase/supabase-js';
import { getAuthContextWithScope, unauthorized, forbidden, scopeGuard, requireTournamentInOrg } from '@/lib/api-auth';
import { canOpenModule } from '@/lib/member-access';
import { hasCapability } from '@/lib/roles';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { hasPlanFeature, requiresTournamentPlusCopy, type PlanFeature } from '@/lib/plan-features';
import { volunteerShut } from '@/lib/invite-only-event';
import { INVITE_REFUSALS } from '@/lib/invite-only-words';
import { readScoreNoticeGame, sendScoreNotice } from '@/lib/score-notice-server';
import { announcePlayoffsSetIfReady, fillPlayoffTeams, fillPlayoffTeamsThenAnnounce } from '@/lib/playoffs-set';
import { standingsSlotWaiting } from '@/lib/round-robin-end';
import { pickPlayoffPlan } from '@/lib/playoff-plan';
import { planBulkReschedule } from '@/lib/schedule-shift';
import { syncGameDayRemindersAfterReschedule } from '@/lib/game-day-reminders';
import {
  recordGameScheduleChanges,
  ORGANIZER_ANNOUNCE_HOLD_MINUTES,
  type GameScheduleSnapshot,
} from '@/lib/schedule-change-notices';
import {
  SCHEDULE_SNAPSHOT_COLUMNS,
  scheduleChangesFromRows,
  matchReplacedGames,
  type ReplaceRow,
  type ScheduleSnapshotRow,
} from '@/lib/schedule-change-classify';
import { captureError, withObservability } from '@/lib/observability';
import {
  applyDivisionRoundRobinDeleteScope,
  draftReplaceReply,
  sanitizeGameIds,
  validateReplaceableRoundRobinRows,
} from '@/lib/game-delete-policy';
import { DRAFT_SAVE_FAILED } from '@/lib/schedule-words';
import { isUuid } from '@/lib/utils';
import {
  finalizeTournamentScore,
  loadTournamentScoreGame,
  revertTournamentScore,
  submitForfeit,
  submitTournamentScore,
  TournamentScoringError,
} from '@/lib/tournament-scoring-service';
import { isPlayedNextAnswer } from '@/lib/playoff-feeds';
import {
  loadTournamentVenueCatalog,
  resolveVenueSelectionFromCatalog,
  type TournamentVenueCatalog,
} from '@/lib/tournament-venue';
import { LOCKED_RESULTS } from '@/lib/tournament-status-words';
import { clashReportForTournamentGames } from '@/lib/venue-clash-lookup';
import { placesAGame, tournamentOverlapRefusal, type ProposedGameRow } from '@/lib/tournament-overlap-guard';
import type { OrderDoor } from '@/lib/game-order-words';
import { GAME_DAY_WORDS } from '@/lib/game-day-words';
import { gameReferencesRefusal, type GameReferenceRow } from '@/lib/game-references';

/** A game naming another tournament's division, team, spot or facility (lib/game-references.ts). Nothing written. */
function foreignReferenceResponse(error: string) {
  return new Response(JSON.stringify({ error }), { status: 400, headers: { 'Content-Type': 'application/json' } });
}

/**
 * Resolve one game's venue selection against its tournament's catalog and spread the result
 * into a DB row. `location` is DERIVED from the picked venue/surface (never trusted from the
 * client when a reference exists), so the display string cannot disagree with the reference.
 * Free text passes through only when nothing is picked. Throws a client-safe message on a
 * venue that isn't the tournament's own.
 */
function resolvedVenueColumns(
  catalog: TournamentVenueCatalog | undefined,
  g: { venueId?: string | null; venueFacilityId?: string | null; location?: string | null },
): { location: string | null; diamond_id: string | null; venue_facility_id: string | null } {
  // A row whose tournamentId matched no catalog is malformed input — fail it as a clean 400,
  // not a TypeError-shaped 500.
  if (!catalog) throw new VenueSelectionError('A game in this batch names no tournament.');
  const result = resolveVenueSelectionFromCatalog(catalog, {
    venueId: g.venueId,
    venueFacilityId: g.venueFacilityId,
    locationText: g.location,
  });
  if (!result.ok) throw new VenueSelectionError(result.error);
  return {
    location: result.value.location,
    diamond_id: result.value.venueId,
    venue_facility_id: result.value.venueFacilityId,
  };
}

class VenueSelectionError extends Error {}

/**
 * A37 (Tournament admin redesign Stage 3): the tournament's own overlap, refused by EVERY writer below before its first
 * write — two of its games on one known diamond at once. The sentence is the one the schedule's field says
 * (`lib/tournament-overlap.ts`); a 409, and nothing written. Club bookings never refuse (6a's report, after the save).
 */
async function overlapRefused(
  tournamentId: string,
  rows: readonly ProposedGameRow[],
  removedIds?: Iterable<string>,
  /** Stage 9: which door is asking, for the game-order refusal's way out (`lib/game-order-words.ts`). */
  door?: OrderDoor,
): Promise<Response | null> {
  const refusal = await tournamentOverlapRefusal(tournamentId, rows, { removedIds, door });
  return refusal
    ? new Response(JSON.stringify(refusal.body), { status: refusal.status, headers: { 'Content-Type': 'application/json' } })
    : null;
}

function venueSelectionErrorResponse(err: VenueSelectionError) {
  return new Response(JSON.stringify({ error: err.message }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  });
}

function tournamentLockedResponse() {
  return new Response(
    JSON.stringify({ error: LOCKED_RESULTS }),
    { status: 409, headers: { 'Content-Type': 'application/json' } },
  );
}

// A FINAL result — a completed game, or a final forfeit — changes only in the hands of someone who can
// finalize (`seal_tournaments`, owner ruling 2026-10-07). Entering a score is `submit_scores`, which
// staff and field volunteers hold; before this rule, every per-game action below let them overwrite,
// flip, cancel or clear a final result by calling this route directly. A PENDING score (`submitted`)
// is not final, and stays correctable by whoever can score.
function finalResultLockedResponse() {
  return new Response(
    JSON.stringify({ error: GAME_DAY_WORDS.finalLocked }),
    { status: 403, headers: { 'Content-Type': 'application/json' } },
  );
}

async function isTournamentLocked(tournamentId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from('tournaments')
    .select('status')
    .eq('id', tournamentId)
    .single();
  return data?.status === 'completed';
}

/**
 * The columns a schedule change is measured on (SCHEDULE_SNAPSHOT_COLUMNS, lib/schedule-change-classify.ts), read
 * immediately before and after a mutation so the diff is against what was actually in the row, never against what
 * the client believed.
 */
async function readScheduleSnapshot(gameId: string): Promise<ScheduleSnapshotRow | null> {
  const { data } = await supabaseAdmin
    .from('games')
    .select(SCHEDULE_SNAPSHOT_COLUMNS)
    .eq('id', gameId)
    .maybeSingle();
  return (data as ScheduleSnapshotRow | null) ?? null;
}

/**
 * B2.3 — a single-game schedule edit used to notify NOBODY: not the coach, not the family who
 * deliberately followed the team and turned alerts on. Queue the change for the batched
 * per-team push, and (◆S1) bring the "your first game is tomorrow" reminder email in line with
 * the new time — it already existed but was only ever called from the bulk tool, so a
 * hand-moved game left it announcing a time that was no longer true.
 *
 * F72 (Tournament admin redesign, Stage 3 defects pass): the bracket editor's save moves a whole batch of games and
 * used to record nothing, so it takes the same path with every game it updated — one call for the batch.
 *
 * Both halves inherit the publish gate inside recordGameScheduleChanges: a draft schedule tells
 * nobody anything, because nobody has been shown those times yet. Fire-and-forget — a
 * notification hiccup must never affect the edit that already succeeded.
 */
async function announceScheduleChanges(
  org: { id: string; contactEmail?: string | null },
  tournamentId: string,
  beforeById: ReadonlyMap<string, ScheduleSnapshotRow>,
): Promise<void> {
  try {
    if (beforeById.size === 0) return;
    // Read the committed state, not the requested one — the message must describe what is
    // actually in the row. Inside this try/catch on purpose: the edit has already committed, so
    // nothing after this point may turn a successful save into a 500.
    const { data: afterRows } = await supabaseAdmin
      .from('games')
      .select(`id, ${SCHEDULE_SNAPSHOT_COLUMNS}`)
      .in('id', Array.from(beforeById.keys()));
    const changes = scheduleChangesFromRows(beforeById, (afterRows ?? []) as Array<ScheduleSnapshotRow & { id: string }>);
    if (changes.length === 0) return;

    const { affectedTeamIds } = await recordGameScheduleChanges({ orgId: org.id, tournamentId, changes });
    if (affectedTeamIds.length === 0) return;

    // ◆S1 — AWAITED, Amplify has no waitUntil: the earlier fire-and-forget was frozen when the reply went, so the
    // reminder never moved (2026-12-12). Its per-team mail-service calls now run several teams at once, so a save waits
    // about one round trip, and a failure is caught here and never fails the save.
    await syncGameDayRemindersAfterReschedule({
      orgId: org.id,
      orgContactEmail: org.contactEmail ?? null,
      tournamentId,
      affectedTeamIds,
    }).catch((e) => console.error('[games] game-day reminder re-sync failed (non-fatal):', e));
  } catch (err) {
    console.error('[games] schedule-change announce failed (non-fatal):', err);
  }
}

/** What a generator's replace removes, read before it goes: enough to tell it, and to keep a game. */
const REPLACED_COLUMNS = `id, home_slot_id, away_slot_id, duration_minutes, schedule_facility_lane_id, home_placeholder, away_placeholder, notes, ${SCHEDULE_SNAPSHOT_COLUMNS}`;
type ReplacedRow = ReplaceRow & {
  duration_minutes: number | null; schedule_facility_lane_id: string | null;
  home_placeholder: string | null; away_placeholder: string | null; notes: string | null;
};

/**
 * The games a replace removes, read BEFORE it goes (Stage 3 Part 5, owner 2026-10-09), each where its followers last
 * heard it: an alert still queued for a replaced game (moved inside the quiet window) goes with its game when the replace
 * deletes it, so its "was" is the move's real "before". The division's own games only (the RPC refuses any other id;
 * this read never depends on it). Both generators' saves read it.
 */
async function readReplaced(tournamentId: string, divisionId: string, replaceIds: string[]): Promise<ReplacedRow[]> {
  if (!replaceIds.length) return [];
  const [replacedRead, queuedRead] = await Promise.all([
    supabaseAdmin.from('games').select(REPLACED_COLUMNS).eq('division_id', divisionId).in('id', replaceIds),
    supabaseAdmin.from('game_change_notices').select('game_id, was_date, was_time, was_location, created_at')
      .eq('tournament_id', tournamentId).in('game_id', replaceIds).is('sent_at', null).is('superseded_at', null)
      .order('created_at', { ascending: true }),
  ]);
  const lastHeard = new Map<string, { was_date: string | null; was_time: string | null; was_location: string | null }>();
  for (const q of (queuedRead.data ?? []) as Array<{ game_id: string; was_date: string | null; was_time: string | null; was_location: string | null }>) {
    if (!lastHeard.has(q.game_id)) lastHeard.set(q.game_id, q); // the earliest queued alert holds the oldest "was"
  }
  return ((replacedRead.data ?? []) as unknown as ReplacedRow[]).map(r => {
    const heard = lastHeard.get(r.id);
    return heard ? { ...r, game_date: heard.was_date, game_time: heard.was_time, location: heard.was_location } : r;
  });
}

/**
 * The generator's replace, told as its teams would understand it (Stage 3 Part 5; owner ruling 2026-10-09, "tell it
 * as moves"). A published division only — an unpublished one has shown nobody these games:
 *   · a replaced game whose two teams still meet in the draft → a MOVE, recorded on the draft's game;
 *   · a replaced game the draft drops → KEPT as a cancelled game (the replace deleted it), so its teams are told it's
 *     off and the public schedule shows it cancelled — it holds no diamond;
 *   · a pairing new to the draft → nobody (no "new game" alert exists).
 * The pairing rule is `matchReplacedGames` (lib/schedule-change-classify.ts, tested). The save has already committed:
 * nothing here may fail it, so a hiccup leaves today's behaviour (the dropped game gone, nobody told).
 *
 * The Playoff generator's replace (mig 327) tells the moves only (`keepDropped: false`): a bracket game the draft drops
 * comes off the schedule without an alert — kept as a cancelled game it would hold a place in the bracket, and the
 * round robin's cancelled stand-in is not a playoff game (/marketing 2026-10-12, the replace question says so).
 */
async function tellTheReplace(
  org: { id: string; contactEmail?: string | null },
  tournamentId: string,
  replaced: readonly ReplacedRow[],
  insertedIds: readonly string[],
  published: boolean,
  opts: { keepDropped?: boolean } = {},
): Promise<void> {
  if (!published || replaced.length === 0) return;
  try {
    const insertedRows = insertedIds.length
      ? ((await supabaseAdmin.from('games').select(`id, home_slot_id, away_slot_id, ${SCHEDULE_SNAPSHOT_COLUMNS}`).in('id', [...insertedIds])).data ?? []) as unknown as ReplaceRow[]
      : [];
    const { moves, dropped } = matchReplacedGames(replaced, insertedRows);
    const beforeById = new Map<string, ScheduleSnapshotRow>(moves.map(m => [m.after.id, m.before]));
    // A pairing the draft drops is kept as a cancelled game, so its teams are told it's off. If that fails, the moves are
    // still told — and the failure reaches us, since those games are gone with nobody told.
    if (dropped.length && opts.keepDropped !== false) try {
      const { data: kept, error } = await supabaseAdmin.from('games').insert(dropped.map(d => ({
        tournament_id: tournamentId, division_id: d.division_id, home_team_id: d.home_team_id, away_team_id: d.away_team_id,
        game_date: d.game_date, game_time: d.game_time, duration_minutes: d.duration_minutes, location: d.location,
        diamond_id: d.diamond_id, venue_facility_id: d.venue_facility_id, schedule_facility_lane_id: d.schedule_facility_lane_id,
        home_placeholder: d.home_placeholder, away_placeholder: d.away_placeholder, home_slot_id: d.home_slot_id ?? null,
        away_slot_id: d.away_slot_id ?? null, notes: d.notes, status: 'cancelled', is_playoff: false,
      }))).select('id, home_team_id, away_team_id, home_slot_id, away_slot_id, game_date, game_time');
      if (error) throw error;
      // Each kept game answers to the dropped game it stands for (matched on its teams and time, never on row order).
      const keyOf = (r: { home_team_id: string | null; away_team_id: string | null; home_slot_id?: string | null; away_slot_id?: string | null; game_date: string | null; game_time: string | null }) =>
        [r.home_team_id, r.away_team_id, r.home_slot_id, r.away_slot_id, r.game_date, String(r.game_time ?? '').slice(0, 5)].join('|');
      const waiting = [...dropped];
      for (const k of kept ?? []) {
        const at = waiting.findIndex(d => keyOf(d) === keyOf(k as Parameters<typeof keyOf>[0]));
        if (at >= 0) beforeById.set(k.id as string, waiting.splice(at, 1)[0]);
      }
    } catch (keepErr) {
      console.error('[games] keeping the dropped round-robin games failed (they are gone, untold):', keepErr);
      void captureError(keepErr, { route: '/api/admin/games', method: 'POST', statusCode: 200 });
    }
    await announceScheduleChanges(org, tournamentId, beforeById);
  } catch (err) {
    console.error('[games] telling the round-robin replace failed (the save stands):', err);
  }
}

function planFeatureForbidden(feature: PlanFeature) {
  return new Response(JSON.stringify({ error: requiresTournamentPlusCopy(feature) }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}

function scoringErrorResponse(error: TournamentScoringError) {
  // A1: the played games a re-score would change travel with the refusal, so the score editor can ask about them.
  const body = error.playedNext ? { error: error.message, playedNext: error.playedNext } : { error: error.message };
  return new Response(JSON.stringify(body), {
    status: error.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET = withObservability(async (req: Request) => {
  const url = new URL(req.url);
  const orgSlug = url.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  // Every game of the event, drafts and notes included. The tournaments area's door; a capability-less coach row or a
  // scorekeeper is refused (sweep 3 finding 3, 2026-11-10).
  if (!canOpenModule(ctx, ctx.org, 'module_tournaments')) return forbidden();

  const tournamentId = url.searchParams.get('tournamentId');
  if (!tournamentId) return new Response(JSON.stringify([]), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const denied = scopeGuard(ctx, tournamentId);
  if (denied) return denied;

  const wrongOrg = await requireTournamentInOrg(ctx, tournamentId);
  if (wrongOrg) return wrongOrg;

  const { data, error } = await supabaseAdmin
    .from('games')
    .select('*')
    .eq('tournament_id', tournamentId)
    .order('game_date', { ascending: true })
    .order('game_time', { ascending: true });

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });

  const games = (data ?? []).map((g: any) => ({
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
    venueFacilityId: g.venue_facility_id ?? null,
    scheduleFacilityLaneId: g.schedule_facility_lane_id ?? null,
    scheduleFacilityLaneLabel: g.schedule_facility_lane_label ?? null,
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
    scoreSubmittedByUserId: g.score_submitted_by_user_id,
    scoreSubmittedByEmail: g.score_submitted_by_email,
    scoreSubmittedAt: g.score_submitted_at,
    scoreSubmissionSource: g.score_submission_source,
    notes: g.notes,
  }));

  return new Response(JSON.stringify(games), { status: 200, headers: { 'Content-Type': 'application/json' } });
}, { route: '/api/admin/games' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  if (!hasCapability(ctx.role, ctx.capabilities, 'manage_schedule_structure')) return forbidden();

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return new Response(JSON.stringify({ error: 'Environment variables missing on server.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(url, key);
    const { action, games, tournamentId, divisionId, gameIds, autoScheduled, replaceGameIds, plan } = await req.json();
    // Club Tier Stage 6a: every game a writer below places on a diamond is checked against the club's other
    // programs after it saves (a rep practice, a house-league game, another of the club's tournaments). Warns
    // only — the tournament's own rule is untouched (S6-03 is Tournament Stage 3's) — and the screens place the
    // line in Tournament Stage 3; until then the response carries it.
    const placedGameIds: string[] = [];

    // Scope check: scoped users may only write to their assigned tournaments
    if (tournamentId) {
      const denied = scopeGuard(ctx, tournamentId);
      if (denied) return denied;
      const wrongOrg = await requireTournamentInOrg(ctx, tournamentId);
      if (wrongOrg) return wrongOrg;
    }

    if (action === 'bulk-save') {
      if (!games || !Array.isArray(games)) {
        return new Response(JSON.stringify({ error: 'Invalid games data' }), { status: 400 });
      }

      // Three-state gate:
      //  • playoff games placed/scheduled BY HAND → 'playoff_manual' (free on all tournament plans)
      //  • playoff games produced by the auto-schedule optimizer → 'playoff_generator' (Plus)
      //  • round-robin games (auto-generator) → 'auto_schedule' (Plus)
      // `autoScheduled` is a client-asserted UI-integrity flag (the optimizer ships
      // to every browser, like the round-robin generator) — it gates the honest
      // default path, not a cryptographic boundary.
      const hasPlayoff = games.some((g: any) => g.isPlayoff);
      const requiredFeature: PlanFeature = hasPlayoff
        ? (autoScheduled === true ? 'playoff_generator' : 'playoff_manual')
        : 'auto_schedule';
      if (!hasPlanFeature(ctx.org.planId, requiredFeature)) {
        return planFeatureForbidden(requiredFeature);
      }

      // Deduplicate tournament checks — all games in a batch typically share one tournament.
      const batchTournamentIds = Array.from(new Set(
        games.map((g: any) => g.tournamentId).filter(Boolean)
      ));
      for (const tid of batchTournamentIds) {
        const denied = scopeGuard(ctx, tid);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, tid);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(tid)) return tournamentLockedResponse();
      }

      // One catalog per tournament in the batch — every row's venue selection resolves
      // against its own tournament's fields, and `location` is derived server-side.
      const venueCatalogs = new Map(await Promise.all(
        batchTournamentIds.map(async (tid): Promise<[string, TournamentVenueCatalog]> =>
          [tid, await loadTournamentVenueCatalog(tid)]),
      ));

      const usesFacilityLanes = games.some((g: any) => g.scheduleFacilityLaneId !== undefined);
      const rows = games.map((g: any) => {
        const row: Record<string, unknown> = {
          tournament_id:    g.tournamentId,
          division_id:     g.divisionId,
          home_team_id:     g.homeTeamId   || null,
          away_team_id:     g.awayTeamId   || null,
          game_date:        g.date,
          game_time:        g.time,
          duration_minutes: typeof g.durationMinutes === 'number' ? g.durationMinutes : null,
          ...resolvedVenueColumns(venueCatalogs.get(g.tournamentId), g),
          status:           g.status       || 'scheduled',
          is_playoff:       g.isPlayoff    || false,
          bracket_id:       g.bracketId    || null,
          bracket_code:     g.bracketCode  || null,
          bracket_label:    g.bracketLabel || null,
          home_placeholder: g.homePlaceholder || null,
          away_placeholder: g.awayPlaceholder || null,
          home_slot_id:     g.homeSlotId   || null,
          away_slot_id:     g.awaySlotId   || null,
          notes:            g.notes        || null,
        };
        if (usesFacilityLanes) {
          // The lane label lives on schedule_facility_lanes (resolved via the id);
          // there is no schedule_facility_lane_label column on games.
          row.schedule_facility_lane_id = g.scheduleFacilityLaneId || null;
        }
        if (g.generatorLocked !== undefined) {
          row.generator_locked = Boolean(g.generatorLocked);
        }
        return row;
      });

      const foreignRef = await gameReferencesRefusal(rows as GameReferenceRow[]);
      if (foreignRef) return foreignReferenceResponse(foreignRef);
      for (const tid of batchTournamentIds) {
        const refused = await overlapRefused(tid as string, rows.filter((r: Record<string, unknown>) => r.tournament_id === tid) as ProposedGameRow[]);
        if (refused) return refused;
      }
      const { data: inserted, error } = await supabase.from('games').insert(rows).select('id');
      if (error) throw error;
      placedGameIds.push(...(inserted ?? []).map(r => r.id as string));

      // P4: playoff games placed → their teams filled from the standings, and "Playoffs are set" if it is now true.
      if (hasPlayoff) {
        for (const tid of batchTournamentIds) {
          const divisionIds = rows
            .filter((r: Record<string, unknown>) => r.tournament_id === tid && r.is_playoff === true)
            .map((r: Record<string, unknown>) => r.division_id as string);
          await fillPlayoffTeamsThenAnnounce(tid as string, divisionIds, ctx.user.id);
        }
      }
    }

    // Manual single (or few) game add — FREE for org members. The Plus value is the
    // auto-generator/optimizer, not manual entry; so unlike `bulk-save` this carries
    // no `auto_schedule`/`playoff_generator` gate. (Client writes can't go direct:
    // the `authenticated` role has no INSERT grant on `games`.)
    else if (action === 'create') {
      if (!games || !Array.isArray(games) || games.length === 0) {
        return new Response(JSON.stringify({ error: 'Invalid game data' }), { status: 400 });
      }
      const batchTournamentIds = Array.from(new Set(games.map((g: any) => g.tournamentId).filter(Boolean)));
      for (const tid of batchTournamentIds) {
        const denied = scopeGuard(ctx, tid);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, tid);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(tid)) return tournamentLockedResponse();
      }
      const createCatalogs = new Map(await Promise.all(
        batchTournamentIds.map(async (tid): Promise<[string, TournamentVenueCatalog]> =>
          [tid, await loadTournamentVenueCatalog(tid)]),
      ));
      const rows = games.map((g: any) => ({
        tournament_id:    g.tournamentId,
        division_id:      g.divisionId,
        home_team_id:     g.homeTeamId || null,
        away_team_id:     g.awayTeamId || null,
        game_date:        g.date || null,
        game_time:        g.time || null,
        duration_minutes: typeof g.durationMinutes === 'number' ? g.durationMinutes : null,
        ...resolvedVenueColumns(createCatalogs.get(g.tournamentId), g),
        status:           g.status || 'scheduled',
        is_playoff:       g.isPlayoff || false,
        bracket_id:       g.bracketId || null,
        bracket_code:     g.bracketCode || null,
        bracket_label:    g.bracketLabel || null,
        home_placeholder: g.homePlaceholder || null,
        away_placeholder: g.awayPlaceholder || null,
        home_slot_id:     g.homeSlotId || null,
        away_slot_id:     g.awaySlotId || null,
        notes:            g.notes || null,
      }));
      const foreignCreateRef = await gameReferencesRefusal(rows);
      if (foreignCreateRef) return foreignReferenceResponse(foreignCreateRef);
      for (const tid of batchTournamentIds) {
        const refused = await overlapRefused(tid as string, rows.filter((r: Record<string, unknown>) => r.tournament_id === tid));
        if (refused) return refused;
      }
      const { data: inserted, error } = await supabase.from('games').insert(rows).select('id');
      if (error) throw error;
      placedGameIds.push(...(inserted ?? []).map(r => r.id as string));
    }

    // Delete a single game (any type) — FREE for org members. Used by the row /
    // bracket-view delete and the cascade-clear delete.
    else if (action === 'delete-game') {
      const ids = sanitizeGameIds(gameIds);
      if (!ids || ids.length === 0) {
        return new Response(JSON.stringify({ error: 'Game IDs are required' }), { status: 400 });
      }
      const { data: rows, error: lookupError } = await supabaseAdmin
        .from('games')
        .select('id, tournament_id, division_id, is_playoff')
        .in('id', ids);
      if (lookupError) throw lookupError;
      // A game with no tournament belongs to no one, so no check below would run for it: it is not found (2026-10-16).
      if ((rows?.length ?? 0) !== ids.length || (rows ?? []).some(r => !r.tournament_id)) {
        return new Response(JSON.stringify({ error: 'One or more games were not found' }), { status: 404 });
      }
      const tournamentIds = Array.from(new Set((rows ?? []).map(r => r.tournament_id).filter(Boolean)));
      for (const id of tournamentIds) {
        const denied = scopeGuard(ctx, id);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, id);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(id)) return tournamentLockedResponse();
      }
      const { error } = await supabase.from('games').delete().in('id', ids);
      if (error) throw error;
      // Deleting the last open pool game ends the round robin (Tournament follow-up A2, owner 2026-12-01): the playoff
      // teams go in from the standings, as a final score would put them. The fill declines while one is still open.
      for (const tid of tournamentIds) {
        const divisionIds = (rows ?? [])
          .filter(r => r.tournament_id === tid && !r.is_playoff && r.division_id)
          .map(r => r.division_id as string);
        if (divisionIds.length > 0) await fillPlayoffTeamsThenAnnounce(tid as string, divisionIds, ctx.user.id);
      }
    }

    // Save a manually-edited bracket as a DIFF — FREE (playoff_manual). Games with a
    // sourceGameId are UPDATED in place (preserving status + scores of played games);
    // games without are INSERTED; existing division playoff games absent from the
    // submission are DELETED only if still replaceable (scheduled + not generator-locked),
    // so a completed/locked game is never silently dropped.
    else if (action === 'save-bracket' && divisionId) {
      if (!games || !Array.isArray(games)) {
        return new Response(JSON.stringify({ error: 'Invalid games data' }), { status: 400 });
      }
      if (!hasPlanFeature(ctx.org.planId, 'playoff_manual')) {
        return planFeatureForbidden('playoff_manual');
      }
      const { data: divRow } = await supabaseAdmin.from('divisions').select('tournament_id').eq('id', divisionId).single();
      if (!divRow) return new Response(JSON.stringify({ error: 'Division not found' }), { status: 404 });
      const denied = scopeGuard(ctx, divRow.tournament_id);
      if (denied) return denied;
      const wrongOrg = await requireTournamentInOrg(ctx, divRow.tournament_id);
      if (wrongOrg) return wrongOrg;
      if (await isTournamentLocked(divRow.tournament_id)) return tournamentLockedResponse();

      const { data: existing, error: exErr } = await supabaseAdmin
        .from('games').select('*').eq('division_id', divisionId).eq('is_playoff', true);
      if (exErr) throw exErr;
      const existingById = new Map((existing ?? []).map(e => [e.id, e]));
      const submittedIds = new Set(games.map((g: any) => g.sourceGameId).filter(Boolean));
      // F72: each game this save updates, as it stood BEFORE the save (the rows were just read in full) — the
      // "before" half of the change it records once the batch has committed.
      const bracketBefore = new Map<string, ScheduleSnapshotRow>();

      const bracketCatalog = await loadTournamentVenueCatalog(divRow.tournament_id);
      // Resolve EVERY game's venue selection before the first write. The loop below updates
      // rows as it goes, so a resolver refusal mid-list would otherwise leave the bracket
      // half-saved behind a 400 that reads like nothing happened.
      const resolvedVenueByIndex = (games as any[]).map(g => resolvedVenueColumns(bracketCatalog, g));
      // A new game's teams must be this tournament's, checked before the loop's first write (an edited game keeps its
      // stored teams; `common` never carries one).
      const foreignBracketRef = await gameReferencesRefusal((games as any[]).filter(g => !g.sourceGameId).map(g => ({
        tournament_id: divRow.tournament_id, home_team_id: g.homeTeamId || null, away_team_id: g.awayTeamId || null,
      })));
      if (foreignBracketRef) return foreignReferenceResponse(foreignBracketRef);
      // The games this save drops (still removable: scheduled or cancelled, never kept) free their diamonds.
      const removableIds = (existing ?? [])
        .filter(e => !submittedIds.has(e.id) && (e.status === 'scheduled' || e.status === 'cancelled') && !e.generator_locked)
        .map(e => e.id);
      const refusedBracket = await overlapRefused(divRow.tournament_id, (games as any[]).map((g, gi): ProposedGameRow => ({
        id: g.sourceGameId || null,
        division_id: divisionId,
        game_date: g.date || null,
        game_time: g.time || null,
        ...resolvedVenueByIndex[gi],
        is_playoff: true,
        bracket_id: g.bracketId || null,
        bracket_code: g.bracketCode || null,
        home_placeholder: g.homePlaceholder || null,
        away_placeholder: g.awayPlaceholder || null,
        ...(g.sourceGameId ? {} : { status: 'scheduled', duration_minutes: typeof g.durationMinutes === 'number' ? g.durationMinutes : null }),
      })), removableIds, 'pair');
      if (refusedBracket) return refusedBracket;
      const inserts: Record<string, unknown>[] = [];
      for (const [gi, g] of (games as any[]).entries()) {
        // Schedule + structure fields, shared by update + insert. Team ids and
        // duration are NOT in `common`: a played game's resolved teams + scores
        // must be preserved, and per-game duration (e.g. a longer final) isn't
        // canvas-editable so it must not be clobbered on existing games.
        const common: Record<string, unknown> = {
          game_date:        g.date || null,
          game_time:        g.time || null,
          ...resolvedVenueByIndex[gi],
          bracket_id:       g.bracketId || null,
          bracket_code:     g.bracketCode || null,
          bracket_label:    g.bracketLabel || null,
          round_label:      g.roundLabel ? String(g.roundLabel).slice(0, 60) : null,
          home_placeholder: g.homePlaceholder || null,
          away_placeholder: g.awayPlaceholder || null,
        };
        if (g.sourceGameId) {
          // A sourceGameId that no longer exists (deleted/raced, or wrong division)
          // would silently become a phantom insert — reject instead.
          const existingRow = existingById.get(g.sourceGameId);
          if (!existingRow) {
            return new Response(JSON.stringify({ error: 'A game being edited no longer exists. Reload and try again.' }), { status: 409 });
          }
          // Re-wiring a SCHEDULED game (placeholder changed) must clear the old
          // resolved team id, or the bracket would show the stale team until the new
          // feeder completes. Played games keep their teams (handled by not nulling
          // when status !== 'scheduled').
          if (existingRow.status === 'scheduled') {
            if ((existingRow.home_placeholder || null) !== (g.homePlaceholder || null)) common.home_team_id = null;
            if ((existingRow.away_placeholder || null) !== (g.awayPlaceholder || null)) common.away_team_id = null;
          }
          bracketBefore.set(g.sourceGameId, existingRow as ScheduleSnapshotRow);
          const { error } = await supabase.from('games').update(common).eq('id', g.sourceGameId);
          if (error) throw error;
          placedGameIds.push(g.sourceGameId);
        } else {
          inserts.push({
            ...common,
            tournament_id:    divRow.tournament_id,
            division_id:      divisionId,
            home_team_id:     g.homeTeamId || null,
            away_team_id:     g.awayTeamId || null,
            duration_minutes: typeof g.durationMinutes === 'number' ? g.durationMinutes : null,
            is_playoff:       true,
            status:           'scheduled',
          });
        }
      }
      if (inserts.length) {
        const { data: inserted, error } = await supabase.from('games').insert(inserts).select('id');
        if (error) throw error;
        placedGameIds.push(...(inserted ?? []).map(r => r.id as string));
      }
      // Remove games dropped from the canvas — only if still removable (scheduled or
      // cancelled, never generator-locked). A scored game (submitted/completed) is
      // never silently deleted.
      if (removableIds.length) {
        const { error } = await supabase.from('games').delete().in('id', removableIds);
        if (error) throw error;
      }
      // F72 (Stage 3 defects pass): the editor rewrites existing games' day, time and field, and used to tell
      // nobody. Record the batch's changes the way a single-game move does — one call; the recorder's publish gate
      // keeps an unpublished division silent, its quiet window drops a game moved and moved back, and a restructured
      // matchup (a re-wired placeholder) stays silent. Never fails the save.
      await announceScheduleChanges(ctx.org, divRow.tournament_id, bracketBefore);
      // P4: the teams the standings decide, and "Playoffs are set" once it is true (never on a save as such).
      await fillPlayoffTeamsThenAnnounce(divRow.tournament_id, [divisionId], ctx.user.id);
    }

    // F70 + P1 (Tournament admin redesign, Stage 3 defects pass): the round-robin generator's save, as ONE
    // transaction (`replace_division_round_robin_games`, mig 320) — the draft's new games, and the removal of the
    // division's games still to play that they replace. It used to be two requests: `delete-division-games` (which
    // took played games and their scores too) and then `bulk-save`; a failure between them lost the division's
    // games. The function refuses the whole save if a replaced game was scored, kept or removed since the draft
    // was made, and every failure reply says nothing was saved — because nothing was.
    else if (action === 'replace-division-round-robin' && divisionId) {
      if (!games || !Array.isArray(games)) {
        return new Response(JSON.stringify({ error: 'Invalid games data' }), { status: 400 });
      }
      if (games.some((g: any) => g?.isPlayoff)) {
        return new Response(JSON.stringify({ error: 'Invalid games data' }), { status: 400 });
      }
      const replaceIds = sanitizeGameIds(replaceGameIds ?? []);
      // A non-uuid would reach the function's uuid[] and fail as a server error rather than a refusal.
      if (!replaceIds || !replaceIds.every(isUuid)) {
        return new Response(JSON.stringify({ error: 'Game IDs are required' }), { status: 400 });
      }
      if (!hasPlanFeature(ctx.org.planId, 'auto_schedule')) {
        return planFeatureForbidden('auto_schedule');
      }
      const { data: divRow } = await supabaseAdmin.from('divisions').select('tournament_id').eq('id', divisionId).single();
      if (!divRow) return new Response(JSON.stringify({ error: 'Division not found' }), { status: 404 });
      if (tournamentId && divRow.tournament_id !== tournamentId) {
        return new Response(JSON.stringify({ error: 'Division must belong to the selected tournament' }), { status: 400 });
      }
      const denied = scopeGuard(ctx, divRow.tournament_id);
      if (denied) return denied;
      const wrongOrg = await requireTournamentInOrg(ctx, divRow.tournament_id);
      if (wrongOrg) return wrongOrg;
      if (await isTournamentLocked(divRow.tournament_id)) return tournamentLockedResponse();

      // Venue references and the derived `location` resolve against the tournament's own catalog, exactly as
      // `bulk-save` does; the division and tournament are stamped by the function, never taken from the client.
      const catalog = await loadTournamentVenueCatalog(divRow.tournament_id);
      const rows = (games as any[]).map(g => ({
        home_team_id:              g.homeTeamId || null,
        away_team_id:              g.awayTeamId || null,
        game_date:                 g.date || null,
        game_time:                 g.time || null,
        duration_minutes:          Number.isInteger(g.durationMinutes) && g.durationMinutes > 0 ? g.durationMinutes : null,
        ...resolvedVenueColumns(catalog, g),
        schedule_facility_lane_id: g.scheduleFacilityLaneId || null,
        home_placeholder:          g.homePlaceholder || null,
        away_placeholder:          g.awayPlaceholder || null,
        home_slot_id:              g.homeSlotId || null,
        away_slot_id:              g.awaySlotId || null,
        notes:                     g.notes || null,
        ...(g.generatorLocked !== undefined ? { generator_locked: Boolean(g.generatorLocked) } : {}),
      }));

      const refusedDraft = await overlapRefused(
        divRow.tournament_id,
        rows.map(r => ({ ...r, division_id: divisionId, status: 'scheduled', is_playoff: false })),
        replaceIds,
        'pool-draft',
      );
      if (refusedDraft) return refusedDraft;
      // The replace is TOLD (Stage 3 Part 5, owner 2026-10-09): what it replaces is read BEFORE it goes.
      const [replacedRows, { data: divisionShown }] = await Promise.all([
        readReplaced(divRow.tournament_id, divisionId, replaceIds),
        supabaseAdmin.from('divisions').select('schedule_visibility').eq('id', divisionId).maybeSingle(),
      ]);
      const { data: result, error: rpcError } = await supabase.rpc('replace_division_round_robin_games', {
        p_division_id: divisionId,
        p_replace_ids: replaceIds,
        p_games: rows,
      });
      if (rpcError) {
        console.error('[games] replace-division-round-robin failed:', rpcError);
        void captureError(rpcError, { ctx, route: '/api/admin/games', method: 'POST', statusCode: 500 });
      }
      const reply = draftReplaceReply(result, rpcError, {
        scheduleChanged: DRAFT_SAVE_FAILED.scheduleChanged,
        other: DRAFT_SAVE_FAILED.other,
        divisionNotFound: 'Division not found',
        invalid: 'Invalid games data',
      });
      if (reply.status !== 200) {
        return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'Content-Type': 'application/json' } });
      }
      if ('inserted' in reply.body) {
        placedGameIds.push(...reply.body.inserted);
        await tellTheReplace(ctx.org, divRow.tournament_id, replacedRows, reply.body.inserted, divisionShown?.schedule_visibility === 'published');
        // A pairing the new draft drops is kept as a CANCELLED game, which settles it (A2): a draft that leaves only
        // played and dropped games ends the round robin, and the playoff teams go in.
        await fillPlayoffTeamsThenAnnounce(divRow.tournament_id, [divisionId], ctx.user.id);
      }
    }

    // The Playoff generator's save (Stage 3 addendum — A63, A68, F101; mig 327's `replace_division_playoff_games`): ONE
    // transaction — the draft's games, the removal of the division's playoff games still to play that they replace, and
    // the division's playoff PLAN (who advances, the format) that its standings and Playoffs page read. A played game is
    // never in reach, and a bracket with one keeps its shape. It used to be `delete-playoff-games` (or the whole
    // division's playoff games, scores included) and then `bulk-save`; a failure between them lost the bracket. Every
    // failure reply says nothing was saved — because nothing was.
    else if (action === 'replace-division-playoffs' && divisionId) {
      if (!games || !Array.isArray(games)) {
        return new Response(JSON.stringify({ error: 'Invalid games data' }), { status: 400 });
      }
      const replaceIds = sanitizeGameIds(replaceGameIds ?? []);
      if (!replaceIds || !replaceIds.every(isUuid)) {
        return new Response(JSON.stringify({ error: 'Game IDs are required' }), { status: 400 });
      }
      if (plan != null && (typeof plan !== 'object' || Array.isArray(plan))) {
        return new Response(JSON.stringify({ error: 'Invalid playoff plan' }), { status: 400 });
      }
      if (!hasPlanFeature(ctx.org.planId, 'playoff_generator')) {
        return planFeatureForbidden('playoff_generator');
      }
      const { data: divRow } = await supabaseAdmin.from('divisions').select('tournament_id, schedule_visibility').eq('id', divisionId).single();
      if (!divRow) return new Response(JSON.stringify({ error: 'Division not found' }), { status: 404 });
      if (tournamentId && divRow.tournament_id !== tournamentId) {
        return new Response(JSON.stringify({ error: 'Division must belong to the selected tournament' }), { status: 400 });
      }
      const denied = scopeGuard(ctx, divRow.tournament_id);
      if (denied) return denied;
      const wrongOrg = await requireTournamentInOrg(ctx, divRow.tournament_id);
      if (wrongOrg) return wrongOrg;
      if (await isTournamentLocked(divRow.tournament_id)) return tournamentLockedResponse();

      const catalog = await loadTournamentVenueCatalog(divRow.tournament_id);
      const idOrNull = (v: unknown) => (typeof v === 'string' && isUuid(v) ? v : null);
      const rows = (games as any[]).map(g => ({
        home_team_id:              idOrNull(g.homeTeamId),
        away_team_id:              idOrNull(g.awayTeamId),
        game_date:                 g.date || null,
        game_time:                 g.time || null,
        duration_minutes:          Number.isInteger(g.durationMinutes) && g.durationMinutes > 0 ? g.durationMinutes : null,
        ...resolvedVenueColumns(catalog, g),
        schedule_facility_lane_id: idOrNull(g.scheduleFacilityLaneId),
        home_placeholder:          g.homePlaceholder || null,
        away_placeholder:          g.awayPlaceholder || null,
        bracket_id:                idOrNull(g.bracketId),
        bracket_code:              g.bracketCode || null,
        bracket_label:             g.bracketLabel || null,
        round_label:               g.roundLabel ? String(g.roundLabel).slice(0, 60) : null,
        notes:                     g.notes || null,
      }));
      const refusedDraft = await overlapRefused(
        divRow.tournament_id,
        rows.map(r => ({ ...r, division_id: divisionId, status: 'scheduled', is_playoff: true })),
        replaceIds,
        'playoff-draft',
      );
      if (refusedDraft) return refusedDraft;
      // What it replaces, read before it goes — a re-placed game whose teams are known is told as a move.
      const replacedRows = await readReplaced(divRow.tournament_id, divisionId, replaceIds);
      const { data: result, error: rpcError } = await supabase.rpc('replace_division_playoff_games', {
        p_division_id: divisionId,
        p_replace_ids: replaceIds,
        p_games: rows,
        p_plan: plan == null ? null : pickPlayoffPlan(plan),
      });
      if (rpcError) {
        console.error('[games] replace-division-playoffs failed:', rpcError);
        void captureError(rpcError, { ctx, route: '/api/admin/games', method: 'POST', statusCode: 500 });
      }
      const reply = draftReplaceReply(result, rpcError, {
        scheduleChanged: DRAFT_SAVE_FAILED.scheduleChanged,
        shapeHeld: DRAFT_SAVE_FAILED.shapeHeld,
        other: DRAFT_SAVE_FAILED.other,
        divisionNotFound: 'Division not found',
        invalid: 'Invalid games data',
      });
      if (reply.status !== 200) {
        return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'Content-Type': 'application/json' } });
      }
      if ('inserted' in reply.body) {
        placedGameIds.push(...reply.body.inserted);
        // The teams first (a replace after the round robin, or a re-placed game), then the moves told, then the moment.
        await fillPlayoffTeams(divRow.tournament_id, [divisionId]);
        await tellTheReplace(ctx.org, divRow.tournament_id, replacedRows,
          reply.body.inserted, divRow.schedule_visibility === 'published', { keepDropped: false });
        await announcePlayoffsSetIfReady(divisionId, ctx.user.id);
      }
    }

    else if (action === 'delete-division-games' && divisionId) {
      // Look up the division's tournament to scope-check before deleting
      const { data: ag } = await supabaseAdmin
        .from('divisions')
        .select('tournament_id')
        .eq('id', divisionId)
        .single();

      if (ag) {
        const denied = scopeGuard(ctx, ag.tournament_id);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, ag.tournament_id);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(ag.tournament_id)) return tournamentLockedResponse();
      }

      if (!hasPlanFeature(ctx.org.planId, 'auto_schedule')) {
        return planFeatureForbidden('auto_schedule');
      }

      const { error } = await applyDivisionRoundRobinDeleteScope(supabase.from('games').delete(), divisionId);
      if (error) throw error;
    }

    else if (action === 'delete-games') {
      const ids = sanitizeGameIds(gameIds);
      if (!ids) {
        return new Response(JSON.stringify({ error: 'Game IDs are required' }), { status: 400 });
      }

      if (ids.length === 0) {
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (!hasPlanFeature(ctx.org.planId, 'auto_schedule')) {
        return planFeatureForbidden('auto_schedule');
      }

      const { data: rows, error: lookupError } = await supabaseAdmin
        .from('games')
        .select('*')
        .in('id', ids);

      if (lookupError) throw lookupError;
      // A game with no tournament belongs to no one, so no check below would run for it: it is not found (2026-10-16).
      if ((rows?.length ?? 0) !== ids.length || (rows ?? []).some(row => !row.tournament_id)) {
        return new Response(JSON.stringify({ error: 'One or more games were not found' }), { status: 404 });
      }

      const validationError = validateReplaceableRoundRobinRows(rows ?? []);
      if (validationError) {
        return new Response(JSON.stringify({ error: validationError }), { status: 400 });
      }

      if (tournamentId && (rows ?? []).some(row => row.tournament_id !== tournamentId)) {
        return new Response(JSON.stringify({ error: 'Game IDs must belong to the selected tournament' }), { status: 400 });
      }

      const tournamentIds = Array.from(new Set((rows ?? []).map(row => row.tournament_id).filter(Boolean)));
      for (const id of tournamentIds) {
        const denied = scopeGuard(ctx, id);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, id);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(id)) return tournamentLockedResponse();
      }

      const { error } = await supabase.from('games').delete().in('id', ids);
      if (error) throw error;
    }

    else if (action === 'delete-division-playoff-games' && divisionId) {
      const { data: ag } = await supabaseAdmin
        .from('divisions')
        .select('tournament_id')
        .eq('id', divisionId)
        .single();

      if (ag) {
        const denied = scopeGuard(ctx, ag.tournament_id);
        if (denied) return denied;
        const wrongOrg = await requireTournamentInOrg(ctx, ag.tournament_id);
        if (wrongOrg) return wrongOrg;
        if (await isTournamentLocked(ag.tournament_id)) return tournamentLockedResponse();
      }

      if (!hasPlanFeature(ctx.org.planId, 'playoff_manual')) {
        return planFeatureForbidden('playoff_manual');
      }

      const { error } = await supabase.from('games').delete().eq('division_id', divisionId).eq('is_playoff', true);
      if (error) throw error;
    }

    else if (action === 'delete-tournament-games' && tournamentId) {
      // Clears the entire schedule for a tournament. Used when switching the
      // tournament format (round robin ↔ bracket-only). Scope + org are already
      // checked above; only allowed while the tournament is in Draft.
      if (await isTournamentLocked(tournamentId)) return tournamentLockedResponse();

      const { data: trow, error: statusErr } = await supabaseAdmin
        .from('tournaments')
        .select('status')
        .eq('id', tournamentId)
        .single();
      if (statusErr) throw statusErr;
      if (trow?.status !== 'draft') {
        return new Response(JSON.stringify({ error: 'The schedule can only be cleared while the tournament is in Draft.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const { error } = await supabase.from('games').delete().eq('tournament_id', tournamentId);
      if (error) throw error;
    }

    const crossProgram = await clashReportForTournamentGames(ctx.org, placedGameIds);
    return new Response(JSON.stringify({ success: true, crossProgram }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    if (err instanceof VenueSelectionError) return venueSelectionErrorResponse(err);
    console.error('Admin Games API Error:', err);
    void captureError(err, { ctx, route: '/api/admin/games', method: 'POST', statusCode: 500 });
    return new Response(JSON.stringify({ error: err.message || 'Unknown server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}, { route: '/api/admin/games' });

export const PATCH = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return new Response(JSON.stringify({ error: 'Environment variables missing on server.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(url, key);
    const body = await req.json();
    const { action, id } = body;

    // No volunteer job on a plan without volunteers (the free tournament tier, R7, B2): a volunteer's score, forfeit or
    // revert is refused here as at the scorekeeper's own route. The host, admins and staff are unaffected (M3).
    if (volunteerShut(ctx.org.planId, ctx.role)) {
      return new Response(JSON.stringify({ error: INVITE_REFUSALS.hidden }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }

    // ── bulk-reschedule ──────────────────────────────────────────────────────
    // "Shift the day" (Rain-Delay Day-of Ops, Feature B): move and/or cancel a set of
    // still-scheduled games in ONE atomic operation. No single `id` — scoped by tournament,
    // so it runs BEFORE the per-game `id` guard below.
    if (action === 'bulk-reschedule') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'update_schedule')) return forbidden();
      // Plan gate: the bulk day-shift is a Tournament Plus automation (2026-07-07 decision), same tier
      // as the generators. Free orgs keep manual single-game edits + the free pinned rain-delay banner.
      if (!hasPlanFeature(ctx.org.planId, 'bulk_reschedule')) return planFeatureForbidden('bulk_reschedule');

      const bulkTournamentId: string | undefined = body.tournamentId;
      if (!bulkTournamentId) {
        return new Response(JSON.stringify({ error: 'tournamentId required' }), {
          status: 400, headers: { 'Content-Type': 'application/json' },
        });
      }
      const bulkDenied = scopeGuard(ctx, bulkTournamentId);
      if (bulkDenied) return bulkDenied;
      const bulkWrongOrg = await requireTournamentInOrg(ctx, bulkTournamentId);
      if (bulkWrongOrg) return bulkWrongOrg;
      if (await isTournamentLocked(bulkTournamentId)) return tournamentLockedResponse();

      const shiftMinutes = Number.isFinite(Number(body.shiftMinutes)) ? Math.trunc(Number(body.shiftMinutes)) : 0;
      const shiftIds: string[] = Array.isArray(body.shiftIds)
        ? body.shiftIds.filter((x: unknown): x is string => typeof x === 'string') : [];
      const cancelIds: string[] = Array.isArray(body.cancelIds)
        ? body.cancelIds.filter((x: unknown): x is string => typeof x === 'string') : [];

      if (shiftIds.length === 0 && cancelIds.length === 0) {
        return new Response(JSON.stringify({ error: 'Select at least one game to shift or cancel.' }), {
          status: 400, headers: { 'Content-Type': 'application/json' },
        });
      }
      // v1 is forward-only (rain delay). Reject non-positive or absurd offsets when shifting.
      if (shiftIds.length > 0) {
        if (shiftMinutes <= 0) {
          return new Response(JSON.stringify({ error: 'Choose how far to push the games (a positive number of minutes).' }), {
            status: 400, headers: { 'Content-Type': 'application/json' },
          });
        }
        if (shiftMinutes > 1440) {
          return new Response(JSON.stringify({ error: 'A bulk shift can move games at most 24 hours. For a bigger change, reschedule the games directly.' }), {
            status: 400, headers: { 'Content-Type': 'application/json' },
          });
        }
      }

      const { data: gameRows, error: loadErr } = await supabaseAdmin
        .from('games')
        .select('id, status, game_date, game_time, location, is_playoff, bracket_code, home_placeholder, away_placeholder, home_team_id, away_team_id, division_id')
        .eq('tournament_id', bulkTournamentId);
      if (loadErr) throw loadErr;

      const allGames = (gameRows ?? []).map((g: any) => ({
        id: g.id,
        status: g.status,
        date: g.game_date,
        time: g.game_time,
        isPlayoff: g.is_playoff,
        bracketCode: g.bracket_code,
        homePlaceholder: g.home_placeholder,
        awayPlaceholder: g.away_placeholder,
        homeTeamId: g.home_team_id,
        awayTeamId: g.away_team_id,
        location: (g.location ?? null) as string | null,
      }));

      // A shift that NEWLY puts a game before one it waits for is refused by the one game-order rule, inside
      // `overlapRefused` below (Stage 9: scoped by division and bracket, judged on the earlier game's end).
      const plan = planBulkReschedule(allGames, { shiftMinutes, shiftIds, cancelIds });

      if (plan.shifts.length === 0 && plan.cancelIds.length === 0) {
        return new Response(JSON.stringify({
          error: 'None of the selected games could be changed — they may have already been played.',
          skipped: plan.skipped,
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }

      const refusedShift = await overlapRefused(bulkTournamentId, [
        ...plan.shifts.map((sh): ProposedGameRow => ({ id: sh.id, game_date: sh.to.date, game_time: sh.to.time })),
        ...plan.cancelIds.map((cid): ProposedGameRow => ({ id: cid, status: 'cancelled' })),
      ], undefined, 'rain-delay');
      if (refusedShift) return refusedShift;
      const { data: result, error: rpcErr } = await supabaseAdmin.rpc('bulk_reschedule_games', {
        p_tournament_id: bulkTournamentId,
        p_shifts: plan.shifts.map((s) => ({ id: s.id, game_date: s.to.date, game_time: s.to.time })),
        p_cancel_ids: plan.cancelIds,
      });
      if (rpcErr) throw rpcErr;

      const rpcResult = (result ?? null) as { shifted?: number; cancelled?: number } | null;
      const shifted = typeof rpcResult?.shifted === 'number' ? rpcResult.shifted : plan.shifts.length;
      const cancelled = typeof rpcResult?.cancelled === 'number' ? rpcResult.cancelled : plan.cancelIds.length;

      // Bring game-day reminder emails in line with the new times (owner decision: recompute &
      // reschedule, not just warn). AWAITED (Amplify has no waitUntil) and isolated — a reminder hiccup must never
      // affect the shift that already succeeded. Scoped to the teams whose games moved/cancelled.
      const changedGameIds = new Set<string>([...plan.shifts.map((s) => s.id), ...plan.cancelIds]);
      const affectedTeamIds = Array.from(new Set(
        allGames
          .filter((g) => changedGameIds.has(g.id))
          .flatMap((g) => [g.homeTeamId, g.awayTeamId])
          .filter((tid): tid is string => typeof tid === 'string' && tid.length > 0),
      ));
      // (The re-sync itself runs after the schedule-change notices below are queued: those are the shift's real news.)

      // B2.3 — queue the same per-team schedule-change notices the single-game path raises, so a
      // shift the organizer never announces still reaches the teams. The ids go back to the
      // caller: if they DO complete the announce step, those notices stand down (their words
      // win) and a rain delay stays one buzz instead of two.
      // Compose from the COMMITTED state, not the planned one. The reschedule RPC guards each
      // row on `status = 'scheduled'`, so a game scored by a volunteer between the plan and the
      // write is silently skipped — announcing the planned time would tell a team a game moved
      // when the database says it never did.
      const { data: settledRows } = await supabaseAdmin
        .from('games')
        .select('id, game_date, game_time, status, division_id, home_team_id, away_team_id')
        .in('id', Array.from(changedGameIds));
      const settled = new Map(
        ((settledRows ?? []) as Array<{
          id: string; game_date: string | null; game_time: string | null; status: string | null;
          division_id: string | null; home_team_id: string | null; away_team_id: string | null;
        }>).map((g) => [g.id, g]),
      );

      const { noticeIds } = await recordGameScheduleChanges({
        orgId: ctx.org.id,
        tournamentId: bulkTournamentId,
        // Reserve the organizer's announce window. Without it the urgent lane can fire during a
        // same-day rain delay before they finish composing, and a follower gets two messages
        // about one delay — the automatic notice AND the organizer's own.
        holdMinutes: ORGANIZER_ANNOUNCE_HOLD_MINUTES,
        changes: allGames
          .filter((g) => changedGameIds.has(g.id))
          .flatMap((g) => {
            const now = settled.get(g.id);
            if (!now) return [];
            // The game's REAL place on both sides: a shift never moves it, and the quiet window's collapse needs the
            // true "was" to see a rain delay undone inside it as no news (Stage 3 Part 6 — it read null, so an Undo
            // would have been told as a move).
            const before: GameScheduleSnapshot = {
              date: g.date, time: g.time, location: g.location, status: g.status,
            };
            return [{
              gameId: g.id,
              divisionId: now.division_id,
              homeTeamId: now.home_team_id,
              awayTeamId: now.away_team_id,
              before,
              after: {
                date: now.game_date,
                time: now.game_time,
                // Untouched by a bulk shift: the same value on both sides (a shift is a time change, never a venue change).
                location: g.location,
                status: now.status,
              },
            }];
          }),
      });

      // Game-day reminders follow the new times, AFTER the notices above are queued: a slow mail service (a rain delay can
      // touch most teams) must never cost the teams their schedule-change notice. Awaited (Amplify has no waitUntil).
      await syncGameDayRemindersAfterReschedule({
        orgId: ctx.org.id,
        orgContactEmail: ctx.org.contactEmail ?? null,
        tournamentId: bulkTournamentId,
        affectedTeamIds,
        org: ctx.org,
      }).catch((e) => console.error('[games] game-day reminder re-sync failed (non-fatal):', e));

      // The shift runs in the database (`bulk_reschedule_games`), so the cross-program check runs after it, on
      // the games it actually moved (Club Tier Stage 6a): its summary can count what landed on a club booking.
      const movedIds = [...settled.values()].filter(g => g.status === 'scheduled' && plan.shifts.some(sh => sh.id === g.id)).map(g => g.id);
      const crossProgram = await clashReportForTournamentGames(ctx.org, movedIds);

      // A rain delay that cancelled a division's last open pool game ends its round robin (A2, owner 2026-12-01): the
      // playoff teams go in. The cancel notices above are HELD for the organizer's announce step, so "Playoffs are set"
      // can reach followers first (review 2026-12-01, accepted). Read from the committed rows (a game scored between the
      // plan and the write was skipped).
      if (cancelled > 0) {
        const poolById = new Map((gameRows ?? []).filter((g: any) => !g.is_playoff).map((g: any) => [g.id as string, g.division_id as string | null]));
        const endedDivisionIds = [...settled.values()]
          .filter(g => g.status === 'cancelled' && plan.cancelIds.includes(g.id) && poolById.get(g.id))
          .map(g => poolById.get(g.id) as string);
        if (endedDivisionIds.length > 0) await fillPlayoffTeamsThenAnnounce(bulkTournamentId, endedDivisionIds, ctx.user.id);
      }

      return new Response(JSON.stringify({
        ok: true,
        shifted,
        cancelled,
        shiftMinutes,
        shifts: plan.shifts,
        skipped: plan.skipped,
        noticeIds,
        crossProgram,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    // ── bulk-restore (Stage 3 Part 6, A42): the rain delay's Undo ───────────────────────────────────
    // Puts a batch back where the client's own record says it was: each moved game to its day and time, each
    // cancelled game back on. The client is trusted for the VALUES (its record of the batch it just applied) and never
    // for the SCOPE: every id is re-read in this tournament; a game moved back must still be to play, a game put back on
    // must still be cancelled. The overlap rule holds as on every writer (A37). Recorded like any change: inside the
    // alerts' quiet window a move and its Undo collapse to nothing (lib/schedule-change-classify.ts, collapseNotices).
    if (action === 'bulk-restore') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'update_schedule')) return forbidden();
      if (!hasPlanFeature(ctx.org.planId, 'bulk_reschedule')) return planFeatureForbidden('bulk_reschedule');
      const restoreTournamentId: string | undefined = body.tournamentId;
      if (!restoreTournamentId) {
        return new Response(JSON.stringify({ error: 'tournamentId required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      const restoreDenied = scopeGuard(ctx, restoreTournamentId);
      if (restoreDenied) return restoreDenied;
      const restoreWrongOrg = await requireTournamentInOrg(ctx, restoreTournamentId);
      if (restoreWrongOrg) return restoreWrongOrg;
      if (await isTournamentLocked(restoreTournamentId)) return tournamentLockedResponse();

      // Each game goes back to `date`/`time`, and only if it is still `at` the place the rain delay left it.
      const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
      const isClock = (v: unknown) => typeof v === 'string' && /^\d{2}:\d{2}/.test(v);
      const restores = (Array.isArray(body.restores) ? body.restores : [])
        .filter((r: any) => typeof r?.id === 'string' && isDay(r?.date) && isClock(r?.time) && isDay(r?.at?.date) && isClock(r?.at?.time))
        .map((r: any) => ({ id: r.id as string, date: r.date as string, time: (r.time as string).slice(0, 5), at: { date: r.at.date as string, time: (r.at.time as string).slice(0, 5) } }));
      const reinstateIds: string[] = Array.isArray(body.reinstateIds)
        ? body.reinstateIds.filter((x: unknown): x is string => typeof x === 'string') : [];
      if (restores.length === 0 && reinstateIds.length === 0) {
        return new Response(JSON.stringify({ error: 'Nothing to put back.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      // A day's games, never a flood: the rain delay itself moves one day.
      if (restores.length + reinstateIds.length > 1000) {
        return new Response(JSON.stringify({ error: 'Too many games to put back at once.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      const ids = [...new Set([...restores.map((r: { id: string }) => r.id), ...reinstateIds])];
      const { data: beforeRows, error: beforeErr } = await supabaseAdmin
        .from('games').select(`id, ${SCHEDULE_SNAPSHOT_COLUMNS}`).eq('tournament_id', restoreTournamentId).in('id', ids);
      if (beforeErr) throw beforeErr;
      const beforeById = new Map(((beforeRows ?? []) as Array<ScheduleSnapshotRow & { id: string }>).map(r => [r.id, r]));
      // All or nothing, as the rain delay was: a game moved, played or cancelled since (a second admin, a stale Undo)
      // refuses the whole Undo rather than putting back part of the day.
      const stillDelayed = (r: { id: string; at: { date: string; time: string } }) => {
        const row = beforeById.get(r.id);
        return row?.status === 'scheduled' && row.game_date === r.at.date && String(row.game_time ?? '').slice(0, 5) === r.at.time;
      };
      const movable = restores.filter(stillDelayed);
      const back = reinstateIds.filter(rid => beforeById.get(rid)?.status === 'cancelled');
      if (movable.length !== restores.length || back.length !== reinstateIds.length) {
        return new Response(JSON.stringify({ error: 'Those games have changed since — nothing was put back.' }), { status: 409, headers: { 'Content-Type': 'application/json' } });
      }
      const refusedRestore = await overlapRefused(restoreTournamentId, [
        ...movable.map((r: { id: string; date: string; time: string }): ProposedGameRow => ({ id: r.id, game_date: r.date, game_time: r.time })),
        ...back.map((rid): ProposedGameRow => ({ id: rid, status: 'scheduled' })),
      ], undefined, 'pair');
      if (refusedRestore) return refusedRestore;
      if (movable.length) {
        const { error: rpcErr } = await supabaseAdmin.rpc('bulk_reschedule_games', {
          p_tournament_id: restoreTournamentId,
          p_shifts: movable.map((r: { id: string; date: string; time: string }) => ({ id: r.id, game_date: r.date, game_time: r.time })),
          p_cancel_ids: [],
        });
        if (rpcErr) throw rpcErr;
      }
      const tell = (gids: Iterable<string>) => {
        const told = new Set(gids);
        return announceScheduleChanges(ctx.org, restoreTournamentId, new Map([...beforeById].filter(([gid]) => told.has(gid))));
      };
      if (back.length) {
        const { error: backErr } = await supabaseAdmin.from('games').update({ status: 'scheduled' })
          .in('id', back).eq('tournament_id', restoreTournamentId).eq('status', 'cancelled');
        // The times already went back: those are told even when the un-cancel fails.
        if (backErr) { await tell(movable.map((r: { id: string }) => r.id)); throw backErr; }
      }
      // The same telling as every writer; game-day reminders follow the times put back.
      const restoredIds = new Set<string>([...movable.map((r: { id: string }) => r.id), ...back]);
      await tell(restoredIds);
      const crossProgram = await clashReportForTournamentGames(ctx.org, [...restoredIds]);
      return new Response(JSON.stringify({ ok: true, restored: movable.length, reinstated: back.length, crossProgram }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!id) {
      return new Response(JSON.stringify({ error: 'Game id required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const gameRow = await loadTournamentScoreGame(id);

    const denied = scopeGuard(ctx, gameRow.tournamentId);
    if (denied) return denied;

    const wrongOrg = await requireTournamentInOrg(ctx, gameRow.tournamentId);
    if (wrongOrg) return wrongOrg;

    if (await isTournamentLocked(gameRow.tournamentId)) return tournamentLockedResponse();

    // See finalResultLockedResponse. `finalLocked` = this game's result is final AND the caller can't finalize.
    const canChangeFinal = hasCapability(ctx.role, ctx.capabilities, 'seal_tournaments');
    const finalLocked = (gameRow.status === 'completed' || gameRow.status === 'forfeit') && !canChangeFinal;

    // B2.3: the pre-change state for the three actions that can move a game in a way a person
    // has to act on. Null on every other action — score paths pay no extra read.
    let scheduleBefore: ScheduleSnapshotRow | null = null;
    // Club Tier Stage 6a: a game placed or moved (Edit Game, a drop on the timeline) or put back on (un-cancel)
    // is checked against the club's other programs after the write. Warns only.
    let placedGameId: string | null = null;
    // A2 (owner 2026-12-01): a cancelled pool game is settled, so cancelling the last open one ends the round robin.
    let fillDivisionId: string | null = null;

    // ── update (time / diamond / location) ───────────────────────────────────
    if (action === 'update') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'update_schedule')) return forbidden();
      // Swapping a team on a played game rewrites who won; a time, field or note edit does not. Compared
      // to the stored ids, so a save that re-sends the same teams alongside a time change still passes.
      const teamChanged = (sent: unknown, stored: string | null | undefined) =>
        sent !== undefined && ((sent as string | null) || null) !== (stored ?? null);
      if (finalLocked && (teamChanged(body.homeTeamId, gameRow.homeTeamId) || teamChanged(body.awayTeamId, gameRow.awayTeamId))) {
        return finalResultLockedResponse();
      }
      scheduleBefore = await readScheduleSnapshot(id);

      const updates: Record<string, unknown> = {};
      if (body.date             !== undefined) updates.game_date          = body.date;
      if (body.time             !== undefined) updates.game_time          = body.time;
      if (body.durationMinutes  !== undefined) {
        const n = Number(body.durationMinutes);
        updates.duration_minutes = Number.isInteger(n) && n > 0 && n <= 600 ? n : null;
      }
      // Venue: presence-based, like the league PATCH. Sending `venueId` — a value to pick
      // OR an explicit null to clear — is a venue decision: the selection is validated
      // against the tournament's own fields and `location` is DERIVED, never trusted from
      // the client. (The old `!== undefined` gate made clearing a silent no-op: the client
      // coalesced '' to undefined, the key vanished from the JSON, and the stored venue
      // survived a save the UI showed as cleared.)
      if ('venueId' in body || 'venueFacilityId' in body) {
        const catalog = await loadTournamentVenueCatalog(gameRow.tournamentId);
        const selection = resolveVenueSelectionFromCatalog(catalog, {
          venueId: body.venueId ?? null,
          venueFacilityId: body.venueFacilityId ?? null,
          locationText: typeof body.location === 'string' ? body.location : null,
        });
        if (!selection.ok) {
          return new Response(JSON.stringify({ error: selection.error }), {
            status: 400, headers: { 'Content-Type': 'application/json' },
          });
        }
        updates.diamond_id        = selection.value.venueId;
        updates.venue_facility_id = selection.value.venueFacilityId;
        updates.location          = selection.value.location;
        // A deliberately PICKED venue supersedes a generator lane. Leaving the lane id
        // behind let a later lane-resolve pass silently snap the game back to the lane's
        // venue, discarding the pick with no warning to either admin. An explicit lane key
        // in the body still wins (handled below); clearing/typing leaves a lane alone —
        // an untouched inline save of a lane game must not evict it from its lane.
        if (selection.value.venueId && body.scheduleFacilityLaneId === undefined) {
          updates.schedule_facility_lane_id = null;
        }
      } else if (body.location !== undefined) {
        // Bare text edit with no venue decision: applies only while no reference is stored —
        // a stored venue always re-derives its display string, so a stray `location` write
        // can never desync the pair.
        const { data: current } = await supabaseAdmin
          .from('games').select('diamond_id').eq('id', id).single();
        if (!current?.diamond_id) updates.location = body.location;
      }
      if (body.scheduleFacilityLaneId !== undefined) updates.schedule_facility_lane_id = body.scheduleFacilityLaneId || null;
      if (body.notes            !== undefined) updates.notes              = body.notes;
      if (body.homeTeamId       !== undefined) updates.home_team_id       = body.homeTeamId || null;
      if (body.awayTeamId       !== undefined) updates.away_team_id       = body.awayTeamId || null;
      // Playoff matchup placeholders (Seed #N / Winner <code> / Loser <code>) —
      // mutually exclusive with a real team id on the same side.
      if (body.homePlaceholder  !== undefined) updates.home_placeholder   = body.homePlaceholder || null;
      if (body.awayPlaceholder  !== undefined) updates.away_placeholder   = body.awayPlaceholder || null;
      if (body.bracketCode      !== undefined) updates.bracket_code       = body.bracketCode || null;
      if (body.generatorLocked  !== undefined) updates.generator_locked   = Boolean(body.generatorLocked);
      const foreignRef = await gameReferencesRefusal([{
        tournament_id: gameRow.tournamentId,
        home_team_id: updates.home_team_id,
        away_team_id: updates.away_team_id,
        schedule_facility_lane_id: updates.schedule_facility_lane_id,
      }]);
      if (foreignRef) return foreignReferenceResponse(foreignRef);
      if (placesAGame(updates)) {
        const refused = await overlapRefused(gameRow.tournamentId, [{ id, ...updates }]);
        if (refused) return refused;
      }

      const { error } = await supabase.from('games').update(updates).eq('id', id);
      if (error) throw error;
      if (updates.game_date !== undefined || updates.game_time !== undefined || updates.diamond_id !== undefined
        || updates.venue_facility_id !== undefined || updates.duration_minutes !== undefined) placedGameId = id;
    }

    // ── cancel (scheduled → cancelled) ───────────────────────────────────────
    else if (action === 'cancel') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'update_schedule')) return forbidden();
      if (finalLocked) return finalResultLockedResponse();
      scheduleBefore = await readScheduleSnapshot(id);
      const { data: cancelledRow, error } = await supabase
        .from('games').update({ status: 'cancelled' }).eq('id', id).select('division_id, is_playoff').maybeSingle();
      if (error) throw error;
      if (cancelledRow && !cancelledRow.is_playoff) fillDivisionId = (cancelledRow.division_id as string | null) ?? null;
    }

    // ── revert-to-scheduled (cancelled → scheduled) ──────────────────────────
    // A follower told the game was off has to be told it is back on, or the cancellation
    // notice becomes the last thing they heard.
    else if (action === 'revert-to-scheduled') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'update_schedule')) return forbidden();
      // Meant for a cancelled game, but nothing checks that — on a final game it would reopen the result.
      if (finalLocked) return finalResultLockedResponse();
      const refused = await overlapRefused(gameRow.tournamentId, [{ id, status: 'scheduled' }], undefined, 'reinstate');
      if (refused) return refused;
      scheduleBefore = await readScheduleSnapshot(id);
      const { error } = await supabase.from('games').update({ status: 'scheduled' }).eq('id', id);
      if (error) throw error;
      placedGameId = id;
    }

    // ── forfeit (no-show → present team wins) ────────────────────────────────
    // Rides the SAME submit→finalize approval rule as a score (submitForfeit):
    // a field volunteer's forfeit in an org that requires finalization lands as
    // PENDING (status 'submitted', source 'forfeit') and does NOT advance the
    // bracket until an owner/admin approves it via 'finalize'; an admin's forfeit
    // — or any forfeit where the org doesn't require finalization — is final
    // immediately (status 'forfeit'). 'submit_scores' is enough to PROPOSE; the
    // approval gate is 'finalize' (seal_tournaments). Forfeits count W/L but are
    // excluded from RF/RA/RD in the tie-breaker engine (J1-091).
    else if (action === 'forfeit') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'submit_scores')) return forbidden();
      if (finalLocked) return finalResultLockedResponse();
      const winningSide = body.winningSide;
      if (winningSide !== 'home' && winningSide !== 'away') {
        return new Response(JSON.stringify({ error: "winningSide must be 'home' or 'away'" }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const before = await readScoreNoticeGame(id);
      const { pending } = await submitForfeit({
        gameId: id,
        game: gameRow,
        winningSide,
        actor: {
          userId: ctx.user.id,
          email: ctx.user.email ?? null,
          role: ctx.role,
          orgRequireScoreFinalization: ctx.org.requireScoreFinalization,
        },
      });
      // Tell the people who can open Results (one wording, lib/score-notice.ts). AWAITED, Amplify has no waitUntil: never fails the save.
      await sendScoreNotice({
        org: ctx.org, actor: ctx.user, gameId: id, tournamentId: gameRow.tournamentId, before,
        result: { kind: 'forfeit', winner: winningSide }, held: pending,
      }).catch(console.error);
    }

    // ── submit-score ─────────────────────────────────────────────────────────
    else if (action === 'submit-score') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'submit_scores')) return forbidden();
      if (finalLocked) return finalResultLockedResponse();
      const before = await readScoreNoticeGame(id);
      const { status } = await submitTournamentScore({
        gameId: id,
        game: gameRow,
        homeScore: body.homeScore,
        awayScore: body.awayScore,
        actor: {
          userId: ctx.user.id,
          email: ctx.user.email ?? null,
          role: ctx.role,
          orgRequireScoreFinalization: ctx.org.requireScoreFinalization,
        },
        source: 'admin_results',
        allowFinalizedEdit: canChangeFinal,
        // A1 (owner 2026-12-01): a result that reaches a game already played asks who played it. Only someone who can
        // change a final result is asked or answers (ruling 2026-10-07): anyone else's save leaves played games as
        // played, so a "move" can never rewrite a final game its sender could not edit directly.
        askAboutPlayedNext: canChangeFinal,
        playedNext: canChangeFinal && isPlayedNextAnswer(body.playedNext) ? body.playedNext : undefined,
        playedNextIds: Array.isArray(body.playedNextIds)
          ? (body.playedNextIds as unknown[]).filter((v): v is string => typeof v === 'string').slice(0, 64)
          : undefined,
      });
      // Tell the people who can open Results (one wording, lib/score-notice.ts). AWAITED, Amplify has no waitUntil: never fails the save.
      await sendScoreNotice({
        org: ctx.org, actor: ctx.user, gameId: id, tournamentId: gameRow.tournamentId, before,
        result: { kind: 'score', homeScore: body.homeScore as number, awayScore: body.awayScore as number },
        held: status === 'submitted',
      }).catch(console.error);
    }

    // ── finalize (submitted → completed, owner/admin only) ───────────────────
    else if (action === 'finalize') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'seal_tournaments')) return forbidden();
      await finalizeTournamentScore(id, gameRow);
    }

    // Revert a scored game back to scheduled and clear the recorded result.
    else if (action === 'revert-score') {
      if (!hasCapability(ctx.role, ctx.capabilities, 'submit_scores')) return forbidden();
      if (finalLocked) return finalResultLockedResponse();
      // On a cancelled game this is a reinstatement by another name (it comes back as scheduled), so it is judged like
      // `revert-to-scheduled` (Stage 9, review): a cancelled source can be moved freely, and putting it back must not
      // slip past the rule. A game that was scored keeps its place, so nothing is judged for it.
      if (gameRow.status === 'cancelled') {
        const refused = await overlapRefused(gameRow.tournamentId, [{ id, status: 'scheduled' }], undefined, 'reinstate');
        if (refused) return refused;
      }
      await revertTournamentScore(id);
    }

    else {
      return new Response(JSON.stringify({ error: 'Unknown action' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // B2.3 — tell the people whose plans just changed. Fully self-contained: the write above has
    // already committed, so this can never turn a successful edit into a 500.
    if (scheduleBefore) {
      await announceScheduleChanges(ctx.org, gameRow.tournamentId, new Map([[id, scheduleBefore]]));
    }
    // The cancel is told first, then the playoff teams go in (and "Playoffs are set", when it is true). Never throws.
    // The reply says whether a standings slot is still waiting after it, so the window's line under Reinstate game
    // ("…were put in when this game was cancelled") is said only when the fill really put them in.
    let playoffSlotsWaiting: boolean | undefined;
    if (fillDivisionId) {
      await fillPlayoffTeamsThenAnnounce(gameRow.tournamentId, [fillDivisionId], ctx.user.id);
      const { data: sides, error: sidesError } = await supabaseAdmin
        .from('games')
        .select('id, status, home_team_id, away_team_id, home_placeholder, away_placeholder')
        .eq('division_id', fillDivisionId)
        .eq('is_playoff', true);
      if (!sidesError) {
        playoffSlotsWaiting = standingsSlotWaiting((sides ?? []).map(g => ({
          id: g.id as string, divisionId: fillDivisionId, isPlayoff: true, status: g.status as string,
          homeTeamId: g.home_team_id as string | null, awayTeamId: g.away_team_id as string | null,
          homePlaceholder: g.home_placeholder as string | null, awayPlaceholder: g.away_placeholder as string | null,
        })), fillDivisionId);
      }
    }

    const crossProgram = placedGameId ? await clashReportForTournamentGames(ctx.org, [placedGameId]) : undefined;
    return new Response(JSON.stringify({
      success: true,
      ...(crossProgram ? { crossProgram } : {}),
      ...(playoffSlotsWaiting !== undefined ? { playoffSlotsWaiting } : {}),
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (err: any) {
    if (err instanceof TournamentScoringError) return scoringErrorResponse(err);
    console.error('Admin Games PATCH Error:', err);
    void captureError(err, { ctx, route: '/api/admin/games', method: 'PATCH', statusCode: 500 });
    return new Response(JSON.stringify({ error: err.message || 'Unknown server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}, { route: '/api/admin/games' });
