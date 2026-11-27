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
  location_address: string | null; shown_to: 'everyone' | 'staff'; about: string | null;
};
const COLUMNS = 'id, name, kind, starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, location_address, shown_to, about';

const mapRow = (r: Row): ClubEvent => ({
  id: r.id, name: r.name, kind: r.kind, startsOn: r.starts_on, endsOn: r.ends_on, allDay: r.all_day,
  startTime: clockOf(r.start_time), endTime: clockOf(r.end_time), venueId: r.org_venue_id, location: r.location,
  locationAddress: r.location_address, shownTo: r.shown_to, about: r.about,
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
