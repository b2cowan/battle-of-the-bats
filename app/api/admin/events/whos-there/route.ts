import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkClubClashes } from '@/lib/venue-clash-lookup';
import { clashLine, type ClashLine } from '@/lib/venue-clash-words';
import type { ClubBooking } from '@/lib/venue-clash';
import { addCalendarDays, formatStoredDate, isCalendarDate, zonedWallClockToUtc } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import { isClock } from '@/lib/club-schedule-settings';
import type { FacilityType } from '@/lib/types';
import { DEFAULT_BOOKING_MINUTES } from '@/lib/booking-length';

/**
 * WHO IS ON THE VENUE'S FIELDS WHEN THE EVENT IS (Scheduling simplicity pass, Session A, ruling 9 as ruled at A1, owner
 * 2026-12-07). An event has a venue and a typed time, not fields of its own (those are stage 7), so the event window asks,
 * before the save, who is on each of that venue's fields at the event's time — the shared clash sentence, one line per
 * field with a booking. Anyone who opens Events. Read only; warns, never refuses.
 *
 * GET ?orgSlug=&venueId=&startsOn=&endsOn=&startTime=&endTime=&allDay=1[&eventId=]
 *   → { lines: [{ day, dayWords, facilityId, line }] }, earliest day first, the venue's own field order.
 * The event's own field time is never compared with it (one owner never clashes with itself).
 */
export const dynamic = 'force-dynamic';

const DAY = 86_400_000;
const MAX_DAYS = 14;

export const GET = withObservability(async (req: Request) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const orgId = gate.ctx.org.id;
  const q = new URL(req.url).searchParams;
  const venueId = q.get('venueId') ?? '';
  const startsOn = q.get('startsOn') ?? '';
  const endsOn = q.get('endsOn') || startsOn;
  const eventId = q.get('eventId');
  const allDay = q.get('allDay') === '1';
  const startTime = q.get('startTime');
  const endTime = q.get('endTime');
  const none = NextResponse.json({ lines: [] });
  if (!isUuid(venueId) || !isCalendarDate(startsOn) || !isCalendarDate(endsOn) || endsOn < startsOn || (eventId && !isUuid(eventId))) return none;
  // A timed event with no start yet has no time to ask about.
  if (!allDay && !isClock(startTime)) return none;

  try {
    const [venueRes, facilitiesRes] = await Promise.all([
      supabaseAdmin.from('org_venues').select('id, name').eq('org_id', orgId).eq('id', venueId).maybeSingle(),
      supabaseAdmin.from('org_venue_facilities').select('id, name, facility_type, display_order')
        .eq('org_id', orgId).eq('org_venue_id', venueId).order('display_order').order('name'),
    ]);
    if (venueRes.error) throw venueRes.error;
    if (facilitiesRes.error) throw facilitiesRes.error;
    const venue = venueRes.data as { id: string; name: string } | null;
    const facilities = (facilitiesRes.data ?? []) as { id: string; name: string; facility_type: FacilityType }[];
    if (!venue || !facilities.length) return none;

    const owner = `event:${eventId ?? 'new'}`;
    const proposed: (ClubBooking & { day: string })[] = [];
    for (let day = startsOn, n = 0; day <= endsOn && n < MAX_DAYS; day = addCalendarDays(day, 1), n++) {
      const startIso = zonedWallClockToUtc(day, allDay ? '00:00' : startTime!);
      if (!startIso) continue;
      const startMs = Date.parse(startIso);
      const endIso = !allDay && isClock(endTime) ? zonedWallClockToUtc(day, endTime) : null;
      // An all-day event runs to the next midnight in the club's zone (23 or 25 hours on a clock-change day).
      const nextMidnight = allDay ? zonedWallClockToUtc(addCalendarDays(day, 1), '00:00') : null;
      const endMs = allDay ? (nextMidnight ? Date.parse(nextMidnight) : startMs + DAY) : endIso && Date.parse(endIso) > startMs ? Date.parse(endIso) : startMs + DEFAULT_BOOKING_MINUTES * 60_000;
      for (const f of facilities) {
        proposed.push({
          key: `${day}|${f.id}`, day, program: 'event', owner, ownerName: '', kind: 'club_event', startMs, endMs,
          venueId, facilityId: f.id, sectionMask: 0, venueName: venue.name, facilityName: f.name,
        });
      }
    }
    if (!proposed.length) return none;
    const found = await checkClubClashes(orgId, proposed);
    const kinds = facilities.map(f => f.facility_type);
    const lines: { day: string; dayWords: string; facilityId: string; line: ClashLine }[] = [];
    for (const p of proposed) {
      // One line per FIELD: a booking with no field set is the same "busy then" on every one of them, so it is left out
      // here; the field's own bookings are what the event would share the field with.
      const booked = (found.get(p.key) ?? []).filter(x => x.kind === 'booked_by');
      const line = clashLine(booked, { sport: null, venueName: venue.name, facilityName: p.facilityName, kinds });
      if (line) lines.push({ day: p.day, dayWords: formatStoredDate(p.day, { withYear: false }), facilityId: p.facilityId!, line });
    }
    return NextResponse.json({ lines }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: 'We couldn’t check who is there.', code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/whos-there' });
