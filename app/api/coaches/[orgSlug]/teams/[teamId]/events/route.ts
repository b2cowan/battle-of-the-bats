import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepTeam,
  getActiveRepProgramYear,
  getRepTeamEvents,
  getRepTeamLineupAttendanceMismatchEventIds,
  getRepTeamLineupReadinessByEvent,
  createRepTeamEvent,
  createRepTeamEvents,
  updateRepTeamEvent,
  getRepTeamTagLibrary,
  getRepTeamEventTagsMap,
  setRepTeamEventTagsOfKind,
  getRepEventAwardCountsMap,
  getRepTeamPlaces,
} from '@/lib/db';
import type { RepEventType } from '@/lib/types';
import { sanitizeResources } from '@/lib/rep-event-resources';
import { resolveValidTagIds } from '@/lib/rep-event-tags';
import { resolveRepEventWhere } from '@/lib/rep-event-where';
import { clashesForSavedRepEvents, getClubVenuesForTeam } from '@/lib/venue-clash-lookup';
import { coachClubTimeRefusal } from '@/lib/club-time-server';
import { withObservability } from '@/lib/observability';
import { repMarkWords } from '@/lib/place-closures-server';
import { denyUnless, canViewSchedule, canManageSchedule, canViewMoney, canWriteMoney, hasRecordAccess } from '@/lib/coach-capabilities';
import { syncTournamentGameMirrorSafely } from '@/lib/rep-tournament-game-mirror';
import {
  generateWeeklyOccurrences, reviewRecurrenceOccurrences,
  type RecurrenceOccurrenceInput,
} from '@/lib/coach-recurrence';
import { deriveGameName, scrimmageFlagFor } from '@/lib/coach-schedule-vocab';
import { COACH_GAME_EVENT_TYPES } from '@/lib/coach-tournament-games';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { isVisibleToFamilies } from '@/lib/family-access';
import { getSportPack, DEFAULT_SPORT } from '@/lib/sports';
import { clubSourcesFor } from '@/lib/club-schedule-coach';
import { connectedFamilies, endWaitingOnEvent, readOwnTime, waitingForGame } from '@/lib/club-time-event-server';
import { clubEventChange } from '@/lib/club-time-event';
import { CLUB_TIME_WORDS } from '@/lib/club-time-coach-words';
import { notifyFamiliesOfGameUpdate } from '@/lib/family-notify';
import { wallClockStringToUtc } from '@/lib/timezone';
import { readListedEvents } from '@/lib/club-events-server';
import { readTeamListStates } from '@/lib/club-event-team-list-server';
import { withoutClubMoney } from '@/lib/club-hand-back-money';
import { scheduleHeadcounts } from '@/lib/family-availability-coach';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { coachPracticeOffers, coachTradeMarks, type Sweeps } from '@/lib/club-schedule-trade-coach';
import { coachTrophyQuestions } from '@/lib/club-trophy-reports';

async function resolveCoachContext(orgSlug: string, teamId: string) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }

  const assignments = await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return { error: await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId) };

  const programYear = await getActiveRepProgramYear(teamId);
  if (!programYear) {
    return { error: NextResponse.json({ error: 'No active program year for this team' }, { status: 404 }) };
  }

  return { ctx, team, assignment, programYear };
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, team, capabilities, programYear } = resolved;
  // READ half of the 2026-08-03 split: a helper may see the schedule they are turning up to.
  const denied = denyUnless(canViewSchedule(capabilities), 'You do not have access to the schedule.');
  if (denied) return denied;

  const url = new URL(req.url);
  const from = url.searchParams.get('from') ?? undefined;
  const to   = url.searchParams.get('to')   ?? undefined;
  const type = url.searchParams.get('type') as RepEventType | undefined ?? undefined;

  // Batch 4 (P0 #2): keep the team's REAL tournament games in step before reading the calendar.
  // This route is the single read behind Schedule, Lineups AND Overview, so syncing here means a
  // coach never opens a stale time, and a reschedule or a resolved bracket has already landed by
  // the time they look. Awaited deliberately — `after()` has no waitUntil bridge on Amplify, so a
  // fire-and-forget side-write can silently never run. Debounced per season inside the lib, and
  // never fatal: a tournament-side read failing must not cost the coach their schedule.
  await syncTournamentGameMirrorSafely({
    repTeamId: teamId,
    programYearId: programYear.id,
    programYearCreatedAt: programYear.createdAt,
    orgId: ctx!.org.id,
  });

  const events = await getRepTeamEvents(programYear.id, { from, to, type });
  // Lineup flags, only for coaches who can see lineups (they're only actionable for them):
  // mismatch = saved lineup disagrees with attendance; statusByEvent = the honest Not started /
  // Draft / Ready / Needs review badge (F02 — replaces the old "any nonblank cell = set" boolean),
  // powering the Lineups page's chips, the schedule and Overview's flags, and the "Needs lineup"
  // filter, all without N+1 probes.
  // One attendance record (owner ruling 2026-11-13): a family's Out IS the player's status, so the book's own rule ("marked Out but
  // still in the lineup") is the whole triangle; the family side Stage 4b (Part 6) added to it is gone.
  // Not awaited here: it runs ALONGSIDE the book reads below and both are joined in one Promise.all (a rejection is never left
  // unhandled; Stage 4b /simplify — the two batches don't depend on each other).
  const lineupReads: Promise<[string[], Awaited<ReturnType<typeof getRepTeamLineupReadinessByEvent>> | null]> = capabilities.lineups
    ? Promise.all([
        getRepTeamLineupAttendanceMismatchEventIds(programYear.id),
        getRepTeamLineupReadinessByEvent(programYear.id, getSportPack(team.sport ?? DEFAULT_SPORT).fieldPositions),
      ])
    : Promise.resolve([[], null]);
  // Tags: the team's game-tag library (for the chip picker) + which tags each returned event
  // already carries (for chip display without a per-event fetch). Both gate on the same
  // `schedule` capability already required for this whole route.
  // The place book rides the same read (mig 307) — the form's Location picker and the event
  // page's note both want it, and this route is already the schedule's one round trip.
  // The club's venues (Club Tier Stage 6a, Ask 1) ride the same read: the Venue field lists them above the team's
  // places, read-only, and only in a club with a Venue library — `inClub: false` keeps a team outside a club's
  // picker exactly as built. The usual facility per venue is the dropdown's opening pick (Ask 2) — read only in a club.
  const [[lineupMismatchEventIds, lineupReadiness], [tags, tagsByEventId, awardCountByEventId, places, clubBook, clubSources, familyHeadcounts, closureMarks, clubEvents]] = await Promise.all([lineupReads, Promise.all([
    getRepTeamTagLibrary(teamId, 'game', ctx.org.id),
    getRepTeamEventTagsMap(events.map(e => e.id)),
    getRepEventAwardCountsMap(events.map(e => e.id)),
    getRepTeamPlaces(teamId),
    getClubVenuesForTeam(ctx.org, teamId),
    // Club Tier Stage 11a: a club practice's schedule, by slot — "From {schedule} · the club's schedule" (Ask 16); and
    // Stage 11d: the team's waiting ask on it (the "Hand-back asked" pill and what was asked).
    clubSourcesFor(ctx.org.id, events, teamId),
    // Signed-in family accounts Stage 4b: "9 of 13 in · 1 out · 1 maybe" per upcoming event, COUNTS ONLY, for anyone who sees
    // the schedule (ask 11). Null (omitted) while the guardian tier, the team's switch or family visibility is off.
    // A finished season (this read serves the working season even then) shows no availability: live season only.
    programYear.status === 'active' ? scheduleHeadcounts({ teamId, programYearId: programYear.id, events, team }) : null,
    // Club Website Stage 2 (K9): the club closed a game's place — "Place closed" on the chip, "Needs a new date" on its
    // sheet. Read for this team's own events; it clears when the coach moves or cancels the game, or the club reopens.
    repMarkWords(ctx.org.id, events.map(e => e.id)),
    // Board Ready Stage 5 Part 2 Session 3 (E12): the club's events listed on this team — read-only rows at the staff's reach
    // (a Club staff event stays with the team's staff). Empty while the club's plan doesn't carry Events (the hold included).
    // Part 5 Session 2 (ruling 35, F4): each listed event offered to the team carries its answer ("List not sent" · "26 coming").
    readListedEvents(ctx.org.id, { kind: 'rep', teamId }, 'staff', { fromDay: from?.slice(0, 10), toDay: to?.slice(0, 10) })
      .then(async listed => {
        // Only staff who can open the list read its answer (the list route's own gate).
        if (!hasRecordAccess(capabilities)) return listed;
        // Never fatal: a failed read leaves the rows as they were, without their answer chip.
        const states = await readTeamListStates(ctx.org.id, teamId, listed.map(e => e.id))
          .catch(err => { console.error('[events] the team-list answers failed (the schedule went):', err); return null; });
        return states ? listed.map(e => (states.has(e.id) ? { ...e, teamList: states.get(e.id)! } : e)) : listed;
      }),
  ])]);
  // Scheduling simplicity pass Session B (ask 8): how many connected families a change on the club's time reaches — every
  // new window's foot says it. Read only when the team holds club time, beside the reads below; null = the schedule is
  // closed to families; undefined = not read (or the read failed: never fatal, the foot then says nothing).
  // Scheduling simplicity pass 4b (ruling 5): read too for whoever can change the schedule, so the pencil on the team's OWN
  // practice or game says who a move tells.
  const familyCountRead: Promise<number | null | undefined> = events.some(e => e.clubScheduleSlotId) || canManageSchedule(capabilities)
    ? connectedFamilies(teamId, team.scheduleVisibility ?? null).catch(e => { console.error('[events] the family count failed (the schedule went):', e); return undefined; })
    : Promise.resolve(undefined);
  // Club schedules Stage 4 (Session 4C): each club practice's trade state — the door, the open offer, the "Traded with"
  // line — for whoever can change the team's schedule (T5), on the live season, where the club's plan carries the
  // scheduler. The read sweeps first (ending is on read). Omitted otherwise: the page is then exactly as before.
  const trading = canManageSchedule(capabilities) && programYear.status === 'active' && clubSchedulerOn(ctx.org.planId);
  // Stage 5 (Ask 3 A): the team's money write decides the give door, an offer that moves money and its "Your bill" line.
  const canMoney = canWriteMoney(capabilities);
  const swept: Sweeps = new Map();
  const [clubTrades, practiceOffers] = trading ? await Promise.all([
    // A trade read failing never costs the coach their schedule: the page shows no trade doors until the next read.
    coachTradeMarks({ orgId: ctx.org.id, teamId, userId: ctx.user.id, events, sources: clubSources, canMoney, swept }).catch(e => { console.error('[events] the trade read failed (the schedule went):', e); return null; }),
    // Stage 5 (Ask 9 A): another team's practice offered to this one — the dashed rows on their days. Only for someone who may
    // answer it; never on the families' schedule, a feed, attendance or a count (this is the coach's read alone).
    coachPracticeOffers({ orgId: ctx.org.id, teamId, canMoney, swept }).catch(e => { console.error('[events] the practice-offer read failed (the schedule went):', e); return []; }),
  ]) : [null, []];
  // Club Website Stage 8B (T8, T9): "How did you finish?" on each ended outside tournament of a CLUB team's working season, by event
  // id, and the ONE reminder raised on this read (owner 2026-12-07: no scheduled job). Omitted on a standalone team. Never fatal.
  const trophyQuestions = await coachTrophyQuestions({ org: ctx.org, team, programYear })
    .catch(e => { console.error('[events] the finish question read failed (the schedule went):', e); return null; });
  const connectedFamilyCount = await familyCountRead;
  const lineupStatusByEvent = lineupReadiness?.statusByEvent ?? null;
  // D11: beside the badge, how many innings still need a decision — a Ready lineup may carry open
  // innings the coach means to fill at the field, and the hub's chip says so ("Ready · 3 open").
  const lineupOpenInningsByEvent = lineupReadiness?.openInningsByEvent ?? null;
  // Each lineup's inning count — the builder's Copy from list reads it ("Sat, Oct 3 · 3:15 p.m. · 7 innings").
  const lineupInningsByEvent = lineupReadiness?.inningsByEvent ?? null;
  const { usualFacilityByVenue, ...clubVenues } = clubBook;
  // lineupStatusByEvent is OMITTED (not {}) when the caller can't see lineups, so a client with a
  // stale capability cache can tell "no lineup visibility" apart from "no lineups saved" and
  // render no readiness badges instead of a false "Not started" on every game.
  return NextResponse.json({
    events,
    programYear,
    lineupMismatchEventIds,
    tags,
    tagsByEventId,
    awardCountByEventId,
    places,
    clubVenues,
    usualFacilityByVenue,
    // ⚖ Hand-back dollars read only to someone who can open Money (owner 2026-11-14, Q-A).
    clubSources: canViewMoney(capabilities) ? clubSources : withoutClubMoney(clubSources),
    // The team's arrival habit (mig 307) — what a NEW game / practice's Arrival starts at.
    arrivalDefaults: { game: team.arrivalBeforeGameMin, practice: team.arrivalBeforePracticeMin },
    // Whether a cancel / restore reaches families (`notifyFamiliesOfGameUpdate`'s own gate): the event window asks
    // once before it tells them, and says nothing extra when nobody is told (owner, 2026-10-09).
    familiesSeeSchedule: isVisibleToFamilies(team.scheduleVisibility),
    // Session B: the count the club-time windows' feet say (absent when not read; null when closed to families).
    ...(connectedFamilyCount !== undefined ? { connectedFamilies: connectedFamilyCount } : {}),
    // Event id → the closed place and the game's day (the chip, and the sheet's "From {club} · …" note).
    closureMarks,
    // E12: the club's events listed on this team (when, where, the club's lines; nothing about who comes).
    clubEvents,
    // Omitted while families can't answer on this team: every coach screen is then exactly as before.
    ...(familyHeadcounts ? { familyHeadcounts } : {}),
    ...(clubTrades && Object.keys(clubTrades).length ? { clubTrades } : {}),
    ...(practiceOffers.length ? { practiceOffers } : {}),
    ...(lineupStatusByEvent ? { lineupStatusByEvent } : {}),
    ...(lineupOpenInningsByEvent ? { lineupOpenInningsByEvent } : {}),
    ...(lineupInningsByEvent ? { lineupInningsByEvent } : {}),
    ...(trophyQuestions && Object.keys(trophyQuestions).length ? { trophyQuestions } : {}),
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events' });

export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, assignment, programYear } = resolved;
  // WRITE half of the split — seeing the schedule is no longer the same answer as changing it.
  const denied = denyUnless(canManageSchedule(assignment.capabilities), 'You cannot add events to this schedule.');
  if (denied) return denied;

  const body = await req.json();
  const {
    eventType,
    name,
    description = null,
    startsAt,
    endsAt = null,
    arrivalTime = null,
    uniform = null,
    opponent = null,
    homeAway = null,
    parentEventId = null,
    isRecurring = false,
    recurrenceRule = null,
  } = body;
  // "This is a scrimmage" (mig 306) — a Game only (owner ruling D3, 2026-09-20); the rule lives in
  // `scrimmageFlagFor`, which the db layer applies again on write.
  const isScrimmage = scrimmageFlagFor(body.eventType, body.isScrimmage);
  const resources = sanitizeResources(body.resources);
  // WHERE (Club Tier Stage 6a, Ask 13): one of the club's venues (proved, its words copied), the team's own place
  // (proved to be this team's — a stray id is dropped, the text stays), or typed words. Never both a place and a
  // club venue. A venue that isn't this club's is refused rather than dropped: it would book someone else's diamond.
  const where = await resolveRepEventWhere({ org: ctx.org, teamId: team.id, body, partial: false });
  if (!where.ok) return NextResponse.json({ error: where.error }, { status: 400 });

  if (!eventType || !name?.trim()) {
    return NextResponse.json({ error: 'eventType and name are required' }, { status: 400 });
  }

  const VALID_TYPES: RepEventType[] = [
    'external_tournament', 'tournament_game', 'league_game', 'practice', 'team_event',
  ];
  if (!VALID_TYPES.includes(eventType)) {
    return NextResponse.json({ error: 'Invalid eventType' }, { status: 400 });
  }
  // Narrowed once, after validation — `eventType` comes off the request body as `any`.
  const type: RepEventType = eventType;

  // Event types that may recur weekly (practices, league games, generic team events). Scrimmages
  // and tournament games stay one-off (tournament-bound / ad hoc).
  const RECURRABLE: RepEventType[] = ['practice', 'league_game', 'team_event'];
  if (isRecurring && RECURRABLE.includes(eventType)) {
    const { dayOfWeek, startDate, endDate, startTime, endTime = null } = recurrenceRule ?? {};
    if (dayOfWeek == null || !startDate || !endDate || !startTime) {
      return NextResponse.json(
        { error: 'recurrenceRule must include dayOfWeek, startDate, endDate, startTime for a recurring series' },
        { status: 400 },
      );
    }
    if (dayOfWeek < 0 || dayOfWeek > 6) {
      return NextResponse.json({ error: `dayOfWeek must be 0–6 (${DAYS.join(', ')})` }, { status: 400 });
    }

    const rule = { dayOfWeek: Number(dayOfWeek), startDate, endDate };
    // Chunk C (P1 #6): the coach reviews the occurrences before any exist, so the client sends the
    // rows it actually showed them — each with its own opponent. Regenerate from the SAME rule and
    // reconcile: a submitted date this rule cannot produce fails the whole request (never written,
    // never quietly dropped), and a generated date the client omitted is a deliberate removal.
    // A caller that sends no `occurrences` at all gets the full generated series, one row per date.
    const submitted: RecurrenceOccurrenceInput[] = Array.isArray(body.occurrences)
      ? body.occurrences
      : generateWeeklyOccurrences(rule).map(date => ({ date, opponent, homeAway }));
    const reviewed = reviewRecurrenceOccurrences(rule, submitted);

    if (reviewed.unknown.length) {
      return NextResponse.json(
        { error: `These dates aren’t part of this repeat: ${reviewed.unknown.join(', ')}. Reopen the form and try again.` },
        { status: 400 },
      );
    }
    if (!reviewed.accepted.length) {
      return NextResponse.json({ error: 'No occurrences generated in the given date range' }, { status: 400 });
    }

    // The first occurrence IS the series anchor: give it an explicit id and point every later
    // occurrence's recurrence_parent_id at it (a real FK target), so "this & future / all" edits
    // and deletes resolve the whole series.
    const anchorId = randomUUID();
    const isGame = COACH_GAME_EVENT_TYPES.includes(eventType);
    const rows = reviewed.accepted.map((occ, i) => {
      // Per-date opponent (Chunk C) with the single-opponent body value as the fallback, so a
      // caller that never opened the preview still behaves exactly as it did before.
      const rowOpponent = occ.opponent ?? (opponent?.trim() || null);
      return {
        ...(i === 0 ? { id: anchorId } : {}),
        programYearId: programYear.id,
        teamId: team.id,
        orgId: ctx!.org.id,
        eventType,
        // A game names itself from ITS OWN opponent, so a series of twelve different opponents
        // reads as twelve different games rather than twelve copies of the first one's title.
        name: isGame && rowOpponent ? deriveGameName(type, rowOpponent, occ.homeAway ?? homeAway ?? null) : name.trim(),
        description: description?.trim() || null,
        startsAt: `${occ.date}T${startTime}`,
        endsAt: endTime ? `${occ.date}T${endTime}` : null,
        ...where.fields,
        arrivalTime: arrivalTime?.trim() || null,
        uniform: isGame ? (uniform?.trim() || null) : null,
        resources: resources.length ? resources : undefined,
        opponent: isGame ? rowOpponent : null,
        homeAway: isGame ? (occ.homeAway ?? homeAway ?? null) : null,
        // The box rides onto every occurrence — a standing Tuesday scrimmage is a series (D5).
        isScrimmage,
        isRecurring: true,
        recurrenceRule,
        recurrenceParentId: i === 0 ? null : anchorId,
      };
    });

    // ⚖ The club's time (Scheduling simplicity pass, Session A, rulings 3 and 5): with the club's switch off, a date on the
    // club's time that the club didn't give this team is refused here, before anything is written. The form is not the gate.
    const refusedRun = await coachClubTimeRefusal({
      org: ctx.org, userId: ctx.user.id, team, eventType: type, venueId: where.fields.orgVenueId, facilityId: where.fields.orgVenueFacilityId,
      occurrences: rows.map(r => ({ startsAt: r.startsAt, endsAt: r.endsAt })), mode: 'add',
    });
    if (refusedRun) return NextResponse.json({ error: refusedRun, code: 'club_time' }, { status: 409 });

    // Insert the anchor FIRST, then the children that reference it — so the self-referencing
    // recurrence_parent_id FK is always satisfied (never relies on intra-statement FK timing).
    const [anchor] = await createRepTeamEvents([rows[0]]);
    const children = rows.length > 1 ? await createRepTeamEvents(rows.slice(1)) : [];
    const events = [anchor, ...children];
    // Every date checked (Ask 5): the response marks each clashing date, as the form's list did before Save — a
    // booking made a moment earlier still comes back. Warns, never refuses: the series is saved.
    // Beside them, its own field: each date outside a permit the club holds there (Stage 10a, Ask 3). Quiet, never a refusal.
    const { clashes, permits } = await clashesForSavedRepEvents(ctx.org.id, team.name, events);
    return NextResponse.json({ events, count: events.length, clashes, permits }, { status: 201 });
  }

  if (!startsAt) {
    return NextResponse.json({ error: 'startsAt is required' }, { status: 400 });
  }

  // Game tags — a one-off (non-recurring) event only; the recurring bulk-create wizard doesn't
  // collect per-occurrence tags (a coach tags a specific game later, from its own edit form).
  let tagIds: string[] | null = [];
  if (body.tagIds !== undefined) {
    tagIds = await resolveValidTagIds(teamId, ctx.org.id, 'game', body.tagIds);
    if (tagIds === null) {
      return NextResponse.json({ error: 'tagIds must be an array of this team’s existing tag ids' }, { status: 400 });
    }
  }

  // ⚖ The club's time, as for a series above: refused before the write when the club's switch is off. Beside it (the two
  // reads are independent), ADD GAME ON THE TEAM'S OWN CLUB TIME (ruling 14; Session B): a one-off game inside a time the
  // club gave this team on a final schedule turns the practice there into this game — one booking, the club's time and
  // place kept, everything else on the practice kept (B1). Decided from the schedule's slots, with or without a permit.
  const startUtc = type === 'league_game' && where.fields.orgVenueId ? wallClockStringToUtc(startsAt) : null;
  const [refusedOne, own] = await Promise.all([
    coachClubTimeRefusal({
      org: ctx.org, userId: ctx.user.id, team, eventType: type, venueId: where.fields.orgVenueId, facilityId: where.fields.orgVenueFacilityId,
      occurrences: [{ startsAt, endsAt: endsAt || null }], mode: 'add',
    }),
    startUtc && where.fields.orgVenueId ? readOwnTime(ctx.org.id, team.id, {
      venueId: where.fields.orgVenueId, facilityId: where.fields.orgVenueFacilityId ?? null,
      startsAt: startUtc, endsAt: wallClockStringToUtc(endsAt || null),
    }) : null,
  ]);
  if (refusedOne) return NextResponse.json({ error: refusedOne, code: 'club_time' }, { status: 409 });

  if (own) {
    // The form says so before Save and sends the practice it named; a save that didn't (an old screen, or the time changed
    // hands since) is answered with the sentence instead of a second booking on the team's own time.
    if (body.ownTimeEventId !== own.eventId) {
      return NextResponse.json({ error: CLUB_TIME_WORDS.ownTime(team.name), code: 'own_time', ownTimeEventId: own.eventId, ownTimeSharedWith: own.sharedWith }, { status: 409 });
    }
    // The pencil's own rule: a scheduled practice on the slot (what `readOwnTime` found) becoming the team's home game.
    const change = clubEventChange({
      eventType: 'practice', status: 'scheduled', opponent: null, homeAway: null, isScrimmage: false,
      teamScore: null, opponentScore: null, result: null, startsAt: new Date(own.startMs).toISOString(),
    }, { eventType: 'league_game', opponent, isScrimmage }, Date.now());
    if (!change.ok) return NextResponse.json({ error: change.error, code: change.code }, { status: change.status });
    const waiting = await waitingForGame(ctx.org.id, team.id, { id: own.eventId, clubScheduleSlotId: own.slotId }, canWriteMoney(assignment.capabilities));
    if (waiting === 'ask_waits' || waiting === 'money_waits') return NextResponse.json({ error: waiting === 'ask_waits' ? CLUB_TIME_WORDS.askWaitsNoMoney : CLUB_TIME_WORDS.moneyWaitsNoMoney, code: waiting }, { status: 409 });
    const game = await updateRepTeamEvent(own.eventId, {
      ...change.fields,
      // What the coach wrote on the game's form joins the practice's; an empty box never clears what the practice held.
      ...(description?.trim() ? { description: description.trim() } : {}),
      ...(arrivalTime?.trim() ? { arrivalTime: arrivalTime.trim() } : {}),
      ...(uniform?.trim() ? { uniform: uniform.trim() } : {}),
      ...(resources.length ? { resources } : {}),
    });
    // After the write (a trade's accept refuses a game), side by side: B5's endings, the tags, and the families (ruling 6;
    // never about a date already past, ruling 16 — the rule's `notice`).
    await Promise.all([
      endWaitingOnEvent({ org: ctx.org, teamId: team.id, teamName: team.name, teamGroupId: team.groupId ?? null, actorUserId: ctx.user.id, waiting }),
      tagIds.length > 0 ? setRepTeamEventTagsOfKind(game.id, 'game', tagIds) : null,
      change.notice ? notifyFamiliesOfGameUpdate({ eventId: game.id, kind: change.notice, actorUserId: ctx.user.id }) : null,
    ]);
    return NextResponse.json({ event: game, onOwnTime: true, clashes: [], permits: {} }, { status: 200 });
  }

  const event = await createRepTeamEvent({
    programYearId: programYear.id,
    teamId: team.id,
    orgId: ctx!.org.id,
    eventType,
    name: name.trim(),
    description: description?.trim() || null,
    startsAt,
    endsAt: endsAt || null,
    ...where.fields,
    arrivalTime: arrivalTime?.trim() || null,
    uniform: uniform?.trim() || null,
    resources: resources.length ? resources : undefined,
    opponent: opponent?.trim() || null,
    homeAway: homeAway || null,
    isScrimmage,
    parentEventId: parentEventId || null,
  });

  if (tagIds.length > 0) {
    await setRepTeamEventTagsOfKind(event.id, 'game', tagIds);
  }

  // The clash check, on the server, after the save (Asks 4–5): the same findings the form's line showed, read
  // again so a booking made a moment earlier still comes back. Warns, never refuses.
  const checks = await clashesForSavedRepEvents(ctx.org.id, team.name, [event]);
  return NextResponse.json({ event, clashes: checks.clashes[event.id] ?? [], permits: checks.permits }, { status: 201 });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events' });
