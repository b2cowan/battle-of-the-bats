import 'server-only';
import { seasonGameSlots } from './league-time-server';
import { gameSlotsAt, onPracticeTime } from './league-season-calendar';
import { CHANGES_TO_SEND_WORDS as W, PLACING_WORDS as PW } from './league-schedule-words';
import { readClubTime } from './club-time-server';
import { clubTimeLine, clubTimeRefusalWords } from './club-time-words';
import { refusesSave, type ClubTime } from './club-time';
import { windowOf } from './venue-clash';

/** Why a hand placing was refused: `outside_time` (house league's time that isn't the division's, or no date) opens Stage 5's
 *  open times; `club_time` (the club's time it didn't give house league, with the club's switch off) opens them too;
 *  `typed_place` (no venue from the library) does not. */
export type PlacingCode = 'outside_time' | 'club_time' | 'typed_place';

/** One answer per booking, for house league (`lib/club-time.ts`): the season is the booker. THROWS on a failed read — a
 *  refusal never reads clean when it could not look. */
async function leagueClubTime(orgId: string, seasonId: string, venueId: string, facilityId: string | null,
  occurrences: readonly { startsAt: string; endsAt: string | null }[]): Promise<(ClubTime | null)[]> {
  // A missing end is the one booking length (the clash rule's own `windowOf`).
  const asks = occurrences.map((o, i) => ({ key: `p${i}`, venueId, facilityId, ...(windowOf(o.startsAt, o.endsAt) ?? { startMs: NaN, endMs: NaN }) }));
  const answers = await readClubTime(orgId, { kind: 'league', seasonId }, asks, { exempt: false });
  return asks.map(a => answers.get(a.key) ?? null);
}
import { supabaseAdmin } from './supabase-admin';
import { maskOf } from './field-parts';
import { readSlotsUsedByHand } from './league-open-times-server';
import { spansOverlap, usedByOther } from './league-team-facts';

/**
 * WHERE A GAME MAY GO (House League 9d-2b, ruling 9d2b·B; the 9d2·3 amendment). A game placed on one of its division's
 * game-time slots — the same start, venue and facility as a slot the club gave the division for games — links to it
 * (`league_games.slot_use_id`, the use's key), so the club moving that time moves the game with it (9d2·13).
 *   · Whoever may place anywhere (`houseLeagueAccess().placeAnywhere`: the owner and admin who give the club's time, or
 *     anyone who runs the season on a plan with no club's schedule) puts a game anywhere; off the time, it has no link.
 *   · A league admin on a plan with the club's schedule places a game ONLY on its division's game time: anything else is
 *     refused, in words that point at House league's time (dividing it is the league admin's own job, 9d2·15).
 * Asked only when a game's when or where changes and it is on: a score, a note, a postpone or a cancel places nothing.
 * ⚖ RULING 10, NARROWED AGAIN (Scheduling simplicity pass, Session A, ask 2, owner 2026-12-07; replaces S6·1's whole-venue
 *   refusal): a league admin's game OFF the division's game time is asked whose time it is (`lib/club-time.ts`) on the FIELD
 *   and HOURS a permit holds:
 *     · not the club's time (no permit on that field, outside its hours, a date off) → free, no link (only a date off is said);
 *     · the club's time it didn't give house league → free and told, or refused when the club's switch is off (`club_time`,
 *       the shared sentence);
 *     · house league's time that isn't this division's game time (another division's, undivided, practice time) → refused in
 *       house league's own words (`outside_time`; A2, owner 2026-12-07: dividing it is the league admin's own job).
 *   A typed place is refused (S6·4b): no test can match it. The read THROWS. Stage 6's codes stay: `outside_time` and
 *   `club_time` open Stage 5's open times, `typed_place` does not.
 *
 * ⚖ THE SIDE FOLLOWS THE TIME (owner 2026-11-27, the 2E part 1 review's question A). The pickers offer whole fields (round 2
 * Ask 1 A: house league never splits a field), so the part comes from the club time the game lands on, as the generator
 * takes it: the game's own part when that time is there and free, otherwise the first of the field's parts there that no
 * other game holds. A move from side A onto side B's time is side B; a game picked on a whole field onto time that is only
 * sides takes side A (or B when A is taken). When every one is taken it keeps the first, and the booking check that
 * follows refuses it by name. The answer's `sectionMask` is the part the save writes and checks.
 */
export async function placeGame(p: {
  orgId: string;
  seasonId: string;
  divisionId: string;
  divisionName: string;
  scheduledAt: string | null;
  /** The game's end (Stage 8): a game is on a slot when it sits inside it, and a slot is taken only where another game
   *  overlaps this one. */
  endsAt: string | null;
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The part the game keeps (`keptPart`); absent = the whole field. */
  sectionMask?: number;
  /** The game being moved: its own link never makes its time taken. Absent on a new game. */
  gameId?: string;
  placeAnywhere: boolean;
  /** The season's sport, for the field's word in a refusal ("Diamond 2"). */
  sport?: string | null;
}): Promise<{ slotUseId: string | null; sectionMask: number } | { refusal: string; code: PlacingCode }> {
  const kept = maskOf(p.sectionMask);
  // A typed place, or no date: it cannot be on the club's time.
  const slots = p.scheduledAt && p.orgVenueId ? await seasonGameSlots(p.orgId, p.seasonId) : [];
  const here = gameSlotsAt({
    divisionId: p.divisionId, scheduledAt: p.scheduledAt, endsAt: p.endsAt, orgVenueId: p.orgVenueId, orgVenueFacilityId: p.orgVenueFacilityId,
    sectionMask: kept,
  }, slots);
  if (!here.length) {
    if (p.placeAnywhere) return { slotUseId: null, sectionMask: kept };
    if (!p.orgVenueId) return { refusal: PW.typedPlace, code: 'typed_place' };
    if (!p.scheduledAt) return { refusal: W.outsideTime(p.divisionName), code: 'outside_time' };
    const [t] = await leagueClubTime(p.orgId, p.seasonId, p.orgVenueId, p.orgVenueFacilityId, [{ startsAt: p.scheduledAt, endsAt: p.endsAt }]);
    if (t?.kind === 'yours') return { refusal: W.outsideTime(p.divisionName), code: 'outside_time' };
    if (refusesSave(t)) {
      return { refusal: clubTimeLine(t, { sport: p.sport, booker: p.divisionName, noun: 'game' })?.text ?? '', code: 'club_time' };
    }
    return { slotUseId: null, sectionMask: kept };
  }
  // Choosing a side never fails the save: if the bookings by hand cannot be read, the side is chosen from the games alone,
  // and the booking check that follows keeps its own policy (/review 2026-11-30).
  const [held, used] = here.length > 1
    ? await Promise.all([
        heldSlots(p.orgId, here.map(s => s.slotId), { startsAt: p.scheduledAt!, endsAt: p.endsAt }, p.gameId),
        readSlotsUsedByHand(p.orgId, here).catch(e => {
          console.error('[league-game-place] the bookings by hand could not be read:', e);
          return new Map<string, string[]>();
        }),
      ])
    : [new Set<string>(), new Map<string, string[]>()];
  // S5·3c: a part a booking made by hand uses is no more free than one a game holds (the open-times list said the other
  // side), except the game's own booking, which is leaving it.
  const free = (s: { slotId: string }) => !held.has(s.slotId) && !usedByOther(used.get(s.slotId), p.gameId);
  const slot = here.find(free) ?? here.find(s => !held.has(s.slotId)) ?? here[0];
  return { slotUseId: slot.slotId, sectionMask: maskOf(slot.sectionMask) };
}

/**
 * WHERE A PRACTICE MAY GO (Scheduling end to end Stage 6, ruling 10, S6·4a, S6·4b; narrowed by the simplicity pass, Session A,
 * ask 2; the mirror of `placeGame`). Asked when a practice (or a series) is added, or moved — never of practices that already
 * stand. For whoever may place anywhere, nothing. For a league admin on a plan with the club's scheduler: a typed place is
 * refused; each date is asked whose time it is — off the club's time it is free; on house league's time it must sit on the
 * division's practice time (checked, never linked), else it is refused in house league's own words (A2); on the club's time
 * not given to house league it is free and told, or refused with the club's switch off. The live line's words and the save's.
 */
export async function placePractices(p: {
  orgId: string;
  seasonId: string;
  divisionId: string | null;
  divisionName: string;
  occurrences: readonly { startsAt: string; endsAt: string | null }[];
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The typed place, when no venue was picked (a practice with no place at all stands nowhere a permit holds). */
  location: string | null;
  placeAnywhere: boolean;
  /** The season's sport, for the field's word in a refusal. */
  sport?: string | null;
}): Promise<{ refusal: string; code: PlacingCode } | null> {
  if (p.placeAnywhere || !p.occurrences.length) return null;
  if (!p.orgVenueId) return p.location?.trim() ? { refusal: PW.typedPlace, code: 'typed_place' } : null;
  const times = await leagueClubTime(p.orgId, p.seasonId, p.orgVenueId, p.orgVenueFacilityId, p.occurrences);
  // House league's own time first: a date on it must be the division's practice time (A2).
  if (times.some(t => t?.kind === 'yours')) {
    const slots = p.divisionId ? await seasonGameSlots(p.orgId, p.seasonId, 'practices') : [];
    const fits = p.occurrences.every((o, i) => times[i]?.kind !== 'yours' || onPracticeTime({
      divisionId: p.divisionId, startsAt: o.startsAt, endsAt: o.endsAt, orgVenueId: p.orgVenueId, orgVenueFacilityId: p.orgVenueFacilityId,
    }, slots));
    if (!fits) return { refusal: PW.practiceOutsideTime(p.divisionName), code: 'outside_time' };
  }
  const refused = times.filter((t): t is ClubTime => refusesSave(t));
  return refused.length
    ? { refusal: clubTimeRefusalWords(refused, times.length, { sport: p.sport, booker: p.divisionName, noun: 'practice', nounPlural: 'practices' }), code: 'club_time' }
    : null;
}

/** The division a practice's placing is asked about, with its name for the words (Stage 6, S6·4a). */
export async function placingDivision(divisionId: string | null): Promise<{ divisionId: string | null; divisionName: string }> {
  if (!divisionId) return { divisionId: null, divisionName: '' };
  const { data, error } = await supabaseAdmin.from('league_divisions').select('name').eq('id', divisionId).maybeSingle();
  if (error) throw new Error(`Couldn't read the practice's division: ${error.message}`);
  return { divisionId, divisionName: (data?.name as string | undefined) ?? '' };
}

/** The slots another live game on it overlaps this game's time (Stage 8, S8·GL1; mig 607's `league_slot_taken`): a part
 *  holds games one after another, never two at once. */
async function heldSlots(orgId: string, slotIds: string[], game: { startsAt: string; endsAt: string | null }, gameId?: string): Promise<Set<string>> {
  let q = supabaseAdmin.from('league_games').select('slot_use_id, scheduled_at, ends_at')
    .eq('org_id', orgId).in('slot_use_id', slotIds).neq('status', 'cancelled').neq('status', 'postponed').not('scheduled_at', 'is', null);
  if (gameId) q = q.neq('id', gameId);
  // A failed read never reads as every part free (/review 2026-11-27).
  const { data, error } = await q;
  if (error) throw new Error(`Couldn't read which game time is taken: ${error.message}`);
  const mine = { startsAt: game.startsAt, endsAt: game.endsAt };
  return new Set((data ?? [])
    .filter(r => spansOverlap({ startsAt: r.scheduled_at as string, endsAt: r.ends_at as string | null }, mine))
    .map(r => r.slot_use_id as string));
}
