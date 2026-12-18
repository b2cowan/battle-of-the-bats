import 'server-only';
/**
 * A CLUB EVENT'S FIELD TIME — the read behind the event window's "Fields for this event" (was "Field time from your permit") (Board Ready Stage 5 Part 2,
 * Session 2; rulings 2, 4, 7, 8; the rules are `lib/club-event-field-time.ts`, the floor is mig 562). Server only, scoped by
 * the caller's proved `orgId`.
 *
 * For a venue and the event's days (club zone): every live slot of every schedule at that venue on those days, with who
 * holds it, and the days the venue is on one of the club's permits. Ruling 8: field time comes only from a schedule's slot;
 * a permit day with no slot says the one line, and a day with neither says nothing (the section is absent).
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { isUuid } from './utils';
import { orgClock } from './club-board-view';
import { addCalendarDays, formatShortWeekdayDate, orgDayKey, zonedWallClockToUtc } from './timezone';
import { HOLDER_EMBEDS, eventIdOf, holdersOf, isEventHolder, isProgramHolder, teamsOnly, type EventEmbed, type ProgramEmbed } from './club-schedule-holders';
import { WHOLE, maskOf, sectionsOf, tickLabel } from './field-parts';
import { readPermitTimes } from './permit-lookup';
import { blockDates } from './permit-time';
import { readEventNames, type EventHeldSlot } from './club-events-server';
import { closureMeeting, closuresShowingIn, heldFacilitiesByDay } from './place-closures-server';
import type { ClubEvent } from './club-events';
import { campDayList } from './club-event-camp';
import { FIELD_TIME_WORDS, eventClosedLine, fieldRows, heldLines, type FieldHolder, type FieldSlot, type FieldTimeDay, type FieldTimeRead, type HeldLine } from './club-event-field-time';

/** At most this many days of field time in one read (an event of several days runs a few; the CHECK allows more). */
const MAX_DAYS = 14;

type SlotRow = {
  id: string; schedule_id: string; facility_id: string | null; section_mask: number | null; starts_at: string; ends_at: string;
  club_schedule_slot_teams: { team_id: string }[] | null; club_schedule_slot_programs: ProgramEmbed; club_schedule_slot_events: EventEmbed;
  club_schedules: { name: string; part_label: string | null } | null;
};

/** Every live slot at the venue on [fromDay, toDay], with its holder in words. */
async function readFieldSlots(orgId: string, venueId: string, fromDay: string, toDay: string): Promise<{ slots: FieldSlot[]; venueName: string }> {
  const fromIso = zonedWallClockToUtc(fromDay, '00:00')!;
  const toIso = zonedWallClockToUtc(addCalendarDays(toDay, 1), '00:00')!;
  const [rows, facilities, venueRead] = await Promise.all([
    fetchAll<SlotRow>((a, b) => supabaseAdmin.from('club_schedule_slots')
      .select(`id, schedule_id, facility_id, section_mask, starts_at, ends_at, ${HOLDER_EMBEDS}, club_schedules!inner(name, part_label)`)
      .eq('org_id', orgId).eq('org_venue_id', venueId).is('removed_at', null)
      .gte('starts_at', fromIso).lt('starts_at', toIso).order('starts_at').order('id').range(a, b)),
    fetchAll<{ id: string; name: string; sections: number | null }>((a, b) => supabaseAdmin.from('org_venue_facilities')
      .select('id, name, sections').eq('org_id', orgId).eq('org_venue_id', venueId).order('id').range(a, b)),
    supabaseAdmin.from('org_venues').select('name').eq('org_id', orgId).eq('id', venueId).maybeSingle(),
  ]);
  if (venueRead.error) throw venueRead.error;
  const venue = venueRead.data;
  const holders = rows.map(r => holdersOf(r));
  const teamIds = [...new Set(holders.flatMap(h => teamsOnly(h)))];
  const eventIds = [...new Set(holders.flatMap(h => h.filter(isEventHolder).map(x => eventIdOf(x)!)))];
  const [teams, events] = await Promise.all([
    fetchAllIn<{ id: string; name: string }>(teamIds, (c, a, b) => supabaseAdmin.from('rep_teams').select('id, name')
      .eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    readEventNames(orgId, eventIds),
  ]);
  const teamName = new Map(teams.map(t => [t.id, t.name]));
  const facility = new Map(facilities.map(f => [f.id, f]));
  const slots = rows.map((r, i): FieldSlot | null => {
    if (!r.club_schedules) return null;
    const h = holders[i];
    const ev = h.find(isEventHolder);
    const holder: FieldHolder = ev ? { kind: 'event', eventId: eventIdOf(ev)!, name: events.get(eventIdOf(ev)!)?.name ?? 'A club event' }
      : h.some(isProgramHolder) ? { kind: 'house_league' }
        : teamsOnly(h).length ? { kind: 'teams', names: teamsOnly(h).map(t => teamName.get(t) ?? 'A team') }
          : { kind: 'open' };
    const f = r.facility_id ? facility.get(r.facility_id) : undefined;
    return {
      slotId: r.id, scheduleId: r.schedule_id, scheduleName: r.club_schedules!.part_label ?? r.club_schedules!.name,
      day: orgDayKey(r.starts_at), facilityId: r.facility_id, facilityName: f?.name ?? (venue?.name as string | undefined) ?? '',
      sections: sectionsOf(f?.sections), mask: maskOf(r.section_mask),
      startMs: Date.parse(r.starts_at), endMs: Date.parse(r.ends_at), holder,
    };
  }).filter((x): x is FieldSlot => !!x);
  return { slots, venueName: (venue?.name as string | undefined) ?? '' };
}

/**
 * A camp's or clinic's sessions as the field-time read takes them (Board Ready Stage 7 C4): field time is offered only on a
 * session's days, at a time that meets that session's — the same fit mig 660's `club_event_fits_slot` holds.
 */
export type FieldTimeSessionAsk = { days: string[]; startTime: string; endTime: string };

/** At most this many distinct session days in one read: a year of meeting days (the route refuses a span past about 400). */
const MAX_SESSION_DAYS = 366;

/** True when a slot meets one of the sessions on its day (club zone wall clock, as mig 660 compares it). */
function slotFitsSessions(slot: FieldSlot, sessions: readonly FieldTimeSessionAsk[]): boolean {
  return sessions.some(s => {
    if (!s.days.includes(slot.day)) return false;
    const from = Date.parse(zonedWallClockToUtc(slot.day, s.startTime)!);
    const to = Date.parse(zonedWallClockToUtc(slot.day, s.endTime)!);
    return slot.startMs < to && slot.endMs > from;
  });
}

/**
 * The window's section for a venue and the event's days. `eventId`: the event being edited (its own slots read ticked).
 * `sessions` (a camp or clinic): only those days, and only a slot that meets a session's time.
 */
export async function readFieldTime(orgId: string, opts: { venueId: string; startsOn: string; endsOn: string; eventId: string | null; sessions?: readonly FieldTimeSessionAsk[] | null }): Promise<FieldTimeRead> {
  if (!isUuid(opts.venueId)) return { shown: false, days: [] };
  const sessions = opts.sessions?.length ? opts.sessions : null;
  const sessionDays = sessions ? [...new Set(sessions.flatMap(s => s.days))].sort().slice(0, MAX_SESSION_DAYS) : null;
  const fromDay = sessionDays ? sessionDays[0] : opts.startsOn;
  const toDay = sessionDays ? sessionDays[sessionDays.length - 1]
    : opts.endsOn > addCalendarDays(opts.startsOn, MAX_DAYS - 1) ? addCalendarDays(opts.startsOn, MAX_DAYS - 1) : opts.endsOn;
  const [{ slots: read, venueName }, permits] = await Promise.all([
    readFieldSlots(orgId, opts.venueId, fromDay, toDay),
    readPermitTimes(orgId, { venueIds: [opts.venueId], fromDay, toDay }),
  ]);
  const sessionDaySet = sessionDays ? new Set(sessionDays) : null;
  const onSessionDay = (d: string) => !sessionDaySet || sessionDaySet.has(d);
  const slots = sessions ? read.filter(s => onSessionDay(s.day)) : read;
  const permitDays = new Set<string>();
  for (const p of permits.permits) {
    for (const b of p.blocks) {
      if (b.venueId !== opts.venueId) continue;
      for (const d of blockDates(p, b)) if (d >= fromDay && d <= toDay && onSessionDay(d)) permitDays.add(d);
    }
  }
  const rows = fieldRows(sessions ? slots.filter(s => slotFitsSessions(s, sessions)) : slots, opts.eventId);
  const days: FieldTimeDay[] = [];
  const dayList = sessionDays ?? [];
  if (!sessionDays) for (let d = opts.startsOn, n = 0; d <= toDay && n < MAX_DAYS; d = addCalendarDays(d, 1), n++) dayList.push(d);
  for (const d of dayList) {
    const onDay = rows.filter(r => r.day === d);
    const slotDay = slots.some(s => s.day === d);
    if (!onDay.length && !slotDay && !permitDays.has(d)) continue;
    // A camp's day whose slots all miss its session times has nothing to offer: no heading with an empty list under it.
    if (sessions && slotDay && !onDay.length) continue;
    days.push({
      day: d, dayWords: formatShortWeekdayDate(d), rows: onDay,
      noSchedule: !slotDay ? FIELD_TIME_WORDS.noSchedule(venueName, formatShortWeekdayDate(d)) : null,
    });
  }
  return { shown: days.length > 0, days };
}


/**
 * Ruling 7's line after a change: the slots the event held before (`before`) and no longer holds, said as one line. A split
 * field's parts at one time read as the whole field. Null when nothing was let go.
 */
export async function letGoLine(orgId: string, before: readonly EventHeldSlot[], after: readonly EventHeldSlot[], moved: 'day' | 'place'): Promise<string | null> {
  const kept = new Set(after.map(s => s.slotId));
  const gone = before.filter(s => !kept.has(s.slotId));
  if (!gone.length) return null;
  const ids = [...new Set(gone.map(s => s.facilityId).filter((x): x is string => !!x))];
  const facilities = ids.length ? await fetchAllIn<{ id: string; name: string; sections: number | null }>(ids, (c, a, b) => supabaseAdmin
    .from('org_venue_facilities').select('id, name, sections').eq('org_id', orgId).in('id', c).order('id').range(a, b)) : [];
  const byId = new Map(facilities.map(f => [f.id, f]));
  const groups = new Map<string, EventHeldSlot[]>();
  for (const s of gone) {
    const k = `${s.facilityId ?? ''}|${s.startsAt}|${s.endsAt}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(s);
  }
  const rows = [...groups.values()].map(list => {
    const s = list[0];
    const f = s.facilityId ? byId.get(s.facilityId) : undefined;
    const sections = sectionsOf(f?.sections);
    const field = f ? (list.length > 1 ? tickLabel(f.name, WHOLE, sections) : f.name) : 'The field';
    return { field, day: formatShortWeekdayDate(orgDayKey(s.startsAt)), from: orgClock(s.startsAt), to: orgClock(s.endsAt) };
  });
  return FIELD_TIME_WORDS.letGo(rows, moved);
}


/**
 * What an event's page says beside its own facts (Part 2): its field time, a line each with its schedule ("Diamond 2,
 * 10:00 a.m.–1:00 p.m." · "From Spring 2027"), and ruling 12's amber line while a closure of its place lasts. ONE read of the
 * slots (the lines and the facilities it holds) and one of the closures. Each is a courtesy: a failure leaves it out, never
 * the page.
 */
export async function eventSideFacts(orgId: string, event: Pick<ClubEvent, 'id' | 'venueId' | 'startsOn' | 'endsOn' | 'cancelledAt' | 'camp'>):
  Promise<{ fieldTime: HeldLine[]; closed: string | null }> {
  if (!event.venueId) return { fieldTime: [], closed: null };
  const [slots, closures] = await Promise.all([
    readFieldSlots(orgId, event.venueId, event.startsOn, event.endsOn).then(r => r.slots)
      .catch(e => { console.error('[event field time] the held lines could not be read:', e); return [] as FieldSlot[]; }),
    closuresShowingIn(orgId, event.startsOn, event.endsOn)
      .catch(e => { console.error('[event field time] the closures could not be read:', e); return []; }),
  ]);
  const mine = slots.filter(s => s.holder.kind === 'event' && s.holder.eventId === event.id);
  const c = closureMeeting(closures, {
    venueId: event.venueId, startsOn: event.startsOn, endsOn: event.endsOn, heldFacilities: heldFacilitiesByDay(mine),
    onlyDays: event.camp ? campDayList(event.camp.sessions) : null,
  });
  // A cancelled event meets no closure (nothing of it happens that day).
  return { fieldTime: heldLines(slots, event.id), closed: c && !event.cancelledAt ? eventClosedLine(event, c) : null };
}
