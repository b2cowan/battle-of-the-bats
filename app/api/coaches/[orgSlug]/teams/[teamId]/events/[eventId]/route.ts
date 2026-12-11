import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { keptMask } from '@/lib/field-parts';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepTeam,
  getActiveRepProgramYear,
  getRepTeamEventById,
  updateRepTeamEvent,
  updateRepTeamEventSeries,
  deleteRepTeamEvent,
  deleteRepTeamEventsByRecurrenceParent,
  setRepTeamEventTagsOfKind,
  getRepTeamEvaluationSessionsForEvent,
  countRepSessionMeasurables,
} from '@/lib/db';
import { orgDayKey, wallClockStringToUtc } from '@/lib/timezone';
import { moveRepSessionDate } from '@/lib/development-session-move';
import { sanitizeResources } from '@/lib/rep-event-resources';
import { resolveValidTagIds } from '@/lib/rep-event-tags';
import { resolveRepEventWhere } from '@/lib/rep-event-where';
import { clashesForSavedRepEvents } from '@/lib/venue-clash-lookup';
import { coachClubTimeRefusal, seriesEditDates } from '@/lib/club-time-server';
import { withObservability } from '@/lib/observability';
import { denyUnless, canManageSchedule, canWriteDevelopment, canWriteMoney } from '@/lib/coach-capabilities';
import { isMirroredEvent } from '@/lib/coach-tournament-games';
import { scrimmageFlagFor } from '@/lib/coach-schedule-vocab';
import { ORGANIZER_OWNED_API_FIELDS } from '@/lib/tournament-game-mirror';
import { CLUB_OWNED_API_FIELDS, CLUB_SLOT_REFUSALS, isClubSlotEvent } from '@/lib/club-slot-event';
import { CLUB_TIME_EVENT_REFUSALS, clubEventChange, type ClubTimeChange } from '@/lib/club-time-event';
import { endWaitingOnEvent, teamHoldsSlot, turnBackGuarded, waitingForGame, type WaitingOnEvent } from '@/lib/club-time-event-server';
import { CLUB_TIME_WORDS } from '@/lib/club-time-coach-words';
import { notifyFamiliesOfGameUpdate } from '@/lib/family-notify';
import { realChange, shouldTellFamilies } from '@/lib/coach-event-real-change';
import { deriveGameResult, toGameDayEventShape, validateQuietScoreWrite } from '@/lib/coach-game-day';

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

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, assignment, programYear } = resolved;
  // Editing an event is the WRITE half of the 2026-08-03 schedule split.
  const denied = denyUnless(canManageSchedule(assignment.capabilities), 'You cannot change this schedule.');
  if (denied) return denied;

  const event = await getRepTeamEventById(eventId);
  if (!event || event.programYearId !== programYear.id) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }

  const body = await req.json();

  // Batch 4: a MIRRORED tournament game's facts belong to the organizer. The coach still owns
  // arrival time, uniform, field, notes, links and tags (and attendance + the lineup, which are
  // different routes entirely and stay fully open) — but the time, opponent, venue, score, result
  // and whether the game happened at all are the tournament's, and the next sync would overwrite
  // them anyway. Refusing here rather than silently accepting-then-reverting is the honest answer.
  // The UI already hides these fields on a mirrored game; this is the server-side guarantee.
  if (isMirroredEvent(event)) {
    const attempted = ORGANIZER_OWNED_API_FIELDS.filter(field => body[field] !== undefined);
    if (attempted.length > 0) {
      return NextResponse.json(
        {
          error: `This game comes from ${event.name} and is kept in step with the organizer’s schedule. You can still set arrival time, uniform, field, notes, links and tags — and take attendance or build the lineup.`,
          organizerOwnedFields: attempted,
        },
        { status: 409 },
      );
    }
  }

  // Club Tier Stage 11a (mig 326): the CLUB's time — a club schedule's slot. Its time and place are the club's (written at
  // Finalize, changed at Send the changes); refused here, the server's guarantee — not only the screen's. ⚖ Scheduling
  // simplicity pass Session B: what is ON the time is the coach's — a practice or the team's home game, its opponent, score
  // and scrimmage box, and whether it happens (Cancel, Put it back) — through the one rule `clubEventChange`.
  let clubChange: Extract<ClubTimeChange, { ok: true }> | null = null;
  let clubWaiting: WaitingOnEvent | null = null;
  if (isClubSlotEvent(event)) {
    const attempted = CLUB_OWNED_API_FIELDS.filter(field => body[field] !== undefined);
    if (attempted.length > 0) {
      return NextResponse.json(
        { error: CLUB_SLOT_REFUSALS.change, clubOwnedFields: attempted, code: 'club_slot' },
        { status: 409 },
      );
    }
    const change = clubEventChange({
      eventType: event.eventType, status: event.status, opponent: event.opponent ?? null, homeAway: event.homeAway ?? null,
      isScrimmage: !!event.isScrimmage, teamScore: event.teamScore ?? null, opponentScore: event.opponentScore ?? null,
      result: event.result ?? null, startsAt: event.startsAt,
    }, body, Date.now());
    if (!change.ok) return NextResponse.json({ error: change.error, code: change.code }, { status: change.status });
    // C1: a cancelled event on time the team no longer holds (handed back — Take it back is its way — or given away) is the
    // other team's time now: nothing on it changes, Put it back included (/review 2026-12-08).
    if (event.status === 'cancelled' && Object.keys(change.fields).length > 0
        && !(await teamHoldsSlot(ctx.org.id, teamId, event.clubScheduleSlotId!))) {
      return NextResponse.json({ error: CLUB_TIME_EVENT_REFUSALS.notTheTeams, code: 'not_the_teams' }, { status: 409 });
    }
    clubChange = change;
    // B5 (owner 2026-12-08): a game is not traded or given, so what waits on the practice ends with the change. A waiting
    // hand-back request is the team's MONEY's to withdraw (its own route asks for it), so a coach without it is told who can.
    if (change.becomesGame) {
      const waiting = await waitingForGame(ctx.org.id, teamId, event, canWriteMoney(assignment.capabilities));
      if (waiting === 'ask_waits' || waiting === 'money_waits') return NextResponse.json({ error: waiting === 'ask_waits' ? CLUB_TIME_WORDS.askWaitsNoMoney : CLUB_TIME_WORDS.moneyWaitsNoMoney, code: waiting }, { status: 409 });
      clubWaiting = waiting;
    }
  }

  // Game-Day Mode P1: the bench console saves the RUNNING score debounced with `quiet: true`, which
  // keeps a mid-game score from being decided as a result (below); End game's ordinary non-quiet
  // write is the one that decides it. The flag is server-checked and NARROW by design — score
  // fields only, live game-day window only, never a mirrored game — and an ineligible quiet request
  // is REFUSED rather than silently honored. (It once also held back a per-save family notification;
  // a score no longer notifies families at all — owner, 2026-10-06, see the notify block below.)
  const quiet = body.quiet === true;
  if (quiet) {
    const verdict = validateQuietScoreWrite({
      bodyKeys: Object.keys(body).filter(k => k !== 'quiet'),
      event: { ...toGameDayEventShape(event), mirrored: isMirroredEvent(event) },
      nowMs: Date.now(),
    });
    if (!verdict.ok) return NextResponse.json({ error: verdict.reason }, { status: 400 });
  }

  // WHERE (Club Tier Stage 6a, Ask 13): only what the body spoke about — a club venue (proved, its words copied),
  // the team's own place, or typed words; never both a place and a club venue. A venue that isn't this club's is
  // refused rather than dropped.
  const where = await resolveRepEventWhere({ org: ctx.org, teamId, body, partial: true, storedVenueId: event.orgVenueId });
  if (!where.ok) return NextResponse.json({ error: where.error }, { status: 400 });

  // Series edit: when a recurring event is saved with scope 'remaining' (this + future) or 'all',
  // bulk-apply the shared fields + time-of-day across the series (each occurrence keeps its date).
  // A validated QUIET write is score-only and a score belongs to ONE occurrence — routing it into
  // the series branch (which has no score fields) would 200 while writing nothing. It falls
  // through to the single-occurrence write instead, whatever scope rode along.
  const scope = new URL(req.url).searchParams.get('scope') ?? 'one';
  if (scope !== 'one' && event.isRecurring && !quiet) {
    if (scope !== 'remaining' && scope !== 'all') {
      return NextResponse.json({ error: 'scope must be one, remaining, or all' }, { status: 400 });
    }
    const anchorId = event.recurrenceParentId ?? eventId;
    const startTime = typeof body.startsAt === 'string' && body.startsAt ? body.startsAt.slice(11, 16) : null;
    const endTime = typeof body.endsAt === 'string' && body.endsAt ? body.endsAt.slice(11, 16) : null;
    // ⚖ The club's time (Scheduling simplicity pass, Session A): an edit that moves the run's time or place is asked about
    // every date it reaches, before the write; with the club's switch off a date on time the club didn't give is refused.
    // An edit that moves nothing is never asked (practices that stand are never re-checked, S6·4a).
    const placeMoves = (where.fields.orgVenueId !== undefined && (where.fields.orgVenueId ?? null) !== (event.orgVenueId ?? null))
      || (where.fields.orgVenueFacilityId !== undefined && (where.fields.orgVenueFacilityId ?? null) !== (event.orgVenueFacilityId ?? null));
    if (startTime || endTime || placeMoves) {
      const dates = await seriesEditDates({ teamId, anchorId, scope, fromStartsAt: scope === 'remaining' ? event.startsAt : null, startTime, endTime });
      const asked = placeMoves ? dates : dates.filter(d => d.moved);
      const refused = asked.length ? await coachClubTimeRefusal({
        org: ctx.org, userId: ctx.user.id, team, eventType: event.eventType,
        venueId: where.fields.orgVenueId !== undefined ? where.fields.orgVenueId : event.orgVenueId,
        facilityId: where.fields.orgVenueFacilityId !== undefined ? where.fields.orgVenueFacilityId : event.orgVenueFacilityId,
        occurrences: asked, mode: 'save',
      }) : null;
      if (refused) return NextResponse.json({ error: refused, code: 'club_time' }, { status: 409 });
    }
    // ⚠ S6-05: the place link and the club-venue links ride with the words (`where.fields`) — the words used to
    // reach every date while each date kept its old place link.
    const { before, written } = await updateRepTeamEventSeries(anchorId, scope, scope === 'remaining' ? event.startsAt : null, {
      name: body.name !== undefined ? (body.name?.trim() || undefined) : undefined,
      description: body.description !== undefined ? (body.description?.trim() || null) : undefined,
      ...where.fields,
      uniform: body.uniform !== undefined ? (body.uniform?.trim() || null) : undefined,
      resources: body.resources !== undefined ? sanitizeResources(body.resources) : undefined,
      opponent: body.opponent !== undefined ? (body.opponent?.trim() || null) : undefined,
      homeAway: body.homeAway !== undefined ? (body.homeAway || null) : undefined,
      // The box rides across the series like the opponent does (D5) — a Game only (D3).
      isScrimmage: body.isScrimmage !== undefined ? scrimmageFlagFor(event.eventType, body.isScrimmage) : undefined,
      arrivalTime: body.arrivalTime !== undefined ? (body.arrivalTime?.trim() || null) : undefined,
      startTime,
      endTime,
    });

    // Tags are per-occurrence by design (a coach tags one specific game, not a whole recurring
    // run) — apply only to THIS event id even on a "this & future"/"all" scoped save, rather than
    // silently dropping the edit (updateRepTeamEventSeries has no tagIds concept at all).
    if (body.tagIds !== undefined) {
      const tagIds = await resolveValidTagIds(teamId, ctx.org.id, 'game', body.tagIds);
      if (tagIds === null) {
        return NextResponse.json({ error: 'tagIds must be an array of this team’s existing tag ids' }, { status: 400 });
      }
      await setRepTeamEventTagsOfKind(eventId, 'game', tagIds);
    }

    // Tell families ONCE for the whole series (Chunk D 1.11). One notification, not one per occurrence: a coach shifting
    // a season of practices must not fire twenty emails at every family. It describes THIS event, the occurrence the
    // coach was looking at.
    // ⚖ Scheduling simplicity pass §6b (owner 2026-12-11, reversing walk §657 call 3 "as built"): only when a date's time
    // or place REALLY moved — each date compared before and after the write, the one rule the form shows its tick from —
    // and only when the coach left "Tell connected families" on. It used to tell families whenever the body carried a time
    // or place, which the form always does, so a notes-only series save told everyone.
    const writtenById = new Map(written.map(w => [w.id, w]));
    const nowMs = Date.now();
    const seriesChange = before.some(b => {
      const after = writtenById.get(b.id);
      return !!after && realChange(b, after, nowMs) === 'schedule_change';
    }) ? 'schedule_change' as const : null;
    if (shouldTellFamilies(seriesChange, body)) {
      await notifyFamiliesOfGameUpdate({
        eventId,
        kind: seriesChange,
        actorUserId: ctx.user.id,
      });
    }

    // Every date the edit moved is checked (Ask 5) — warns, never refuses.
    const { clashes, permits } = await clashesForSavedRepEvents(ctx.org.id, team.name, written);
    const refreshed = await getRepTeamEventById(eventId);
    return NextResponse.json({ event: refreshed, clashes, permits });
  }

  const fields: Parameters<typeof updateRepTeamEvent>[1] = {};

  if (body.name !== undefined)        fields.name = body.name?.trim() || undefined;
  if (body.description !== undefined) fields.description = body.description?.trim() || null;
  if (body.startsAt !== undefined)    fields.startsAt = body.startsAt;
  if (body.endsAt !== undefined)      fields.endsAt = body.endsAt || null;
  // Where — the place link (mig 307) and the club-venue links (mig 319) through the one rail above. The form re-sends an
  // unchanged field on every save; a field left alone keeps the part the club booked unless the field no longer offers
  // it (Club schedules Stage 2, `keptMask`: the one rule every writer handed a field and no part uses).
  Object.assign(fields, where.fields);
  if (fields.orgVenueFacilityId !== undefined) {
    fields.sectionMask = keptMask(event.orgVenueFacilityId, event.sectionMask, fields.orgVenueFacilityId, event.fieldSections);
  }
  if (body.arrivalTime !== undefined) fields.arrivalTime = body.arrivalTime?.trim() || null;
  if (body.uniform !== undefined)     fields.uniform = body.uniform?.trim() || null;
  if (body.resources !== undefined)   fields.resources = sanitizeResources(body.resources);
  if (body.opponent !== undefined)    fields.opponent = body.opponent?.trim() || null;
  if (body.homeAway !== undefined)    fields.homeAway = body.homeAway || null;
  // "This is a scrimmage" (mig 306): a Game only (D3, `scrimmageFlagFor`). Editable at any time,
  // before or after a result; the effect on the record is immediate.
  if (body.isScrimmage !== undefined) fields.isScrimmage = scrimmageFlagFor(event.eventType, body.isScrimmage);
  if (body.teamScore !== undefined)     fields.teamScore = body.teamScore != null ? Number(body.teamScore) : null;
  if (body.opponentScore !== undefined) fields.opponentScore = body.opponentScore != null ? Number(body.opponentScore) : null;

  if (body.result !== undefined) {
    const r = body.result;
    if (r !== null && !['win', 'loss', 'tie'].includes(r)) {
      return NextResponse.json({ error: 'result must be win, loss, tie, or null' }, { status: 400 });
    }
    fields.result = r;
  }

  if (body.status !== undefined) {
    const s = body.status;
    if (s !== 'scheduled' && s !== 'cancelled') {
      return NextResponse.json({ error: 'status must be scheduled or cancelled' }, { status: 400 });
    }
    fields.status = s;
  }

  // Session B: on the club's time the rule's fields win over the generic reading above (a home game's side is "home", the
  // name is the product's, the scrimmage box belongs to the kind it is becoming; the way back clears the game's fields).
  if (clubChange) Object.assign(fields, clubChange.fields);

  // Game-Day Mode P1: when a score lands WITHOUT an explicit `result`, derive it server-side —
  // this closes the long-standing gap where API-set scores left `result` NULL (derivation lived
  // only in the schedule page's client, which keeps sending all three fields and is unaffected).
  // Quiet (mid-game) writes deliberately do NOT derive: a running 4–2 in the 3rd is not a "win"
  // yet, and a mid-game result would lie to the Season Record until End game finalizes it.
  if (!quiet && body.result === undefined
      && (fields.teamScore !== undefined || fields.opponentScore !== undefined)) {
    const effectiveTeam = fields.teamScore !== undefined ? fields.teamScore : event.teamScore;
    const effectiveOpp = fields.opponentScore !== undefined ? fields.opponentScore : event.opponentScore;
    fields.result = deriveGameResult(effectiveTeam, effectiveOpp);
  }

  // Game tags — full replace-on-save, same as the create route. Not offered on the series-scope
  // edit above (a coach tags one specific game, not a whole recurring run at once).
  let tagIds: string[] | null = null;
  if (body.tagIds !== undefined) {
    tagIds = await resolveValidTagIds(teamId, ctx.org.id, 'game', body.tagIds);
    if (tagIds === null) {
      return NextResponse.json({ error: 'tagIds must be an array of this team’s existing tag ids' }, { status: 400 });
    }
  }

  /**
   * ⚠ A SESSION TAKEN AT THIS PRACTICE MOVES WITH ITS DAY (development re-evaluation stage 2, C10,
   * 2026-09-15 — reversing Practice Plans §10.2 ruling 1 on its reason). A session is created AT
   * the practice, so a practice whose DAY changes after results were taken is a date correction and
   * the results follow — every attempt re-stamped, the session moved. Check-then-act: the route
   * answers 409 with the linked sessions (id, note, attempt count) unless the body carries
   * `moveSessions: true`, so the coach confirms with the count in front of them. Sessions move
   * FIRST, then the event: a failure
   * between the two leaves the sessions on the new day and the event on the old, which the next save
   * repairs (the sessions already on the new day are not asked about again). A time change on the
   * same day moves nothing. Only a single-occurrence write — a series edit keeps every occurrence's
   * date.
   */
  // ⚖ The club's time (Scheduling simplicity pass, Session A): a move of when or where is asked before anything is written
  // (sessions included); with the club's switch off, time the club didn't give this team is refused. A save that moves
  // nothing, or a cancelled event, is never asked.
  // The form re-sends every field on every save: "moves" means the instant or the place really changes.
  const instant = (v: string | null | undefined) => (v ? Date.parse(wallClockStringToUtc(v) ?? v) : null);
  const movesWhen = (fields.startsAt !== undefined && instant(fields.startsAt) !== instant(event.startsAt))
    || (fields.endsAt !== undefined && instant(fields.endsAt) !== instant(event.endsAt));
  const movesWhere = (fields.orgVenueId !== undefined && (fields.orgVenueId ?? null) !== (event.orgVenueId ?? null))
    || (fields.orgVenueFacilityId !== undefined && (fields.orgVenueFacilityId ?? null) !== (event.orgVenueFacilityId ?? null));
  // One coming back on from cancelled is asked as a new booking is (house league's `gameIsAsked` rule), so cancelling and
  // restoring never steps around the switch (/review 2026-12-07).
  const revives = event.status === 'cancelled' && fields.status !== undefined && fields.status !== 'cancelled';
  if ((movesWhen || movesWhere || revives) && (fields.status ?? event.status) !== 'cancelled') {
    const refused = await coachClubTimeRefusal({
      org: ctx.org, userId: ctx.user.id, team, eventType: event.eventType,
      venueId: fields.orgVenueId !== undefined ? fields.orgVenueId : event.orgVenueId,
      facilityId: fields.orgVenueFacilityId !== undefined ? fields.orgVenueFacilityId : event.orgVenueFacilityId,
      occurrences: [{
        startsAt: fields.startsAt ?? event.startsAt,
        endsAt: fields.endsAt !== undefined ? fields.endsAt : event.endsAt,
      }],
      mode: 'save',
    });
    if (refused) return NextResponse.json({ error: refused, code: 'club_time' }, { status: 409 });
  }

  const nextDay = fields.startsAt ? orgDayKey(fields.startsAt) : null;
  const dayChanges = !!nextDay && nextDay !== orgDayKey(event.startsAt);
  if (dayChanges) {
    const linked = await getRepTeamEvaluationSessionsForEvent(eventId, teamId, programYear.id);
    const moving = linked.filter(s => s.sessionDate !== nextDay);
    if (moving.length > 0) {
      // ⚠ Moving the session is a DEVELOPMENT write — a session's date and every result's date — and
      // the schedule capability alone never opens one (/review, 2026-09-15: the events route would
      // otherwise have let a schedule-only helper re-stamp results by rescheduling). A coach without
      // the Development switch is refused the day change in words, rather than the session being
      // moved for them or silently unlinked behind the coach who recorded it.
      if (!canWriteDevelopment(assignment.capabilities)) {
        return NextResponse.json({
          error: 'A session was recorded at this practice, and moving the practice moves the session and every result in it — that needs the Development switch. Ask your head coach to move it.',
        }, { status: 403 });
      }
      if (body.moveSessions !== true) {
        const counts = await countRepSessionMeasurables(moving.map(s => s.id), teamId);
        return NextResponse.json({
          error: 'A session was recorded at this practice — moving the practice moves the session and every attempt in it.',
          linkedSessions: moving.map(s => ({ id: s.id, note: s.note, sessionDate: s.sessionDate, attemptCount: counts.get(s.id) ?? 0 })),
        }, { status: 409 });
      }
      // One at a time, so a failure leaves at most the sessions before it moved — and those are put
      // back (best effort) before the answer, so the practice and every session at it still share one
      // day rather than one session sitting on a day the practice never reached (/review 2026-09-15).
      const movedSoFar: typeof moving = [];
      for (const s of moving) {
        const moved = await moveRepSessionDate({ session: s, teamId, programYearId: programYear.id, sessionDate: nextDay! });
        if ('error' in moved) {
          for (const back of movedSoFar) {
            await moveRepSessionDate({ session: { ...back, sessionDate: nextDay! }, teamId, programYearId: programYear.id, sessionDate: back.sessionDate });
          }
          return NextResponse.json({ error: moved.error }, { status: moved.status });
        }
        movedSoFar.push(s);
      }
    }
  }

  // Ruling 13: the way back holds only while no score is saved — the guard's write first, then the rest of the save.
  if (clubChange?.turnsBack) {
    const turned = await turnBackGuarded(ctx.org.id, teamId, eventId);
    if (turned === 'score') return NextResponse.json({ error: CLUB_TIME_EVENT_REFUSALS.hasScore, code: 'has_score' }, { status: 409 });
    if (turned === 'already') {
      // A second press of the same turn-back (a double tap, or another device was first): the practice is already what was
      // asked. Answer with it as it stands; the first press ran the rest of the save and told the families, so this one does not.
      return NextResponse.json({ event: (await getRepTeamEventById(eventId)) ?? event, clashes: [], permits: {} });
    }
  }
  // A save with nothing to write (a re-save) answers with the event already read.
  const updated = Object.keys(fields).length ? await updateRepTeamEvent(eventId, fields) : event;
  // B5: the practice is a game now, so a trade or give on it, or a hand-back request, ends (each tells whom it tells).
  if (clubChange?.becomesGame && clubWaiting) {
    await endWaitingOnEvent({ org: ctx.org, teamId, teamName: team.name, teamGroupId: team.groupId ?? null, actorUserId: ctx.user.id, waiting: clubWaiting });
  }
  if (tagIds !== null) {
    await setRepTeamEventTagsOfKind(eventId, 'game', tagIds);
  }

  // ── Tell connected families (Chunk D 1.11; Scheduling simplicity pass §6b, owner 2026-12-11) ──
  // Only the changes a family has to ACT on: it's off, it's back on, its date, start or end time or place moved, or what is
  // on the club's time changed (a practice made a home game, or a practice again). Notes, uniform, tags, arrival time,
  // opponent, attendance and a score stay silent — a family layer that pings on every keystroke is one families mute in a
  // week. Decided by the ONE rule the form shows its tick from (`realChange`), on the event before and after the save, never
  // on what the form sent (it re-sends every field; a date can come back in another text form). And only when the coach
  // left "Tell connected families" on: `notifyFamilies: false` saves the change and tells no one (absent = on).
  //
  // ⚠ A SCORE IS NOT ONE OF THEM (owner, 2026-10-06). A final score used to notify here — from End
  // game AND from a score typed on the Schedule — and it went: a result is something a family
  // looks up, not something they act on. Removed for every path at once, never End game alone: a
  // rule where the slow way of entering a score notified and the bench console didn't would have
  // been backwards. A score message, if one is ever wanted, comes back as a decision of its own.
  //
  // AWAITED deliberately, not fired into `after()`: Amplify has no waitUntil bridge, so
  // post-response work can silently never run (memory: reference_next_after_amplify). The
  // dispatcher never throws, so awaiting it cannot fail the coach's save.
  // A save that moves nothing (a re-save, a notes-only edit) compares equal, so it stays silent.
  const familyUpdateKind = realChange(event, updated, Date.now());

  if (shouldTellFamilies(familyUpdateKind, body)) {
    await notifyFamiliesOfGameUpdate({
      eventId,
      kind: familyUpdateKind,
      actorUserId: ctx.user.id,
    });
  }

  // Edit, move or un-cancel: checked on the server after the save (Asks 4–5), the same line the form showed. Only a
  // write that can move the booking is checked — the bench console's running score, saved every few seconds, must
  // not read the club's bookings each time for a game that hasn't moved.
  const movesBooking = ['startsAt', 'endsAt', 'status', 'orgVenueId', 'orgVenueFacilityId'].some(k => body[k] !== undefined);
  const checks = movesBooking ? await clashesForSavedRepEvents(ctx.org.id, team.name, [updated]) : null;
  return NextResponse.json({ event: updated, clashes: checks?.clashes[updated.id] ?? [], permits: checks?.permits ?? {} });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]' });

export const DELETE = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { assignment, programYear } = resolved;
  // Deleting an event is the WRITE half of the 2026-08-03 schedule split.
  const denied = denyUnless(canManageSchedule(assignment.capabilities), 'You cannot change this schedule.');
  if (denied) return denied;

  const event = await getRepTeamEventById(eventId);
  if (!event || event.programYearId !== programYear.id) {
    return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  }

  // Batch 4: a mirrored tournament game isn't the coach's to delete — and a delete wouldn't stick
  // (the next sync would recreate it, minus their attendance and lineup, which cascade away).
  if (isMirroredEvent(event)) {
    return NextResponse.json(
      { error: `This game comes from ${event.name}. Ask the organizer to remove it from the tournament schedule.` },
      { status: 409 },
    );
  }
  // Club Tier Stage 11a: the club's practice isn't the coach's to delete — they hand it back (its own route), which frees
  // the slot for another team.
  if (isClubSlotEvent(event)) {
    return NextResponse.json(
      { error: CLUB_SLOT_REFUSALS.remove, code: 'club_slot' },
      { status: 409 },
    );
  }

  const url = new URL(req.url);
  const scope = url.searchParams.get('scope') ?? 'one';

  if (event.isRecurring && scope !== 'one') {
    // Identify the recurrence anchor: if this event has a recurrenceParentId it's a child;
    // if not, it is the anchor itself.
    const anchorId = event.recurrenceParentId ?? eventId;

    if (scope === 'all') {
      await deleteRepTeamEventsByRecurrenceParent(anchorId);
      // Also delete the anchor itself
      await deleteRepTeamEvent(anchorId);
    } else if (scope === 'remaining') {
      await deleteRepTeamEventsByRecurrenceParent(anchorId, event.startsAt);
      // Delete the clicked event itself: the parent query only matches CHILDREN (recurrence_parent_id),
      // so when the clicked event IS the anchor it's not caught above; deleting it here is a harmless
      // no-op for a child (already removed). This makes "this & future" from the first occurrence
      // remove it too.
      await deleteRepTeamEvent(eventId);
    } else {
      return NextResponse.json({ error: 'scope must be one, remaining, or all' }, { status: 400 });
    }
  } else {
    // external_tournament: child game slots are cascade-deleted by the DB FK
    await deleteRepTeamEvent(eventId);
  }

  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]' });
