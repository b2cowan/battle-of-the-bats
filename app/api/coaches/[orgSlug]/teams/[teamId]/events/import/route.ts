import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepTeam,
  getActiveRepProgramYear,
  getRepTeamEvents,
  getRepTeamPlaces,
  createRepTeamEvent,
  updateRepTeamEvent,
} from '@/lib/db';
import { matchPlace } from '@/lib/coach-places';
import { matchClubVenue, pickedVenueKinds, whereOf } from '@/lib/where-field';
import { clashesForSavedRepEvents, getClubVenueLibrary } from '@/lib/venue-clash-lookup';
import { clubTimeOpen, clubTimeSeat, coachClubTimeRefusal, readClubTimeQuietly } from '@/lib/club-time-server';
import { clubTimeLine, coachNoun } from '@/lib/club-time-words';
import { repEventBooking, type ClubBooking } from '@/lib/venue-clash';
import { clubVenueFields } from '@/lib/rep-event-where';
import { clashLine, clashLineText } from '@/lib/venue-clash-words';
import type { RepTeamEvent } from '@/lib/types';
import { withObservability } from '@/lib/observability';
import { denyUnless, canManageSchedule } from '@/lib/coach-capabilities';
import { isMirroredEvent } from '@/lib/coach-tournament-games';
import { isClubSlotEvent } from '@/lib/club-slot-event';
import { keptMask } from '@/lib/field-parts';
import { utcToZonedInputs } from '@/lib/timezone';
import {
  reviewScheduleRows, committableScheduleRows, isBlankScheduleRow,
  MAX_SCHEDULE_IMPORT_ROWS,
  type DraftScheduleRow, type ExistingScheduleEvent, type ReviewedScheduleRow,
} from '@/lib/coach-schedule-import';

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

/**
 * Commit a reviewed schedule import (chunk C, P1 #7).
 *
 * The client has already shown the coach a verdict per row. This route **reviews again,
 * independently, against live data** (H2 rule 2) — the schedule may have moved since the preview
 * was built, so a row the client called an add can legitimately become an update here, and only
 * this second verdict is acted on.
 *
 * ⚠ MIRRORED TOURNAMENT GAMES ARE NEVER TOUCHED. They are excluded from the update candidates
 * before matching even runs, so no bulk path can reach one; a row that looks like one comes back
 * as `organizer` for the coach to keep-both or skip (Batch 4 — surfaced, never auto-merged). The
 * response reports how many mirrored rows were left alone so the probe can assert it at the data
 * level rather than trusting the UI.
 *
 * Zero writes is an ERROR, never a quiet success (H2 rule 2). Writes go through the SAME event
 * writers the Add Event form uses, so the wall-clock→UTC conversion (C0) cannot be bypassed by the
 * bulk path (H2 rule 5).
 */
export const POST = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, assignment, programYear } = resolved;
  const denied = denyUnless(
    canManageSchedule(assignment.capabilities),
    'You do not have permission to change the schedule. Ask the head coach to grant it.',
  );
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const submitted: DraftScheduleRow[] = Array.isArray(body?.rows) ? body.rows : [];
  const keepBothRowNumbers: number[] = Array.isArray(body?.keepBothRowNumbers)
    ? body.keepBothRowNumbers.filter((n: unknown) => typeof n === 'number')
    : [];

  const rows = submitted.slice(0, MAX_SCHEDULE_IMPORT_ROWS).filter(r => r && !isBlankScheduleRow(r));
  if (!rows.length) {
    return NextResponse.json({ error: 'There were no rows to import.' }, { status: 400 });
  }

  // Live state, read fresh. Every stored instant is resolved to the ORG'S calendar day and clock
  // before matching, because that is the day the coach's spreadsheet means — a raw UTC slice would
  // put every evening game on the wrong date.
  const liveEvents = await getRepTeamEvents(programYear.id);
  // The team's place book (mig 307): a row whose location matches a place by name takes its link.
  const places = await getRepTeamPlaces(team.id);
  // The club's venues (Club Tier Stage 6a): a row whose location IS one of them by name — and is not one of the
  // team's own places of that name, which wins (nothing is merged) — takes the club link, and its field cell picks
  // the facility. That is what lets the import warn per row: a typed place is never compared.
  // A club venue's own words are the record (the where rail's rule); a field cell that names none of its
  // facilities is kept as the row's words, so nothing the sheet said is lost.
  const club = await getClubVenueLibrary(ctx!.org);
  const clubWhere = (location: string, field: string) => {
    if (!club.inClub || matchPlace(places, location)) return null;
    const hit = matchClubVenue(club.venues, location, field, team.sport);
    return hit ? { ...clubVenueFields(hit.venue, hit.facility), fieldNumber: hit.facility?.name ?? (field.trim() || null) } : null;
  };
  // Club Tier Stage 11a: the club's practices are never an import's to change — only the club moves them (the PATCH
  // route refuses the same writes). A practice row on their day is the coach's own, beside them.
  const clubIds = new Set(liveEvents.filter(isClubSlotEvent).map(e => e.id));
  const existing: ExistingScheduleEvent[] = liveEvents.filter(e => !clubIds.has(e.id)).map(e => {
    const zoned = utcToZonedInputs(e.startsAt);
    return {
      id: e.id,
      eventType: e.eventType,
      day: zoned.date,
      time: zoned.time,
      opponent: e.opponent ?? null,
      name: e.name,
      location: e.location ?? null,
      isMirrored: isMirroredEvent(e),
    };
  });

  const reviewed = reviewScheduleRows(rows, existing, { keepBothRowNumbers });
  const writable = committableScheduleRows(reviewed);

  if (!writable.length) {
    const firstReason = reviewed.find(r => r.reason)?.reason;
    return NextResponse.json(
      {
        error: firstReason
          ? `Nothing could be imported. ${firstReason}`
          : 'Nothing in this sheet could be imported.',
        rows: reviewed,
      },
      { status: 400 },
    );
  }

  // Belt and braces: the reviewer already excludes mirrored rows from update matching, but an
  // update target is re-checked against the live row here so no future change to the reviewer can
  // let a bulk write reach an organizer-owned game.
  const mirroredIds = new Set(existing.filter(e => e.isMirrored).map(e => e.id));

  const results: { rowNumber: number; outcome: string; reason?: string; eventId?: string; clash?: string; permit?: string }[] = [];
  // ⚖ The club's time (Scheduling simplicity pass, Session A): with the club's switch off, a row that puts a game or practice
  // on club time the club didn't give this team is skipped, in the form's own words; the switch is read once, and nothing
  // more while it is on (the default). The seat is read once too: each refused row asks only the club's time.
  const [timeOpen, seat] = await Promise.all([clubTimeOpen(ctx!.org.id), clubTimeSeat(ctx!.org, ctx!.user.id)]);
  const refusedRow = async (eventType: string, startsAt: string | null | undefined, venueId: string | null | undefined, facilityId: string | null | undefined, mode: 'add' | 'save') =>
    timeOpen || !venueId ? null : coachClubTimeRefusal({
      org: ctx!.org, userId: ctx!.user.id, team, eventType, venueId, facilityId, occurrences: [{ startsAt }], mode,
      known: { open: false, seat },
    });
  const saved: RepTeamEvent[] = [];
  let created = 0;
  let updated = 0;

  for (const row of writable) {
    const r = row.resolved!;
    try {
      if (row.outcome === 'update' && row.matchedEventId) {
        if (mirroredIds.has(row.matchedEventId)) {
          results.push({ rowNumber: row.rowNumber, outcome: 'skipped', reason: 'That game belongs to the tournament organizer.' });
          continue;
        }
        if (clubIds.has(row.matchedEventId)) {
          results.push({ rowNumber: row.rowNumber, outcome: 'skipped', reason: 'That practice comes from the club’s schedule. Only the club can move it.' });
          continue;
        }
        // ⚠ An update sets ONLY what the sheet actually carries. A league sheet with just dates
        // and times has no uniform column — writing `null` for every absent cell would silently
        // wipe five fields the coach filled in by hand, on a screen that promised "time changes
        // from 2:00 PM to 6:00 PM". A blank cell means "not in this sheet", never "clear it".
        const changes: Parameters<typeof updateRepTeamEvent>[1] = {};
        // Likewise the time: with no time cell there is nothing to move the game to, and
        // `startsAt` would otherwise resolve to midnight.
        if (row.time.trim()) changes.startsAt = r.startsAt;
        // A row whose location is one of the team's places takes the link, and the place's address
        // and usual field where the sheet is silent (D9) — a whole imported season map-linked at once.
        const place = matchPlace(places, row.location);
        const onClub = clubWhere(row.location, row.field);
        const stored = liveEvents.find(e => e.id === row.matchedEventId);
        if (row.location.trim()) changes.location = row.location.trim();
        if (place) { changes.placeId = place.id; changes.orgVenueId = null; changes.orgVenueFacilityId = null; }
        // A location that names neither a place nor a club venue moved the event off its club venue: a link left
        // under new words would be checked against the diamond it no longer stands on.
        else if (!onClub && row.location.trim() && stored?.orgVenueId) { changes.orgVenueId = null; changes.orgVenueFacilityId = null; }
        if (row.address.trim()) changes.locationAddress = row.address.trim();
        else if (place?.address) changes.locationAddress = place.address;
        if (row.arrival.trim()) changes.arrivalTime = row.arrival.trim();
        if (row.field.trim()) changes.fieldNumber = row.field.trim();
        if (onClub) {
          Object.assign(changes, onClub);
          // A blank field cell is "not in this sheet" here too: an event staying on the same venue keeps its
          // facility. (Moving to another venue can't keep one — it was the old venue's.)
          if (!row.field.trim() && stored?.orgVenueId === onClub.orgVenueId) {
            delete changes.orgVenueFacilityId;
            delete changes.fieldNumber;
          }
        }
        // The same field re-imported keeps the part the club booked while the field still offers it (Club schedules
        // Stage 2, `keptMask`); a new field is whole.
        if (changes.orgVenueFacilityId !== undefined && stored) {
          changes.sectionMask = keptMask(stored.orgVenueFacilityId, stored.sectionMask, changes.orgVenueFacilityId, stored.fieldSections);
        }
        if (row.uniform.trim()) changes.uniform = row.uniform.trim();
        if (r.opponent !== null) changes.opponent = r.opponent;
        if (r.homeAway !== null) changes.homeAway = r.homeAway as 'home' | 'away' | 'neutral';
        // The sheet always carries the kind cell (a row cannot resolve without one), and for a Game
        // that cell IS the scrimmage box — "Scrimmage" ticks it, "Game" clears it.
        if (r.eventType === 'league_game') changes.isScrimmage = r.isScrimmage;

        if (Object.keys(changes).length === 0) {
          results.push({ rowNumber: row.rowNumber, outcome: 'unchanged', eventId: row.matchedEventId });
          continue;
        }
        if (changes.startsAt !== undefined || changes.orgVenueId !== undefined || changes.orgVenueFacilityId !== undefined) {
          const refused = await refusedRow(stored?.eventType ?? r.eventType, changes.startsAt ?? stored?.startsAt,
            changes.orgVenueId !== undefined ? changes.orgVenueId : stored?.orgVenueId,
            changes.orgVenueFacilityId !== undefined ? changes.orgVenueFacilityId : stored?.orgVenueFacilityId, 'save');
          if (refused) { results.push({ rowNumber: row.rowNumber, outcome: 'skipped', reason: refused }); continue; }
        }
        saved.push(await updateRepTeamEvent(row.matchedEventId, changes));
        updated += 1;
        results.push({ rowNumber: row.rowNumber, outcome: 'updated', eventId: row.matchedEventId });
      } else {
        const onClub = clubWhere(row.location, row.field);
        const refused = onClub ? await refusedRow(r.eventType, r.startsAt, onClub.orgVenueId, onClub.orgVenueFacilityId, 'add') : null;
        if (refused) { results.push({ rowNumber: row.rowNumber, outcome: 'skipped', reason: refused }); continue; }
        const event = await createRepTeamEvent({
          programYearId: programYear.id,
          teamId: team.id,
          orgId: ctx!.org.id,
          eventType: r.eventType,
          name: r.name,
          startsAt: r.startsAt,
          ...(onClub ?? {
            location: row.location.trim() || null,
            locationAddress: row.address.trim() || matchPlace(places, row.location)?.address || null,
            placeId: matchPlace(places, row.location)?.id ?? null,
            fieldNumber: row.field.trim() || matchPlace(places, row.location)?.fieldNumber || null,
          }),
          arrivalTime: row.arrival.trim() || null,
          uniform: row.uniform.trim() || null,
          opponent: r.opponent,
          homeAway: (r.homeAway as 'home' | 'away' | 'neutral' | null) ?? null,
          isScrimmage: r.isScrimmage,
        });
        created += 1;
        saved.push(event);
        results.push({ rowNumber: row.rowNumber, outcome: 'created', eventId: event.id });
      }
    } catch {
      // One bad row must not lose the other twenty-nine — record it and carry on.
      results.push({ rowNumber: row.rowNumber, outcome: 'failed', reason: 'We could not save this one.' });
    }
  }

  // A warning per row (Club Tier Stage 6a): every imported booking on one of the club's venues is checked, and the
  // row says who holds the place then. Warns, never refuses — the rows are saved.
  // And whose time each row is on (Scheduling simplicity pass, Session A): the hours the club has, or the club's time not
  // given to this team — the form's own second line, never the word "permit" for a coach (ask 3).
  const asks = saved.flatMap(e => {
    const b = repEventBooking({
      id: e.id, team_id: team.id, event_type: e.eventType, status: e.status, starts_at: e.startsAt, ends_at: e.endsAt,
      org_venue_id: e.orgVenueId, org_venue_facility_id: e.orgVenueFacilityId,
    }, { team: team.name });
    return b ? [b] : [];
  }) as ClubBooking[];
  const [{ clashes }, times] = await Promise.all([
    clashesForSavedRepEvents(ctx!.org.id, team.name, saved),
    readClubTimeQuietly(ctx!.org.id, { kind: 'team', teamId: team.id }, asks, { exempt: seat.exempt }),
  ]);
  for (const r of results) {
    const found = r.eventId ? clashes[r.eventId] : undefined;
    const ev = found && saved.find(e => e.id === r.eventId);
    if (found && ev) {
      r.clash = clashLineText(clashLine(found, {
        sport: team.sport, venueName: ev.location ?? '', facilityName: ev.fieldNumber, kinds: pickedVenueKinds(whereOf(ev), club.venues),
      }));
    }
    const time = r.eventId ? times.get(`rep_event:${r.eventId}`) : undefined;
    const ev2 = time && saved.find(e => e.id === r.eventId);
    const said = ev2 ? clubTimeLine(time, {
      sport: team.sport, booker: team.name, noun: coachNoun(ev2.eventType),
      mode: r.outcome === 'created' ? 'add' : 'save',
    }) : null;
    if (said) r.permit = said.text;
  }

  // "Nothing changed" is a real, honest outcome — importing the same sheet twice is a no-op, not
  // a failure. Only a run where nothing was even ATTEMPTED successfully is an error.
  const unchanged = results.filter(r => r.outcome === 'unchanged').length;
  if (created + updated + unchanged === 0) {
    return NextResponse.json(
      { error: 'Nothing was imported — none of those rows could be saved.', results },
      { status: 400 },
    );
  }

  return NextResponse.json({
    created,
    updated,
    unchanged,
    skipped: reviewed.length - writable.length,
    // Reported so a probe can assert at the DATA level that organizer-owned rows were left alone.
    organizerRowsLeftAlone: reviewed.filter(r => r.outcome === 'organizer').length,
    results,
    rows: reviewed as ReviewedScheduleRow[],
  }, { status: 201 });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/import' });
