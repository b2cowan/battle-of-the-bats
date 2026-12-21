/**
 * venue-library-server.ts (server-only — touches supabaseAdmin) — Club Tier Stage 6b, Ask 9.
 *
 * Two jobs the Venue library's route needs and nothing else does:
 *
 *   1. `readVenueUsage` — WHAT BOOKS EACH VENUE. Every booking that links one of the club's venues: rep events and
 *      tryout days (mig 319), house-league games and practices (mig 229), and a tournament's copy that still carries
 *      the library link (`diamonds.source_org_venue_id`, kept by clone and import-from-past since 6a — S6-04) with
 *      its games. It answers the table's "Booked by this season", the window's section, each facility's upcoming
 *      count, and — past bookings included — whether the venue may be deleted at all (`anyBooking`).
 *
 *   2. `carryWordsForward` — A RENAME REACHES THE UPCOMING BOOKINGS THAT LINK IT, and only those. A club venue's words
 *      are COPIED onto a booking (6a's `clubVenueFields`; house league's derived "Venue — Facility"), which is what
 *      keeps the family calendar and the Maps link reading without a join. So renaming "Diamond 2" to "Diamond 2
 *      (big)" rewrites the copy on every booking that starts now or later; a past booking keeps the name it was
 *      played under, as the coach's place book's "Also update the upcoming events" does (`updateUpcomingEventsForPlace`,
 *      the precedent this follows to the column). It writes the rows directly — no route, no notice: the place didn't
 *      move, so nobody is told (the drawing's ruling). A tournament keeps its own copy, untouched.
 *
 * Multi-tenant: every read and write is scoped by the club's `org_id`, or by the club's own venue / facility ids (which
 * the caller has proved are this club's), and a tournament copy counts only when its tournament is this club's.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { isLiveSeasonStatus } from './season-live';
import { tournamentToday } from './timezone';
import { formatPartLocation, formatVenueLocation } from './venue-label';
import { legalMasks, sectionsOf, type FieldSections } from './field-parts';
import { bookingsEmailProblem, duplicateFacilityName, type VenueHold, type VenueUsage } from './venue-library';
import { FACILITY_TYPES, type FacilityType } from './types';
import { isProvinceCode } from './canadian-provinces';

/** A typed value, trimmed, or null when blank or not a string. */
export const libraryText = (v: unknown): string | null => (typeof v === 'string' ? v.trim() || null : null);
/** A province's two letters, or null for anything else (mig 667: optional, never refused). */
export const libraryProvince = (v: unknown): string | null => (isProvinceCode(v) ? v : null);
/** A facility kind the library knows, or 'other'. */
export const libraryFacilityKind = (v: unknown): FacilityType => (FACILITY_TYPES.includes(v as FacilityType) ? (v as FacilityType) : 'other');

export type LibraryVenueDraft = {
  name?: unknown; address?: unknown; province?: unknown; notes?: unknown; bookingsEmail?: unknown;
  facilities?: { name?: unknown; facilityType?: unknown; sections?: unknown }[] | unknown;
};

/**
 * ⚖ ONE VENUE PER NAME (Scheduling end to end Stage 6, S6·5, owner 2026-11-30; mig 575's `org_venues_name_once` is the floor):
 * the Venue library refuses a second venue with the same name — trimmed, any case, archived venues included (bring that one
 * back instead) — on add and on rename. Two venues of one name made a permit test and a picker ambiguous.
 * Returns the refusal's words, or null when the name is free. `exceptId` = the venue being renamed.
 */
export async function venueNameRefusal(orgId: string, name: string, exceptId?: string | null): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('org_venues').select('id, name, is_active').eq('org_id', orgId);
  if (error) throw error;
  const key = name.trim().toLowerCase();
  const twin = (data ?? []).find(v => v.id !== exceptId && String(v.name).trim().toLowerCase() === key);
  if (!twin) return null;
  return twin.is_active ? VENUE_NAME_WORDS.taken(String(twin.name)) : VENUE_NAME_WORDS.takenArchived(String(twin.name));
}

/** The words of the same-name refusal (settled by /marketing, owner 2026-11-30). */
export const VENUE_NAME_WORDS = {
  taken: (name: string) => `There’s already a venue called “${name}”. Give this one another name.`,
  takenArchived: (name: string) => `“${name}” is already on the Venues tab, archived. Bring it back instead of adding it again.`,
};

/** The database's floor said in the same words (a second add raced past the check). */
export const isVenueNameTaken = (e: { code?: string; message?: string } | null | undefined) =>
  e?.code === '23505' && /org_venues_name_once/.test(e.message ?? '');

/**
 * ADD VENUE — the ONE add (Club Tier Stage 6b's "the four things every add a venue asks": Name, Address, its facilities,
 * Notes). The Venue library's route (behind its save rule) and the Events place's "＋ Add a venue" (Board Ready Stage 5 Part 1
 * ask 10, behind `opensEvents`: anyone who opens Events may add a venue this way) both call it, so a venue added from either
 * is the same record. Changing or archiving a venue stays the library's alone. A half-added venue (its facilities refused)
 * is taken back. The caller has proved `orgId` is the signed-in person's club.
 */
export async function addLibraryVenue(orgId: string, data: LibraryVenueDraft | null | undefined):
  Promise<{ ok: true; id: string; name: string; address: string | null; province: string | null } | { ok: false; status: number; code: string; error: string }> {
  const name = libraryText(data?.name);
  if (!name) return { ok: false, status: 400, code: 'name_required', error: 'Give the venue a name.' };
  const facilities = (Array.isArray(data?.facilities) ? data.facilities as { name?: unknown; facilityType?: unknown; sections?: unknown }[] : [])
    .map(f => ({ name: libraryText(f.name), facilityType: libraryFacilityKind(f.facilityType), sections: sectionsOf(f.sections) }))
    .filter((f): f is { name: string; facilityType: FacilityType; sections: FieldSections } => !!f.name);
  const twice = duplicateFacilityName(facilities.map(f => f.name));
  if (twice) return { ok: false, status: 400, code: 'facility_name_taken', error: `Two facilities can’t both be called “${twice}”.` };
  const bookingsEmail = libraryText(data?.bookingsEmail);
  const emailProblem = bookingsEmailProblem(bookingsEmail);
  if (emailProblem) return { ok: false, status: 400, code: 'bookings_email', error: emailProblem };
  const taken = await venueNameRefusal(orgId, name);
  if (taken) return { ok: false, status: 409, code: 'venue_name_taken', error: taken };
  const { data: venue, error } = await supabaseAdmin.from('org_venues').insert({
    org_id: orgId, name, address: libraryText(data?.address), province: libraryProvince(data?.province), notes: libraryText(data?.notes), bookings_email: bookingsEmail, is_active: true,
  }).select('id, name, address, province').single();
  if (isVenueNameTaken(error)) return { ok: false, status: 409, code: 'venue_name_taken', error: VENUE_NAME_WORDS.taken(name) };
  if (error) throw error;
  if (facilities.length) {
    const { error: fErr } = await supabaseAdmin.from('org_venue_facilities').insert(facilities.map((f, i) => ({
      org_venue_id: venue.id, org_id: orgId, name: f.name, facility_type: f.facilityType, display_order: i, sections: f.sections,
    })));
    if (fErr) {
      // The venue alone would be a half-added record: take it back and say so.
      await supabaseAdmin.from('org_venues').delete().eq('id', venue.id).eq('org_id', orgId);
      throw fErr;
    }
  }
  return { ok: true, id: venue.id as string, name: venue.name as string, address: (venue.address as string | null) ?? null, province: (venue.province as string | null) ?? null };
}

/** A season or tournament that has finished no longer books "this season". */
const FINISHED = new Set(['completed', 'archived']);

type RepRow = { org_venue_id: string; org_venue_facility_id: string | null; team_id: string; program_year_id: string; starts_at: string | null; status: string | null };
type LeagueRow = { org_venue_id: string; org_venue_facility_id: string | null; season_id: string; scheduled_at: string | null; status: string | null };
type CopyRow = { id: string; source_org_venue_id: string; tournament_id: string; tournaments: { id: string; name: string; status: string } };
type FacilityCopyRow = { id: string; source_org_facility_id: string };
type GameRow = { id: string; diamond_id: string; venue_facility_id: string | null; game_date: string | null; status: string | null };

function emptyUsage(facilityIds: readonly string[]): VenueUsage {
  return {
    anyBooking: false, held: null, teams: [], seasons: [], tournaments: [], everTeams: [], everSeasons: [], everTournaments: [],
    facilities: Object.fromEntries(facilityIds.map(id => [id, { upcoming: 0, anyBooking: false }])),
  };
}

const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });

/**
 * Who books each of the club's venues. `venues` are the club's own (the caller read them by `org_id`). A failed read
 * THROWS — the library never shows "Nothing booked" for a venue it could not read, which would offer a Delete that
 * strips its bookings (S6-08's quiet loss, back through a read failure).
 */
export async function readVenueUsage(
  orgId: string,
  venues: readonly { id: string; facilityIds: readonly string[] }[],
  now: Date = new Date(),
): Promise<Record<string, VenueUsage>> {
  const out: Record<string, VenueUsage> = Object.fromEntries(venues.map(v => [v.id, emptyUsage(v.facilityIds)]));
  if (!venues.length) return out;
  const venueIds = venues.map(v => v.id);
  const facilityIds = venues.flatMap(v => v.facilityIds);
  const venueOfFacility = new Map(venues.flatMap(v => v.facilityIds.map(f => [f, v.id] as const)));
  const nowIso = now.toISOString();
  const today = tournamentToday(now);

  const [repRows, tryoutRows, gameRows, practiceRows, copies, facilityCopies] = await Promise.all([
    fetchAll<RepRow>((a, b) => supabaseAdmin.from('rep_team_events')
      .select('org_venue_id, org_venue_facility_id, team_id, program_year_id, starts_at, status')
      .eq('org_id', orgId).not('org_venue_id', 'is', null).order('id').range(a, b)),
    fetchAll<RepRow>((a, b) => supabaseAdmin.from('rep_tryout_sessions')
      .select('org_venue_id, org_venue_facility_id, team_id, program_year_id, starts_at, status')
      .eq('org_id', orgId).not('org_venue_id', 'is', null).order('id').range(a, b)),
    fetchAll<LeagueRow>((a, b) => supabaseAdmin.from('league_games')
      .select('org_venue_id, org_venue_facility_id, season_id, scheduled_at, status')
      .eq('org_id', orgId).not('org_venue_id', 'is', null).order('id').range(a, b)),
    fetchAll<LeagueRow>((a, b) => supabaseAdmin.from('league_practices')
      .select('org_venue_id, org_venue_facility_id, season_id, scheduled_at, status')
      .eq('org_id', orgId).not('org_venue_id', 'is', null).order('id').range(a, b)),
    fetchAllIn<CopyRow>(venueIds, (c, a, b) => supabaseAdmin.from('diamonds')
      .select('id, source_org_venue_id, tournament_id, tournaments!inner(id, name, status, org_id)')
      .in('source_org_venue_id', c).eq('tournaments.org_id', orgId).order('id').range(a, b)),
    fetchAllIn<FacilityCopyRow>(facilityIds, (c, a, b) => supabaseAdmin.from('venue_facilities')
      .select('id, source_org_facility_id').in('source_org_facility_id', c).order('id').range(a, b)),
  ]);

  const [games, teams, years, seasons] = await Promise.all([
    fetchAllIn<GameRow>(copies.map(d => d.id), (c, a, b) => supabaseAdmin.from('games')
      .select('id, diamond_id, venue_facility_id, game_date, status').in('diamond_id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string }>([...repRows, ...tryoutRows].map(r => r.team_id), (c, a, b) => supabaseAdmin
      .from('rep_teams').select('id, name').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; status: string }>([...repRows, ...tryoutRows].map(r => r.program_year_id), (c, a, b) => supabaseAdmin
      .from('rep_program_years').select('id, status').in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string; status: string }>([...gameRows, ...practiceRows].map(r => r.season_id), (c, a, b) => supabaseAdmin
      .from('league_seasons').select('id, name, status').in('id', c).order('id').range(a, b)),
  ]);
  const teamName = new Map(teams.map(t => [t.id, t.name]));
  const yearLive = new Map(years.map(y => [y.id, isLiveSeasonStatus(y.status)]));
  const season = new Map(seasons.map(s => [s.id, s]));

  // Per venue, accumulated as sets / counts, then written out sorted.
  type Acc = { teams: Set<string>; everTeams: Set<string>; seasons: Map<string, { games: number; practices: number }>; everSeasons: Set<string>; tournaments: Map<string, number>; everTournaments: Set<string> };
  const acc = new Map<string, Acc>(venueIds.map(id => [id, { teams: new Set(), everTeams: new Set(), seasons: new Map(), everSeasons: new Set(), tournaments: new Map(), everTournaments: new Set() }]));
  const facility = (venueId: string, facilityId: string | null, upcoming: boolean) => {
    const f = facilityId ? out[venueId]?.facilities[facilityId] : undefined;
    if (!f) return;
    f.anyBooking = true;
    if (upcoming) f.upcoming += 1;
  };

  for (const r of [...repRows, ...tryoutRows]) {
    const a = acc.get(r.org_venue_id);
    if (!a) continue;
    out[r.org_venue_id].anyBooking = true;
    const name = teamName.get(r.team_id) ?? 'A team';
    a.everTeams.add(name);
    const live = r.status !== 'cancelled';
    if (live && yearLive.get(r.program_year_id)) a.teams.add(name);
    facility(r.org_venue_id, r.org_venue_facility_id, live && !!r.starts_at && r.starts_at >= nowIso);
  }
  for (const [rows, kind] of [[gameRows, 'games'], [practiceRows, 'practices']] as const) {
    for (const r of rows) {
      const a = acc.get(r.org_venue_id);
      if (!a) continue;
      out[r.org_venue_id].anyBooking = true;
      const s = season.get(r.season_id);
      if (s) a.everSeasons.add(s.name);
      // A cancelled or postponed league booking holds no slot (house league's own rule); it still holds the venue's name.
      const live = r.status !== 'cancelled' && r.status !== 'postponed';
      if (s && live && !FINISHED.has(s.status)) {
        const u = a.seasons.get(s.id) ?? { games: 0, practices: 0 };
        u[kind] += 1;
        a.seasons.set(s.id, u);
      }
      facility(r.org_venue_id, r.org_venue_facility_id, live && !!r.scheduled_at && r.scheduled_at >= nowIso);
    }
  }

  // A tournament that imported the venue holds it (its copy's link would be cleared by a delete), games or not.
  const copyOf = new Map(copies.map(d => [d.id, d]));
  const libraryFacilityOfCopy = new Map(facilityCopies.map(f => [f.id, f.source_org_facility_id]));
  for (const d of copies) {
    const a = acc.get(d.source_org_venue_id);
    if (!a) continue;
    out[d.source_org_venue_id].anyBooking = true;
    a.everTournaments.add(d.tournaments.name);
    if (!FINISHED.has(d.tournaments.status) && !a.tournaments.has(d.tournament_id)) a.tournaments.set(d.tournament_id, 0);
  }
  for (const g of games) {
    const d = copyOf.get(g.diamond_id);
    if (!d) continue;
    const a = acc.get(d.source_org_venue_id)!;
    const live = g.status !== 'cancelled';
    if (live && a.tournaments.has(d.tournament_id)) a.tournaments.set(d.tournament_id, a.tournaments.get(d.tournament_id)! + 1);
    const libFacility = g.venue_facility_id ? libraryFacilityOfCopy.get(g.venue_facility_id) ?? null : null;
    if (libFacility && venueOfFacility.get(libFacility) === d.source_org_venue_id) {
      facility(d.source_org_venue_id, libFacility, live && !!g.game_date && g.game_date >= today);
    }
  }

  const tournamentName = new Map(copies.map(d => [d.tournament_id, d.tournaments.name]));
  for (const [venueId, a] of acc) {
    const u = out[venueId];
    u.teams = [...a.teams].sort(byName);
    u.everTeams = [...a.everTeams].sort(byName);
    u.everSeasons = [...a.everSeasons].sort(byName);
    u.everTournaments = [...a.everTournaments].sort(byName);
    u.seasons = [...a.seasons].map(([id, n]) => ({ id, name: season.get(id)?.name ?? 'House league', ...n })).sort((x, y) => byName(x.name, y.name));
    u.tournaments = [...a.tournaments].map(([id, n]) => ({ id, name: tournamentName.get(id) ?? 'A tournament', games: n })).sort((x, y) => byName(x.name, y.name));
  }

  // What keeps a venue or facility though nothing books it — the SAME two questions the route's refusals ask, so the
  // window never offers a Delete or a ✕ the save refuses. Asked only where no booking has already answered.
  // ONE question for the window and the delete (`venueHold`, guarded by club-stage6b-screens-guard), the club's events included.
  const [venueHolds, heldFacilities] = await Promise.all([
    Promise.all(venueIds.filter(id => !out[id].anyBooking).map(async id => ({ id, hold: await venueHold(orgId, id) }))),
    facilityHolds(orgId, facilityIds.filter(id => !out[venueOfFacility.get(id)!].facilities[id].anyBooking)),
  ]);
  for (const { id, hold } of venueHolds) {
    if (!hold) continue;
    out[id].held = hold;
    out[id].anyBooking = true;
  }
  for (const id of heldFacilities.keys()) out[venueOfFacility.get(id)!].facilities[id].anyBooking = true;
  return out;
}

/**
 * What of the club's own planning keeps this venue: a permit's block, a club schedule's block or slot, or a date off
 * that names it (mig 488: "no parks named" is All venues, so a delete that took its last park would widen the date off
 * to every park). Each of those links refuses the delete in the database. And one of the club's own events, past included
 * (Board Ready Stage 5, mig 556): its link is ON DELETE SET NULL, so it is this question, not the database, that keeps the
 * venue (archived, never deleted) and its name on the event.
 */
export async function venueHold(orgId: string, venueId: string): Promise<VenueHold | null> {
  const head = (table: string, column = 'id') =>
    supabaseAdmin.from(table).select(column, { count: 'exact', head: true }).eq('org_id', orgId).eq('org_venue_id', venueId);
  const [permit, block, slot, off, event] = await Promise.all([
    head('org_time_blocks').not('permit_id', 'is', null),
    head('org_time_blocks').not('schedule_id', 'is', null),
    head('club_schedule_slots'),
    head('org_time_date_off_venues', 'date_off_id'),
    head('club_events'),
  ]);
  for (const r of [permit, block, slot, off, event]) if (r.error) throw r.error;
  if (permit.count) return 'permit';
  if (block.count || slot.count) return 'schedule';
  if (off.count) return 'date_off';
  return event.count ? 'event' : null;
}

/** Which of these facilities a permit or a club schedule holds (its block names it, or a slot stands on it). */
export async function facilityHolds(orgId: string, facilityIds: readonly string[]): Promise<Map<string, 'permit' | 'schedule'>> {
  const answers = await Promise.all(facilityIds.map(async id => {
    const [block, slot] = await Promise.all([
      supabaseAdmin.from('org_time_block_facilities').select('facility_id, org_time_blocks!inner(permit_id)')
        .eq('org_id', orgId).eq('facility_id', id).limit(1),
      supabaseAdmin.from('club_schedule_slots').select('facility_id').eq('org_id', orgId).eq('facility_id', id).limit(1),
    ]);
    if (block.error) throw block.error;
    if (slot.error) throw slot.error;
    const first = block.data?.[0] as unknown as { org_time_blocks: { permit_id: string | null } | null } | undefined;
    const hold = first?.org_time_blocks?.permit_id ? 'permit' as const : first || slot.data?.length ? 'schedule' as const : null;
    return { id, hold };
  }));
  return new Map(answers.flatMap(a => (a.hold ? [[a.id, a.hold] as const] : [])));
}

/** Does any booking — past or upcoming, cancelled or not — hold this venue (or, given, this facility)? */
export async function venueIsBooked(orgId: string, venueId: string): Promise<boolean> {
  const head = (table: string) => supabaseAdmin.from(table).select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('org_venue_id', venueId);
  const [rep, tryout, game, practice, copy] = await Promise.all([
    head('rep_team_events'), head('rep_tryout_sessions'), head('league_games'), head('league_practices'),
    supabaseAdmin.from('diamonds').select('id, tournaments!inner(org_id)', { count: 'exact', head: true })
      .eq('source_org_venue_id', venueId).eq('tournaments.org_id', orgId),
  ]);
  for (const r of [rep, tryout, game, practice, copy]) if (r.error) throw r.error;
  return [rep, tryout, game, practice, copy].some(r => (r.count ?? 0) > 0);
}

/** Which of these facilities any booking holds — past or upcoming, a tournament copy included. Existence only: one row each. */
export async function facilitiesBooked(orgId: string, facilityIds: readonly string[]): Promise<Set<string>> {
  const checks = facilityIds.flatMap(id => [
    ...(['rep_team_events', 'rep_tryout_sessions', 'league_games', 'league_practices'] as const).map(t =>
      supabaseAdmin.from(t).select('id').eq('org_id', orgId).eq('org_venue_facility_id', id).limit(1).then(r => ({ id, r }))),
    supabaseAdmin.from('venue_facilities').select('id').eq('source_org_facility_id', id).limit(1).then(r => ({ id, r })),
  ]);
  const booked = new Set<string>();
  for (const { id, r } of await Promise.all(checks)) {
    if (r.error) throw r.error;
    if (r.data?.length) booked.add(id);
  }
  return booked;
}

/**
 * Which of these fields have a booking STILL TO COME on one of their parts (Club schedules Stage 2, round 2 Ask 7 A; owner
 * 2026-11-25: past bookings never lock). The database's own question (`org_venue_facility_parts_booked`, mig 541), so the
 * window's locked select, the route's refusal and the trigger can never disagree. Ask only about split fields: a field not
 * split has no part to book.
 */
export async function facilitiesWithPartsBooked(facilityIds: readonly string[]): Promise<Set<string>> {
  const answers = await Promise.all([...new Set(facilityIds)].map(id =>
    supabaseAdmin.rpc('org_venue_facility_parts_booked', { p_facility: id }).then(r => ({ id, r }))));
  const out = new Set<string>();
  for (const { id, r } of answers) {
    if (r.error) throw r.error;
    if (r.data === true) out.add(id);
  }
  return out;
}

/**
 * Carry the library's words forward onto the UPCOMING bookings that link the venue (see the header), given the venue's
 * FINAL words — the names this save will write. ⚠ The route calls it BEFORE it writes the library's own rows (/review 6b):
 * written after them, a failure in between left the library renamed and the bookings not, and the retry — seeing no change
 * any more — never carried. This way a failure leaves the library's old words, so the retry sees the change again; the
 * carry is idempotent. Returns how many booking rows took new words.
 */
export async function carryWordsForward(orgId: string, venueId: string, final: {
  name: string; address: string | null; facilities: readonly { id: string; name: string; sections?: FieldSections }[];
}, changed: { venueName: boolean; address: boolean; facilityIds: readonly string[] }, now: Date = new Date()): Promise<number> {
  if (!changed.venueName && !changed.address && !changed.facilityIds.length) return 0;
  const nowIso = now.toISOString();
  const stamp = { updated_at: nowIso };
  const writes: PromiseLike<{ data: unknown[] | null; error: unknown }>[] = [];
  const renamed = final.facilities.filter(f => changed.facilityIds.includes(f.id));

  // A rep booking keeps three copies: the venue's name, its address, the facility's name.
  for (const table of ['rep_team_events', 'rep_tryout_sessions'] as const) {
    const repPatch: Record<string, unknown> = {};
    if (changed.venueName) repPatch.location = final.name;
    if (changed.address) repPatch.location_address = final.address;
    if (Object.keys(repPatch).length) {
      writes.push(supabaseAdmin.from(table).update({ ...repPatch, ...stamp })
        .eq('org_id', orgId).eq('org_venue_id', venueId).gte('starts_at', nowIso).select('id'));
    }
    for (const f of renamed) {
      writes.push(supabaseAdmin.from(table).update({ field_number: f.name, ...stamp })
        .eq('org_id', orgId).eq('org_venue_id', venueId).eq('org_venue_facility_id', f.id).gte('starts_at', nowIso).select('id'));
    }
  }

  // House league keeps ONE line, "Venue — Facility" (lib/venue-label.ts): a renamed venue rewrites every upcoming line
  // on it, a renamed facility only that facility's. It keeps no address.
  if (changed.venueName || renamed.length) {
    // A split field's line carries its part after a comma ("Venue — Field 1, side A", Club schedules Stage 2): one line per
    // part it offers, each written only onto the bookings on that part. A field not split is one line, as before parts.
    const fieldLines = (f: { id: string; name: string; sections?: FieldSections }) => {
      const sections = f.sections ?? 1;
      return sections === 1
        ? [{ facilityId: f.id, text: formatVenueLocation(final.name, f.name) }]
        : legalMasks(sections).map(mask => ({ facilityId: f.id, mask, text: formatPartLocation(final.name, f.name, mask, sections) }));
    };
    const lines: { facilityId: string | null; mask?: number; text: string }[] = changed.venueName
      ? [{ facilityId: null, text: final.name }, ...final.facilities.flatMap(fieldLines)]
      : renamed.flatMap(fieldLines);
    for (const table of ['league_games', 'league_practices'] as const) {
      for (const line of lines) {
        let q = supabaseAdmin.from(table).update({ location: line.text, ...stamp })
          .eq('org_id', orgId).eq('org_venue_id', venueId).gte('scheduled_at', nowIso);
        q = line.facilityId ? q.eq('org_venue_facility_id', line.facilityId) : q.is('org_venue_facility_id', null);
        if (line.mask !== undefined) q = q.eq('section_mask', line.mask);
        writes.push(q.select('id'));
      }
    }
  }
  // A club event (Board Ready Stage 5, mig 556) keeps the venue's name and address, and no facility: an event that hasn't
  // ended yet (its last day today or later, club zone) takes the new words; a past one keeps the name it was held under.
  const eventPatch: Record<string, unknown> = {};
  // Trimmed to the event's own limits (mig 556), as an event's first copy is (lib/club-events-server.ts).
  if (changed.venueName) eventPatch.location = final.name.slice(0, 200);
  if (changed.address) eventPatch.location_address = final.address ? final.address.slice(0, 300) : null;
  if (Object.keys(eventPatch).length) {
    // A CANCELLED event with money still to go back keeps the words it was held under: nobody is coming and Move this event refuses it,
    // so the paid-event guard (mig 592) would refuse this write, after the library's own check (which skips cancelled events) passed.
    // A cancelled event with nothing outstanding takes the new words like any other, so "Put it back" later shows the right place.
    const { data: cancelled, error: ce } = await supabaseAdmin.from('club_events').select('id')
      .eq('org_id', orgId).eq('org_venue_id', venueId).not('cancelled_at', 'is', null).gte('ends_on', tournamentToday(now));
    if (ce) throw ce;
    const owing = await Promise.all((cancelled ?? []).map(c => supabaseAdmin.rpc('club_event_priced_standing', { p_event: c.id as string })));
    const skip = (cancelled ?? []).filter((_, i) => Number(owing[i].data) > 0).map(c => c.id as string);
    let q = supabaseAdmin.from('club_events').update({ ...eventPatch, ...stamp })
      .eq('org_id', orgId).eq('org_venue_id', venueId).gte('ends_on', tournamentToday(now));
    if (skip.length) q = q.not('id', 'in', `(${skip.join(',')})`);
    writes.push(q.select('id'));
  }

  // The rows each write touches are disjoint (a table, a venue, a facility), so the writes run together.
  let moved = 0;
  for (const r of await Promise.all(writes)) {
    if (r.error) throw r.error;
    moved += r.data?.length ?? 0;
  }
  return moved;
}
