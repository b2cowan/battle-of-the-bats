/**
 * club-time.ts — ⚖ WHOSE TIME IS IT? THE ONE ANSWER (Scheduling simplicity pass, Session A, stages 1 and 2; owner rulings
 * 2026-12-07, asks 2, 3 and 4; plan of record docs/projects/active/SCHEDULING_SIMPLICITY_PASS_PLAN.md §6, the build prompt's
 * "What to build" §2; hub 7XsduQX9bKUCbAGyWA2DgT tab 4). Pure and client-safe: the server read is `lib/club-time-server.ts`,
 * the sentences are `lib/club-time-words.ts`.
 *
 * It sits BESIDE the clash rule (`lib/venue-clash.ts`), never inside it: a clash is "who is already there", this is "is it
 * yours". Every booking form asks both before the save, and every save that may refuse asks this one again.
 *
 * ⚖ "The club's time" has one definition for everyone (ask 2, narrowing S6·1): the FIELD and the HOURS a permit holds, on
 * the dates it runs. A field the club's permits don't name, a date no permit there runs (before one starts, or after the
 * last one ended), or a place that isn't one of the club's venues is NOT the club's time, and the answer is `none`: the
 * form reads only who is already there, as today (ruling 5 of the hub's tab 4).
 * ⚖ "Given" means on a FINAL club schedule (rep ask 5): a live slot (not removed) of a final schedule held by that team, or by
 * house league for a house league booker. Nothing in review counts.
 *
 * The states, per date:
 *   none       — not the club's time (above), or a booker the club never gives time to (a tournament, a club event) inside
 *                its hours: nothing to say.
 *   outside    — a field the club holds, outside the hours it holds it that day. Told, NEVER refused (rep ask 17): `covers`
 *                says the hours it does have.
 *   date_off   — a field the club holds, on a permit's date off. Told, never refused.
 *   not_given  — inside the club's hours, not given to this booker. Told by default; refused only when the club's switch
 *                (`organizations.is_club_time_open`) is off, and never for the club's owner or admins. `own` is the booker's
 *                own time on that field that day (the refusal offers the nearest, A3); `givenTo` is whom the club gave it
 *                to, so a form can drop this line when the clash line already names them (tab 4 note 2).
 *   yours      — inside the club's hours, on a slot given to this booker. Session B reads it to turn a practice into a game.
 *
 * A booking that only PARTLY overlaps the club's hours is the club's time for the part it overlaps: "given" asks that the
 * overlapping part sit inside one of the booker's slots. A booking with no field picked is answered for the venue: any
 * block there, any of the booker's slots there.
 */
import { blockSpan, blockUnits, clock, clubDayOf, weekdayOf, windowOn, type PermitTime, type TimeBlock, type VenueFacilities } from './permit-time.ts';

/** Who is booking. A team is a rep team (`rep_teams.id`); house league is a season (its divisions share house league's
 *  time: which division may use it is house league's own business, `lib/league-game-place.ts`). Null = a booker the club
 *  never gives time to (a tournament, a club event): it reads only `outside` and `date_off`. */
export type ClubTimeBooker = { kind: 'team'; teamId: string } | { kind: 'league'; seasonId: string } | null;

/** One booking asked about. */
export interface ClubTimeAsk {
  key: string;
  venueId: string | null;
  facilityId: string | null;
  startMs: number;
  endMs: number;
}

/** A live slot of a final club schedule, as the rule reads it. */
export interface GivenSlot {
  id: string;
  venueId: string;
  /** Null = the venue itself (a venue with no facilities). */
  facilityId: string | null;
  startMs: number;
  endMs: number;
  /** The rep teams holding it (several = a shared slot). */
  teamIds: readonly string[];
  /** Held by house league (`club_schedule_slot_programs`). */
  houseLeague: boolean;
  /** The schedule's `league_season_id`: set = that season's own time, null = the club's. */
  seasonId: string | null;
  /** The season that divided it (`league_slot_uses.season_id`), if any: then it is that season's alone. */
  usedBySeasonId: string | null;
}

/** The hours the club has on a field one weekday set ("Sundays, 8:00 a.m.–2:00 p.m."). */
export interface ClubCover { weekdays: number[]; startTime: string; endTime: string }

/** Whom the club gave the time to (for the form's "the clash line already says it" test). */
export type GivenTo = { kind: 'team'; teamId: string } | { kind: 'league' };

export type ClubTimeIds =
  | { kind: 'none' }
  | { kind: 'outside'; day: string; covers: ClubCover[]; permitId: string | null }
  | { kind: 'date_off'; day: string; note: string | null; permitId: string | null }
  | { kind: 'not_given'; day: string; own: { startMs: number; endMs: number }[]; givenTo: GivenTo[]; permitId: string | null }
  | { kind: 'yours'; day: string; slotId: string };

/** The answer as it travels: the rule's ids, plus the place named and whether this one is refused. */
export type ClubTime = Exclude<ClubTimeIds, { kind: 'none' } | { kind: 'not_given' }> & ClubTimeNamed
  | (Extract<ClubTimeIds, { kind: 'not_given' }> & ClubTimeNamed & {
      /** The club's switch is off and this booker isn't the club's owner or an admin: the save is refused. */
      refused: boolean;
      /** The team names the time was given to (the form compares them with the clash line's). */
      givenToNames: string[];
    });
interface ClubTimeNamed {
  /** The field as the club names it, or the venue's name when no field was picked. */
  placeName: string;
  /** True when `placeName` is a field (the words say it in the sport's word). */
  onField: boolean;
}

const sameCover = (a: ClubCover, b: ClubCover) =>
  a.startTime === b.startTime && a.endTime === b.endTime && a.weekdays.join() === b.weekdays.join();

/** Does this slot belong to the booker? */
function bookerHolds(s: GivenSlot, booker: Exclude<ClubTimeBooker, null>): boolean {
  if (booker.kind === 'team') return s.teamIds.includes(booker.teamId);
  return s.houseLeague
    && (s.seasonId === null || s.seasonId === booker.seasonId)
    && (s.usedBySeasonId === null || s.usedBySeasonId === booker.seasonId);
}

/** Is the slot on the asked place? A booking with no field reads every field at the venue. */
const onPlace = (s: GivenSlot, a: ClubTimeAsk) =>
  s.venueId === a.venueId && (!a.facilityId || s.facilityId === null || s.facilityId === a.facilityId);

/**
 * THE RULE, for one booking. `permits` are the club's at that venue (ended ones may be among them: they never make time the
 * club's); `slots` are the live slots of final schedules at that venue around that day.
 */
export function clubTimeAnswer(
  a: ClubTimeAsk,
  permits: readonly PermitTime[],
  venueFacilities: VenueFacilities,
  slots: readonly GivenSlot[],
  booker: ClubTimeBooker,
): ClubTimeIds {
  if (!a.venueId || !Number.isFinite(a.startMs) || !Number.isFinite(a.endMs) || a.endMs <= a.startMs) return { kind: 'none' };
  const day = clubDayOf(a.startMs);
  const holds = (b: TimeBlock) => b.venueId === a.venueId && (!a.facilityId || blockUnits(b, venueFacilities).includes(a.facilityId));
  // The permits that run that day and hold this field (any weekday, any hours): only they make it the club's field.
  const running = permits
    .filter(p => p.startsOn <= day && day <= p.endsOn)
    .map(p => ({ p, blocks: p.blocks.filter(holds) }))
    .filter(x => x.blocks.length > 0);
  if (!running.length) return { kind: 'none' };

  // A permit with the day off holds nothing that day, but another running permit on the same field still may: the day is
  // "off" only when every one of them has it off (the old permit line's rule; /review 2026-12-07).
  const onDay = running.filter(x => !x.p.datesOff.some(d => d.day === day));
  if (!onDay.length) {
    const off = running[0];
    return { kind: 'date_off', day, note: off.p.datesOff.find(d => d.day === day)?.note ?? null, permitId: off.p.id };
  }

  // The windows the club holds this field that day, and the part of the booking inside them.
  const windows = onDay.flatMap(({ p, blocks }) => blocks
    .filter(b => {
      const span = blockSpan(p, b);
      return !!span && span.first <= day && day <= span.last && b.weekdays.includes(weekdayOf(day));
    })
    .map(b => ({ p, ...windowOn(day, b) })))
    .filter(w => w.startMs < a.endMs && a.startMs < w.endMs);

  if (!windows.length) {
    const covers: ClubCover[] = [];
    for (const { blocks } of running) {
      for (const b of blocks) {
        const c = { weekdays: [...b.weekdays].sort((m, n) => m - n), startTime: clock(b.startTime), endTime: clock(b.endTime) };
        if (!covers.some(y => sameCover(y, c))) covers.push(c);
      }
    }
    covers.sort((x, z) => (x.weekdays[0] ?? 8) - (z.weekdays[0] ?? 8) || x.startTime.localeCompare(z.startTime));
    const ids = [...new Set(running.map(x => x.p.id))];
    return { kind: 'outside', day, covers, permitId: ids.length === 1 ? ids[0] : null };
  }

  if (!booker) return { kind: 'none' };
  const clipStart = Math.max(a.startMs, Math.min(...windows.map(w => w.startMs)));
  const clipEnd = Math.min(a.endMs, Math.max(...windows.map(w => w.endMs)));
  const here = slots.filter(s => onPlace(s, a));
  // The booker's slots, back-to-back ones joined (8–9 and 9–10 are one stretch it holds; /review 2026-12-07).
  const mine: { id: string; startMs: number; endMs: number }[] = [];
  for (const s of here.filter(s => bookerHolds(s, booker)).sort((x, z) => x.startMs - z.startMs)) {
    const last = mine[mine.length - 1];
    if (last && s.startMs <= last.endMs) last.endMs = Math.max(last.endMs, s.endMs);
    else mine.push({ id: s.id, startMs: s.startMs, endMs: s.endMs });
  }
  const fits = mine.find(s => s.startMs <= clipStart && clipEnd <= s.endMs);
  if (fits) return { kind: 'yours', day, slotId: fits.id };

  const givenTo: GivenTo[] = [];
  for (const s of here.filter(s => s.startMs < clipEnd && clipStart < s.endMs)) {
    for (const t of s.teamIds) if (!givenTo.some(g => g.kind === 'team' && g.teamId === t)) givenTo.push({ kind: 'team', teamId: t });
    if (s.houseLeague && !givenTo.some(g => g.kind === 'league')) givenTo.push({ kind: 'league' });
  }
  const permitIds = [...new Set(windows.map(w => w.p.id))];
  return {
    kind: 'not_given',
    day,
    own: mine.filter(s => clubDayOf(s.startMs) === day).map(s => ({ startMs: s.startMs, endMs: s.endMs })),
    givenTo,
    permitId: permitIds.length === 1 ? permitIds[0] : null,
  };
}

/** The booker's own time nearest to the booking (A3, owner 2026-12-07): the stretch whose start is closest to the typed
 *  start; ties go to the earlier. Null when there is none that day. */
export function nearestOwn(own: readonly { startMs: number; endMs: number }[], startMs: number): { startMs: number; endMs: number } | null {
  let best: { startMs: number; endMs: number } | null = null;
  for (const o of own) {
    if (!best || Math.abs(o.startMs - startMs) < Math.abs(best.startMs - startMs)) best = o;
  }
  return best;
}

/** Is this answer a refusal the save must keep? */
export const refusesSave = (t: ClubTime | null | undefined): boolean => t?.kind === 'not_given' && t.refused;

/**
 * What a reply sends (/review 2026-12-07): the answer cut to what its sentence uses, so a check never tells a seat more
 * than its line says. The permit's id travels only to a seat that may open Permits (its "See the permit" door; ask 3).
 * Whom the club gave the time to travels only as the names the same reply's clash line already shows (the told line's
 * "the clash line says it" test); the ids and any other name stay on the server.
 */
export function clubTimeForReply(t: ClubTime | null | undefined, p: { readsPermits: boolean; clashOwnerNames: readonly string[] }): ClubTime | null {
  if (!t) return null;
  if (t.kind === 'yours') return t;
  const permitId = p.readsPermits ? t.permitId : null;
  if (t.kind !== 'not_given') return { ...t, permitId };
  return { ...t, permitId, givenTo: [], givenToNames: t.givenToNames.filter(n => p.clashOwnerNames.includes(n)) };
}
