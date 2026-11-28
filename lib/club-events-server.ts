import 'server-only';
/**
 * A CLUB'S OWN EVENTS — the reads and writes (Board Ready Stage 5, Part 1; mig 556). Server only (supabaseAdmin bypasses row
 * security, so every query here is scoped by the caller's proved `orgId`: this is the tenant wall).
 *
 * The venue is the rep booking shape (`clubVenueFields`' first half): the library venue's id plus a copy of its name and
 * address, taken from the club's OWN active venue at save time — a venue id from another club, or an archived one, is refused
 * (a stored event whose venue was archived since keeps it until the venue is changed). Nothing here sends email (ask 9) or
 * writes the Audit log (ask 14).
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { isUuid } from './utils';
import { checkEventDraft, clockOf, type ClubEvent, type ClubEventDraft, type ClubEventKind, type EventFieldErrors } from './club-events';
import { EVENTS_WORDS as W } from './club-events-words';

type Row = {
  id: string; name: string; kind: ClubEventKind; starts_on: string; ends_on: string; all_day: boolean;
  start_time: string | null; end_time: string | null; org_venue_id: string | null; location: string;
  location_address: string | null; shown_to: 'everyone' | 'staff'; about: string | null; cancelled_at: string | null;
};
const COLUMNS = 'id, name, kind, starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, location_address, shown_to, about, cancelled_at';

const mapRow = (r: Row): ClubEvent => ({
  id: r.id, name: r.name, kind: r.kind, startsOn: r.starts_on, endsOn: r.ends_on, allDay: r.all_day,
  startTime: clockOf(r.start_time), endTime: clockOf(r.end_time), venueId: r.org_venue_id, location: r.location,
  locationAddress: r.location_address, shownTo: r.shown_to, about: r.about, cancelledAt: r.cancelled_at ?? null,
});

/** Every one of the club's events (the list groups them; a club keeps tens, not thousands). */
export async function readClubEvents(orgId: string): Promise<ClubEvent[]> {
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS)
    .eq('org_id', orgId).order('starts_on').order('id').range(a, b));
  return rows.map(mapRow);
}

/** One of the club's events, or null when it isn't this club's (or is gone). */
export async function readClubEvent(orgId: string, id: string): Promise<ClubEvent | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin.from('club_events').select(COLUMNS).eq('org_id', orgId).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? mapRow(data as Row) : null;
}

/** The venue's words as an event keeps them: trimmed to the event's own limits (mig 556: 200 and 300), since the library's columns
 *  have none — a long name or address never refuses an event, or a library rename that carries forward (/review 2026-11-27). */
export const EVENT_LOCATION_MAX = 200;
export const EVENT_ADDRESS_MAX = 300;
const eventWords = (id: string, name: string, address: string | null) =>
  ({ id, name: name.slice(0, EVENT_LOCATION_MAX), address: address ? address.slice(0, EVENT_ADDRESS_MAX) : null });

/** The club's own active venue, with the words an event copies. Null for another club's, an archived one, or none. */
async function libraryVenue(orgId: string, venueId: string): Promise<{ id: string; name: string; address: string | null } | null> {
  if (!isUuid(venueId)) return null;
  const { data, error } = await supabaseAdmin.from('org_venues').select('id, name, address')
    .eq('org_id', orgId).eq('id', venueId).eq('is_active', true).maybeSingle();
  if (error) throw error;
  return data ? eventWords(data.id as string, data.name as string, (data.address as string | null) ?? null) : null;
}

export type SaveEventResult = { ok: true; event: ClubEvent } | { ok: false; errors: EventFieldErrors } | { ok: false; notFound: true };

/** Add an event (create asks: the window's "Add event"). */
export async function addClubEvent(orgId: string, userId: string | null, draft: ClubEventDraft): Promise<SaveEventResult> {
  const checked = checkEventDraft(draft);
  if (!checked.ok) return checked;
  const venue = await libraryVenue(orgId, checked.value.venueId);
  if (!venue) return { ok: false, errors: { venueId: W.check.venueGone } };
  const v = checked.value;
  const { data, error } = await supabaseAdmin.from('club_events').insert({
    org_id: orgId, name: v.name, kind: v.kind, starts_on: v.startsOn, ends_on: v.endsOn, all_day: v.allDay,
    start_time: v.startTime, end_time: v.endTime, org_venue_id: venue.id, location: venue.name, location_address: venue.address,
    shown_to: v.shownTo, about: v.about, created_by: userId,
  }).select(COLUMNS).single();
  if (error) throw error;
  return { ok: true, event: mapRow(data as Row) };
}

/**
 * Change an event (edit saves as you go, ask 3): the whole draft is proved each time, so a field that would leave the event
 * unwhole is held with its words and nothing is written. Every field can change, the kind included; a stored kind Part 1
 * doesn't offer keeps its kind. The venue's words are copied again only when the venue changes (a rename reaches an upcoming
 * event through the library's own carry), so an archived venue an event already holds stays.
 */
export async function changeClubEvent(orgId: string, id: string, draft: ClubEventDraft): Promise<SaveEventResult> {
  // Only what the save needs (each autosave asks): the kind it may keep, and the venue it holds.
  if (!isUuid(id)) return { ok: false, notFound: true };
  const { data: held, error: readError } = await supabaseAdmin.from('club_events')
    .select('kind, org_venue_id, location, location_address').eq('org_id', orgId).eq('id', id).maybeSingle();
  if (readError) throw readError;
  if (!held) return { ok: false, notFound: true };
  const existing = {
    kind: held.kind as ClubEventKind, venueId: held.org_venue_id as string | null,
    location: held.location as string, locationAddress: held.location_address as string | null,
  };
  const checked = checkEventDraft(draft, { allowKind: existing.kind });
  if (!checked.ok) return checked;
  const v = checked.value;
  let where: { org_venue_id: string | null; location: string; location_address: string | null } = {
    org_venue_id: existing.venueId, location: existing.location, location_address: existing.locationAddress,
  };
  if (v.venueId !== existing.venueId) {
    const venue = await libraryVenue(orgId, v.venueId);
    if (!venue) return { ok: false, errors: { venueId: W.check.venueGone } };
    where = { org_venue_id: venue.id, location: venue.name, location_address: venue.address };
  }
  const { data, error } = await supabaseAdmin.from('club_events').update({
    name: v.name, kind: v.kind, starts_on: v.startsOn, ends_on: v.endsOn, all_day: v.allDay, start_time: v.startTime,
    end_time: v.endTime, ...where, shown_to: v.shownTo, about: v.about, updated_at: new Date().toISOString(),
  }).eq('org_id', orgId).eq('id', id).select(COLUMNS).maybeSingle();
  if (error) throw error;
  return data ? { ok: true, event: mapRow(data as Row) } : { ok: false, notFound: true };
}

/** Delete an event (ask 4: delete only in Part 1; nothing else hangs off an event yet). True when a row went. */
export async function deleteClubEvent(orgId: string, id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  const { data, error } = await supabaseAdmin.from('club_events').delete().eq('org_id', orgId).eq('id', id).select('id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/** The club's active venues for the window's Where list (name over address; archived ones are hidden). */
export async function readEventVenues(orgId: string): Promise<{ id: string; name: string; address: string | null }[]> {
  const rows = await fetchAll<{ id: string; name: string; address: string | null }>((a, b) => supabaseAdmin.from('org_venues')
    .select('id, name, address').eq('org_id', orgId).eq('is_active', true).order('name').order('id').range(a, b));
  return rows.map(r => ({ id: r.id, name: r.name, address: r.address ?? null }));
}

// ── Field time (Part 2, mig 562): the slots an event holds ──────────────────────────────────────────────────────────

/** One slot a club event holds, with the event's name and who it is shown to. */
export interface EventHeldSlot {
  slotId: string; eventId: string; eventName: string; shownTo: 'everyone' | 'staff';
  scheduleId: string; startsAt: string; endsAt: string; venueId: string; facilityId: string | null; sectionMask: number;
}

type HeldRow = {
  slot_id: string; event_id: string;
  club_events: { name: string; shown_to: 'everyone' | 'staff' } | null;
  club_schedule_slots: { schedule_id: string; starts_at: string; ends_at: string; org_venue_id: string; facility_id: string | null; section_mask: number | null } | null;
};
const HELD_SELECT = 'slot_id, event_id, club_events!inner(name, shown_to), club_schedule_slots!inner(schedule_id, starts_at, ends_at, org_venue_id, facility_id, section_mask, removed_at)';
const heldOf = (r: HeldRow): EventHeldSlot | null => (r.club_events && r.club_schedule_slots ? {
  slotId: r.slot_id, eventId: r.event_id, eventName: r.club_events.name, shownTo: r.club_events.shown_to,
  scheduleId: r.club_schedule_slots.schedule_id, startsAt: r.club_schedule_slots.starts_at, endsAt: r.club_schedule_slots.ends_at,
  venueId: r.club_schedule_slots.org_venue_id, facilityId: r.club_schedule_slots.facility_id, sectionMask: r.club_schedule_slots.section_mask ?? 0,
} : null);

/**
 * Every slot the club's events hold that starts in [fromIso, toIso] — the clash pool's field time (ruling 10) and the
 * permit's Booked (ruling 6). A slot taken off its schedule (`removed_at`) holds nothing. A cancelled event holds nothing
 * (its rows go when it is cancelled, mig 562).
 */
export async function readEventFieldTimeIn(orgId: string, fromIso: string, toIso: string): Promise<EventHeldSlot[]> {
  const rows = await fetchAll<HeldRow>((a, b) => supabaseAdmin.from('club_schedule_slot_events').select(HELD_SELECT)
    .eq('org_id', orgId).is('club_schedule_slots.removed_at', null)
    .gte('club_schedule_slots.starts_at', fromIso).lte('club_schedule_slots.starts_at', toIso)
    .order('slot_id').range(a, b));
  return rows.map(heldOf).filter((x): x is EventHeldSlot => !!x);
}

/** The slots these events hold (the event window, its page, the calendar), by event. */
export async function readEventFieldTime(orgId: string, eventIds: readonly string[]): Promise<Map<string, EventHeldSlot[]>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  const out = new Map<string, EventHeldSlot[]>();
  if (!ids.length) return out;
  const rows = await fetchAll<HeldRow>((a, b) => supabaseAdmin.from('club_schedule_slot_events').select(HELD_SELECT)
    .eq('org_id', orgId).in('event_id', ids).is('club_schedule_slots.removed_at', null).order('slot_id').range(a, b));
  for (const h of rows.map(heldOf)) if (h) (out.get(h.eventId) ?? out.set(h.eventId, []).get(h.eventId)!).push(h);
  for (const list of out.values()) list.sort((x, y) => x.startsAt.localeCompare(y.startsAt) || x.slotId.localeCompare(y.slotId));
  return out;
}

/** The names of these events, and whether each is cancelled (a schedule's holder line, Give it to). */
export async function readEventNames(orgId: string, eventIds: readonly string[]): Promise<Map<string, { name: string; cancelled: boolean }>> {
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (!ids.length) return new Map();
  const { data, error } = await supabaseAdmin.from('club_events').select('id, name, cancelled_at').eq('org_id', orgId).in('id', ids);
  if (error) throw error;
  return new Map((data ?? []).map(r => [r.id as string, { name: r.name as string, cancelled: !!r.cancelled_at }]));
}

/**
 * The club's events Give it to may offer on a schedule: not cancelled, at one of these venues, on a day in [fromDay, toDay]
 * (club zone). The window offers each slot only the events on its own day at its own venue (ruling 4, the drawing's tab 3).
 */
export async function readGivableEvents(orgId: string, venueIds: readonly string[], fromDay: string, toDay: string):
  Promise<{ id: string; name: string; startsOn: string; endsOn: string; venueId: string; allDay: boolean; startTime: string | null; endTime: string | null }[]> {
  const venues = [...new Set(venueIds)].filter(isUuid);
  if (!venues.length) return [];
  const rows = await fetchAll<{ id: string; name: string; starts_on: string; ends_on: string; org_venue_id: string; all_day: boolean; start_time: string | null; end_time: string | null }>((a, b) =>
    supabaseAdmin.from('club_events').select('id, name, starts_on, ends_on, org_venue_id, all_day, start_time, end_time')
      .eq('org_id', orgId).in('org_venue_id', venues).is('cancelled_at', null)
      .lte('starts_on', toDay).gte('ends_on', fromDay).order('starts_on').order('id').range(a, b));
  return rows.map(r => ({ id: r.id, name: r.name, startsOn: r.starts_on, endsOn: r.ends_on, venueId: r.org_venue_id,
    allDay: r.all_day, startTime: clockOf(r.start_time), endTime: clockOf(r.end_time) }));
}

/** The window's ticks (ruling 4): the event holds exactly these slots. The database refuses a slot that isn't open or doesn't
 *  fit (mig 562 `club_event_hold_set`); its code comes back as is. */
export async function setEventFieldTime(orgId: string, eventId: string, slotIds: readonly string[]):
  Promise<{ ok: true } | { ok: false; code: string; slotId?: string }> {
  const { data, error } = await supabaseAdmin.rpc('club_event_hold_set', { p_org: orgId, p_event: eventId, p_slots: [...new Set(slotIds)] });
  if (error) throw error;
  const out = data as { ok: boolean; code?: string; slotId?: string };
  return out.ok ? { ok: true } : { ok: false, code: out.code ?? 'refused', ...(out.slotId ? { slotId: out.slotId } : {}) };
}

/**
 * Cancel an event, or put it back (Part 2 ruling 11). Cancelling lets go of its field time (mig 562's trigger, which names the
 * event on each slot); putting it back brings none of it back. Nobody is emailed. The event as it now stands, or null when it
 * isn't this club's. A second press changes nothing (a cancelled event keeps the first cancel's time).
 */
export async function setEventCancelled(orgId: string, id: string, cancelled: boolean): Promise<ClubEvent | null> {
  if (!isUuid(id)) return null;
  const q = supabaseAdmin.from('club_events')
    .update({ cancelled_at: cancelled ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', id);
  const { data, error } = await (cancelled ? q.is('cancelled_at', null) : q.not('cancelled_at', 'is', null)).select(COLUMNS).maybeSingle();
  if (error) throw error;
  return data ? mapRow(data as Row) : readClubEvent(orgId, id);
}

/**
 * The club's events meeting [fromDay, toDay] for the club calendar (Part 2 ruling 7), cancelled ones included (struck
 * through), each with the slots it holds and their schedule's name. Every event of the club is read whoever is shown it:
 * the calendar shows club events only to someone who opens Events (`calendarPrograms`), and Club staff events never leave
 * the admin's calendar (no public read reaches this).
 */
export async function readCalendarEvents(orgId: string, fromDay: string, toDay: string): Promise<{ event: ClubEvent; held: (EventHeldSlot & { scheduleName: string })[] }[]> {
  const rows = await fetchAll<Row>((a, b) => supabaseAdmin.from('club_events').select(COLUMNS)
    .eq('org_id', orgId).lte('starts_on', toDay).gte('ends_on', fromDay).order('starts_on').order('id').range(a, b));
  const events = rows.map(mapRow);
  if (!events.length) return [];
  const held = await readEventFieldTime(orgId, events.filter(e => !e.cancelledAt).map(e => e.id));
  const scheduleIds = [...new Set([...held.values()].flat().map(h => h.scheduleId))];
  // parts-ok: by id, the exact schedules an event's slots stand on; a part is named by its own label ("From Time added Nov 16").
  const names = scheduleIds.length
    ? await fetchAll<{ id: string; name: string; part_label: string | null }>((a, b) => supabaseAdmin.from('club_schedules')
      .select('id, name, part_label').eq('org_id', orgId).in('id', scheduleIds).order('id').range(a, b))
    : [];
  const nameOf = new Map(names.map(s => [s.id, s.part_label ?? s.name]));
  return events.map(event => ({ event, held: (held.get(event.id) ?? []).map(h => ({ ...h, scheduleName: nameOf.get(h.scheduleId) ?? '' })) }));
}
