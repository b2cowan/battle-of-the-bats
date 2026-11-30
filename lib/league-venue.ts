/**
 * league-venue.ts (server-only — touches supabaseAdmin)
 *
 * The two server rails for house-league venues:
 *
 * 1. {@link resolveLeagueVenueSelection} — the ONLY way a venue reference gets onto a league
 *    game or practice. Validates the picked venue/surface against the ORG venue library
 *    (league fields reference `org_venues` DIRECTLY — owner decision 2026-08-08, no
 *    per-season copies) and DERIVES the display string, so `location` can never disagree
 *    with the reference. Free text survives only when nothing is picked.
 *
 * 2. {@link checkLeagueBookings} — the save-time clash check. Fetches the org-wide booking
 *    pool (games AND practices, all seasons — one booking pool, owner decision 2026-08-08)
 *    around the proposed window and reports conflicts, split into blocking (structured
 *    match) and warnings (typed-text match), with human-readable messages.
 *
 * Multi-tenant: the pool query is `.eq('org_id', …)` on both tables, and the selection
 * resolver rejects any venue/facility not owned by the org — text matching is looser than
 * id matching, so nothing from another org may ever enter the comparison set.
 */

import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { ORG_TIME_ZONE } from './timezone';
import { formatPartLocation } from './venue-label';
import {
  findLeagueBookingConflicts,
  isBlockingConflict,
  keptPart,
  type LeagueBooking,
  type LeagueBookingConflict,
} from './league-schedule-conflict';
import { DEFAULT_BOOKING_MINUTES } from './booking-length';
import { proveLibraryVenue } from './venue-clash-lookup';
import { maskProp, WHOLE, type FieldSections } from './field-parts';

// Pure end-time resolution lives with the engine (unit-testable); routes import it from here.
export { resolveEndInstant } from './league-schedule-conflict';

// ---------------------------------------------------------------------------
// Venue selection → validated refs + derived display string
// ---------------------------------------------------------------------------

export interface LeagueVenueSelection {
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The part it keeps (`keptPart`): 0 unless an edit leaves a part's booking on its own field. */
  sectionMask: number;
  /** How the picked field splits (1 with none): a series edit asks `keptPart` of each of its rows. */
  fieldSections: FieldSections;
  /** Derived "Venue — Facility" (", side A" after a kept part) when picked; the trimmed typed text otherwise. */
  location: string | null;
  /** The picked venue's and field's names, so {@link onPart} can say another part. */
  venueName?: string;
  facilityName?: string | null;
}

/** The selection on another part of its field (a game placed on side time, `placeGame`): the mask and its words. */
export function onPart(v: LeagueVenueSelection, sectionMask: number): LeagueVenueSelection {
  if (sectionMask === v.sectionMask || !v.venueName || !v.facilityName) return v;
  return { ...v, sectionMask, location: formatPartLocation(v.venueName, v.facilityName, sectionMask, v.fieldSections) };
}

export type LeagueVenueSelectionResult =
  | { ok: true; value: LeagueVenueSelection }
  | { ok: false; error: string };

export async function resolveLeagueVenueSelection(args: {
  orgId: string;
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
  /** Typed free text — used ONLY when no venue is picked. */
  locationText?: string | null;
  /** An edit: the row as stored, so a booking left on its own field keeps its part (`keptPart`). Absent on a new one. */
  stored?: { org_venue_facility_id: string | null; section_mask: number | null };
}): Promise<LeagueVenueSelectionResult> {
  const { orgId, orgVenueId, orgVenueFacilityId, locationText } = args;

  if (!orgVenueId) {
    if (orgVenueFacilityId) {
      return { ok: false, error: 'A surface cannot be picked without its venue.' };
    }
    const text = locationText?.trim() || null;
    return { ok: true, value: { orgVenueId: null, orgVenueFacilityId: null, sectionMask: WHOLE, fieldSections: 1, location: text } };
  }

  // The tenant check is the library's ONE proof (Club Tier Stage 6a, shared with the rep teams' resolver); the
  // refusals keep house league's own words.
  const proof = await proveLibraryVenue(orgId, orgVenueId, orgVenueFacilityId ?? null);
  // "not found" for a foreign org's venue too — don't confirm it exists.
  if (!proof.ok) return { ok: false, error: proof.missing === 'venue' ? 'Venue not found.' : 'Surface not found at that venue.' };
  const facilityId = proof.facility?.id ?? null;
  const fieldSections = proof.facility?.sections ?? 1;
  const sectionMask = args.stored ? keptPart(args.stored, facilityId, fieldSections) : WHOLE;
  return {
    ok: true,
    value: {
      orgVenueId: proof.venue.id,
      orgVenueFacilityId: facilityId,
      sectionMask,
      fieldSections,
      // Same shape resolveGameVenueLabel renders for tournaments — one label everywhere; a kept part after a comma.
      location: proof.facility
        ? formatPartLocation(proof.venue.name, proof.facility.name, sectionMask, proof.facility.sections)
        : proof.venue.name,
      venueName: proof.venue.name,
      facilityName: proof.facility?.name ?? null,
    },
  };
}

export { keptPart } from './league-schedule-conflict';

// ---------------------------------------------------------------------------
// Save-time clash check against the org-wide pool
// ---------------------------------------------------------------------------

export interface LeagueConflictReport {
  /** Label of the proposed booking that clashes (matters for bulk saves). */
  proposedLabel: string;
  partnerKind: 'game' | 'practice';
  partnerLabel: string;
  /** ISO instant of the partner booking's start. */
  partnerStartsAt: string | null;
  /** …and its end (null = no end recorded: the one booking length applies). The refusal line says the range. */
  partnerEndsAt: string | null;
  /** The surface both bookings are on, as displayed. */
  fieldLabel: string;
  /** 'text' = both sides carry the same typed name rather than a picked field. */
  matchedOn: 'facility' | 'venue' | 'text';
  message: string;
}

export interface LeagueBookingCheck {
  blocking: LeagueConflictReport[];
  warnings: LeagueConflictReport[];
  /** The pool could not be read, so the lists above say nothing. Only the Generate check reads it (it must not read clean);
   *  every save keeps its shipped policy of proceeding on an empty pool. */
  unread?: boolean;
}

/** Row shape shared by the two pool queries. */
export interface PoolRow {
  id: string;
  status: string;
  scheduled_at: string | null;
  ends_at?: string | null;
  org_venue_id: string | null;
  org_venue_facility_id: string | null;
  /** The part of a split field (mig 541; 0 = whole): side A beside side B is no clash. */
  section_mask: number | null;
  location: string | null;
  /** A game's division game time (mig 409): a game on THIS slot is the slot's own use (Scheduling end to end S5·3c). */
  slot_use_id?: string | null;
  home_team_id?: string;
  away_team_id?: string;
  team_id?: string;
}

export interface LeaguePool { games: PoolRow[]; practices: PoolRow[] }

const POOL_COLUMNS = 'id, status, scheduled_at, ends_at, org_venue_id, org_venue_facility_id, section_mask, location';
const readPoolGames = (orgId: string, from: string, to: string) =>
  fetchAll<PoolRow>((a, b) => supabaseAdmin.from('league_games').select(`${POOL_COLUMNS}, slot_use_id, home_team_id, away_team_id`)
    .eq('org_id', orgId).neq('status', 'cancelled').neq('status', 'postponed')
    .gte('scheduled_at', from).lte('scheduled_at', to).order('id').range(a, b));
const readPoolPractices = (orgId: string, from: string, to: string) =>
  fetchAll<PoolRow>((a, b) => supabaseAdmin.from('league_practices').select(`${POOL_COLUMNS}, team_id`)
    .eq('org_id', orgId).neq('status', 'cancelled')
    .gte('scheduled_at', from).lte('scheduled_at', to).order('id').range(a, b));

/**
 * THE LEAGUE'S OWN BOOKING POOL, read one way for everyone who judges against it: the save's booking check below (the same
 * two reads, each kept if the other fails) and the open-times rule (lib/league-open-times-server.ts, Scheduling end to end
 * S5·3c), so "what the save refuses" and "what the list leaves off" can never be two reads. Every org's league game that is
 * on or played and every practice not cancelled, any season, starting inside [from, to], paged (a select stops at 1,000
 * rows without an error). Throws on a failed read.
 */
export async function readLeagueBookingPool(orgId: string, from: string, to: string): Promise<LeaguePool> {
  const [games, practices] = await Promise.all([readPoolGames(orgId, from, to), readPoolPractices(orgId, from, to)]);
  return { games, practices };
}

function report(
  proposed: LeagueBooking,
  conflict: LeagueBookingConflict,
): LeagueConflictReport {
  const { partner, matchedOn } = conflict;
  const fieldLabel = partner.location ?? proposed.location ?? 'the same surface';
  const when = partner.startsAt
    ? new Date(partner.startsAt).toLocaleString('en-CA', {
        timeZone: ORG_TIME_ZONE,
        weekday: 'short', month: 'short', day: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true,
      })
    : 'an unknown time';
  const partnerNoun = partner.kind === 'practice' ? 'practice' : 'game';
  const typedNote = matchedOn === 'text'
    ? ' Both entries use the same typed location name — if these are different places, no action is needed.'
    : '';
  return {
    proposedLabel: proposed.label ?? 'This booking',
    partnerKind: partner.kind,
    partnerLabel: partner.label ?? `another ${partnerNoun}`,
    partnerStartsAt: partner.startsAt ?? null,
    partnerEndsAt: partner.endsAt ?? null,
    fieldLabel,
    matchedOn,
    message:
      `${proposed.label ?? 'This booking'} overlaps ${partner.label ?? `another ${partnerNoun}`}`
      + ` (${partnerNoun}, ${when}) on ${fieldLabel}.${typedNote}`,
  };
}

/**
 * Check proposed bookings against everything the org has scheduled — games and practices,
 * every season — inside the proposed time range (padded a day each side), PLUS against each
 * other (two rows inside one bulk save can clash; the tournament import learned this the
 * hard way).
 *
 * `excludeGameIds` / `excludePracticeIds`: the rows being edited, so a reschedule never
 * conflicts with its own stored version.
 */
export async function checkLeagueBookings(args: {
  orgId: string;
  proposed: LeagueBooking[];
  excludeGameIds?: string[];
  excludePracticeIds?: string[];
}): Promise<LeagueBookingCheck> {
  const { orgId, proposed, excludeGameIds = [], excludePracticeIds = [] } = args;
  const empty: LeagueBookingCheck = { blocking: [], warnings: [] };

  const starts = proposed
    .map(b => (b.startsAt ? Date.parse(b.startsAt) : NaN))
    .filter(ms => !Number.isNaN(ms));
  if (!starts.length) return empty;

  const DAY = 24 * 60 * 60_000;
  const rangeStart = new Date(Math.min(...starts) - DAY).toISOString();
  const rangeEnd = new Date(
    Math.max(...starts) + DEFAULT_BOOKING_MINUTES * 60_000 + DAY,
  ).toISOString();

  // A half that could not be read: proceed on what was, flagged (the shipped policy; only Generate reads `unread`).
  const [games, practices] = await Promise.allSettled([readPoolGames(orgId, rangeStart, rangeEnd), readPoolPractices(orgId, rangeStart, rangeEnd)]);
  const unread = games.status === 'rejected' || practices.status === 'rejected';

  const gameRows = (games.status === 'fulfilled' ? games.value : []).filter(r => !excludeGameIds.includes(r.id));
  const practiceRows = (practices.status === 'fulfilled' ? practices.value : []).filter(r => !excludePracticeIds.includes(r.id));

  // Resolve team names once, for readable partner labels.
  const teamIds = new Set<string>();
  for (const r of gameRows) { if (r.home_team_id) teamIds.add(r.home_team_id); if (r.away_team_id) teamIds.add(r.away_team_id); }
  for (const r of practiceRows) { if (r.team_id) teamIds.add(r.team_id); }
  const teamName = new Map<string, string>();
  if (teamIds.size) {
    const { data: teams } = await supabaseAdmin
      .from('league_teams')
      .select('id, name')
      .in('id', [...teamIds]);
    for (const t of teams ?? []) teamName.set(t.id, t.name);
  }

  const pool: LeagueBooking[] = [
    ...gameRows.map((r): LeagueBooking => ({
      id: r.id, kind: 'game',
      startsAt: r.scheduled_at, endsAt: r.ends_at ?? null, status: r.status,
      orgVenueId: r.org_venue_id, orgVenueFacilityId: r.org_venue_facility_id, ...maskProp(r.section_mask),
      location: r.location,
      label: `${teamName.get(r.home_team_id ?? '') ?? 'Home'} vs ${teamName.get(r.away_team_id ?? '') ?? 'Away'}`,
    })),
    ...practiceRows.map((r): LeagueBooking => ({
      id: r.id, kind: 'practice',
      startsAt: r.scheduled_at, endsAt: r.ends_at ?? null, status: r.status,
      orgVenueId: r.org_venue_id, orgVenueFacilityId: r.org_venue_facility_id, ...maskProp(r.section_mask),
      location: r.location,
      label: `${teamName.get(r.team_id ?? '') ?? 'Team'} practice`,
    })),
  ];

  const result: LeagueBookingCheck = { blocking: [], warnings: [] };
  if (unread) result.unread = true;
  const seen = new Set<string>();

  proposed.forEach((b, i) => {
    // Siblings in the same save are part of each booking's pool (minus itself).
    const siblings = proposed.filter((_, j) => j !== i);
    for (const conflict of findLeagueBookingConflicts(b, [...pool, ...siblings])) {
      // One report per unordered pair, so a sibling clash isn't listed twice.
      const pairKey = [`${b.kind}:${b.id}`, `${conflict.partner.kind}:${conflict.partner.id}`]
        .sort().join('|');
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);
      const r = report(b, conflict);
      (isBlockingConflict(conflict) ? result.blocking : result.warnings).push(r);
    }
  });

  return result;
}
