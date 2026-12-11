/**
 * club-time-event.ts — WHAT A COACH MAY DO ON THE CLUB'S TIME, AND WHAT IT WRITES (Scheduling simplicity pass Session B;
 * rep home games rulings 1, 6, 7, 10–16, as changed by pass asks 6, 7, 9 and 10; owner B1–B5 of 2026-12-08).
 *
 * Pure and dependency-light: the events PATCH asks it once per save on a club-slot event, and the unit tests read it whole.
 *
 *   · Time arrives as a practice (ruling 1). On it the coach can make a HOME GAME and back (rulings 13, 14): the type,
 *     the opponent, the scrimmage box and the score are theirs. Home or away is not: a game on the club's time is the
 *     team's HOME game (the drawing reads "Home", read-only).
 *   · Turning back is offered until a score is saved (ruling 13: a practice with a score would count in the season's
 *     results and nowhere sensible). Clearing the score opens it again.
 *   · Turning back clears the opponent and the side (B1: a practice has no opponent; everything else — a plan, a lineup,
 *     scouting, attendance — stays with the event and comes back if it changes again). Typing the opponent again brings
 *     back what the team knows about them.
 *   · Cancel and Put it back (ruling 11, pass ask 6): `status`, the team keeping the time.
 *   · The name is the product's: "vs X" on a game, "Practice" on a practice (`deriveGameName`, `EVENT_NAME_PREFIX`).
 *   · Families (ruling 6, 16): the change to a game and the way back are told — but nothing about a date already past
 *     (ruling 16). A new opponent alone is not (§6b, owner 2026-12-11). A cancel and a put-back are the route's own notices
 *     (`cancelled`, `reinstated`).
 */
import { deriveGameName, EVENT_NAME_PREFIX } from './coach-schedule-vocab.ts';
import { CLUB_TIME_WORDS } from './club-time-coach-words.ts';

/** The two kinds the club's time can carry. */
export type ClubTimeKind = 'practice' | 'league_game';

export interface ClubTimeEventNow {
  eventType: string;
  status: string;
  opponent: string | null;
  homeAway: string | null;
  isScrimmage: boolean;
  teamScore: number | null;
  opponentScore: number | null;
  result: string | null;
  startsAt: string;
}

/** The body fields this step reads (the coach's game fields; anything else the route handles as for any event). */
export interface ClubTimeEventBody {
  eventType?: unknown;
  status?: unknown;
  opponent?: unknown;
  homeAway?: unknown;
  isScrimmage?: unknown;
  teamScore?: unknown;
  opponentScore?: unknown;
  result?: unknown;
}

/** What the family notice says (`lib/family-notify.ts`): now a home game, or a practice again. */
export type ClubTimeNotice = 'now_game' | 'now_practice';

export type ClubTimeChange =
  | { ok: true;
      /** The columns to write (route field names), only what this save changes. */
      fields: {
        eventType?: ClubTimeKind; name?: string; opponent?: string | null; homeAway?: 'home' | null; isScrimmage?: boolean;
        teamScore?: number | null; opponentScore?: number | null; result?: 'win' | 'loss' | 'tie' | null;
        status?: 'scheduled' | 'cancelled';
      };
      /** A practice became a game (B5: a waiting trade, give or hand-back request on it ends). */
      becomesGame: boolean;
      /** A game turned back: the write must hold only while no score exists (the route's guarded write). */
      turnsBack: boolean;
      notice: ClubTimeNotice | null }
  | { ok: false; status: 400 | 409; code: string; error: string };

/** [marketing] The refusals this step says. */
export const CLUB_TIME_EVENT_REFUSALS = {
  badType: 'The club’s time can hold a practice or a home game.',
  hasScore: CLUB_TIME_WORDS.practiceAfterScore,
  practiceGameFields: 'A practice has no opponent or score. Make it a home game first.',
  badStatus: 'status must be scheduled or cancelled',
  badResult: 'result must be win, loss, tie, or null',
  /** C1: a change on time the team handed back or gave away. */
  notTheTeams: 'This time is no longer the team’s, so it can’t be changed or put back.',
} as const;

/** Ruling 13's one test: a score or a result is saved, so the game stays a game (the sheet's door, the form's Practice row,
 *  this rule, and the route's guarded write all ask it). */
export const scoreSaved = (e: { teamScore?: number | null; opponentScore?: number | null; result?: string | null }) =>
  e.teamScore != null || e.opponentScore != null || !!e.result;

/** THE PENCIL'S SWITCH (rulings 13, 14), for the form's choice and the doors that open the form already switched: a game is
 *  the team's home game, keeping an opponent typed before; a practice drops the game's fields (B1: nothing else). */
export function toClubKind<F extends { eventType: string; opponent: string; homeAway: string; isScrimmage: boolean }>(f: F, kind: ClubTimeKind, wasOpponent: string | null): F {
  return kind === 'practice'
    ? { ...f, eventType: 'practice', opponent: '', homeAway: '', isScrimmage: false }
    : { ...f, eventType: 'league_game', homeAway: 'home', opponent: f.opponent || wasOpponent || '' };
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const score = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Math.max(0, Math.trunc(Number(v))) : null);

/**
 * THE RULE, for one save on a club-slot event. `nowMs` decides "already past" (ruling 16: a past practice can become a game,
 * and nobody is told).
 */
export function clubEventChange(event: ClubTimeEventNow, body: ClubTimeEventBody, nowMs: number): ClubTimeChange {
  const fields: Extract<ClubTimeChange, { ok: true }>['fields'] = {};
  const was: ClubTimeKind = event.eventType === 'league_game' ? 'league_game' : 'practice';
  let kind: ClubTimeKind = was;
  if (body.eventType !== undefined) {
    if (body.eventType !== 'practice' && body.eventType !== 'league_game') {
      return { ok: false, status: 400, code: 'bad_type', error: CLUB_TIME_EVENT_REFUSALS.badType };
    }
    kind = body.eventType;
  }
  if (body.status !== undefined) {
    if (body.status !== 'scheduled' && body.status !== 'cancelled') return { ok: false, status: 400, code: 'bad_status', error: CLUB_TIME_EVENT_REFUSALS.badStatus };
    fields.status = body.status;
  }
  if (body.result !== undefined && body.result !== null && !['win', 'loss', 'tie'].includes(body.result as string)) {
    return { ok: false, status: 400, code: 'bad_result', error: CLUB_TIME_EVENT_REFUSALS.badResult };
  }

  const becomesGame = was === 'practice' && kind === 'league_game';
  const turnsBack = was === 'league_game' && kind === 'practice';

  if (kind === 'practice') {
    // A practice carries no game fields: a body that sends an opponent or a score with a practice is refused, never dropped.
    const gameFieldSent = text(body.opponent) !== null || score(body.teamScore) !== null || score(body.opponentScore) !== null
      || (body.result !== undefined && body.result !== null) || body.isScrimmage === true
      // /review 2026-12-08: a practice has no side either (home or away is a game's).
      || text(body.homeAway) !== null;
    if (gameFieldSent) return { ok: false, status: 400, code: 'practice_game_fields', error: CLUB_TIME_EVENT_REFUSALS.practiceGameFields };
    if (turnsBack) {
      // Ruling 13: offered until a score is saved (the stored one; the route's write re-checks it).
      if (scoreSaved(event)) {
        return { ok: false, status: 409, code: 'has_score', error: CLUB_TIME_EVENT_REFUSALS.hasScore };
      }
      Object.assign(fields, { eventType: 'practice', name: EVENT_NAME_PREFIX.practice, opponent: null, homeAway: null, isScrimmage: false });
    }
  } else {
    const opponent = body.opponent !== undefined ? text(body.opponent) : event.opponent;
    if (becomesGame) fields.eventType = 'league_game';
    if (body.opponent !== undefined || becomesGame) fields.opponent = opponent;
    // The team's home game, whatever the body says (the drawing's read-only "Home").
    if (becomesGame || event.homeAway !== 'home' || body.homeAway !== undefined) fields.homeAway = 'home';
    if (body.isScrimmage !== undefined) fields.isScrimmage = body.isScrimmage === true;
    if (body.teamScore !== undefined) fields.teamScore = score(body.teamScore);
    if (body.opponentScore !== undefined) fields.opponentScore = score(body.opponentScore);
    if (body.result !== undefined) fields.result = (body.result ?? null) as 'win' | 'loss' | 'tie' | null;
    // The product's name follows the opponent: "vs Oakville Owls 15U", or "Game" with none yet.
    if (becomesGame || body.opponent !== undefined) fields.name = deriveGameName('league_game', opponent ?? '', 'home') || EVENT_NAME_PREFIX.league_game;
  }

  const past = Date.parse(event.startsAt) < nowMs;
  // ⚖ §6b (owner 2026-12-11): a new opponent alone tells no one ("never for … opponent"); it told families until then.
  // /review 2026-12-08: nothing is said about an event that is off, or is put back or cancelled in the same save (that save's
  // own notice says it).
  // The events PATCH decides who is told from `realChange` (lib/coach-event-real-change.ts), the same rule, on the event
  // before and after; this notice stays for the Add route's "Make it a home game" over the team's own time.
  const off = (fields.status ?? event.status) === 'cancelled' || (fields.status !== undefined && fields.status !== event.status);
  const notice: ClubTimeNotice | null = past || off ? null
    : becomesGame ? 'now_game'
    : turnsBack ? 'now_practice'
    : null;
  return { ok: true, fields, becomesGame, turnsBack, notice };
}

/**
 * ADD GAME ON THE TEAM'S OWN TIME (ruling 14; Session B, the code lead re-opened 2026-12-08). A one-off game added at one of
 * the club's places, inside a time the club GAVE this team on a final schedule, is not a second booking on top of the
 * practice: saving turns the practice there into this game. Decided from the schedule's slots themselves — never from the
 * permit answer (`clubTimeAnswer` reaches "yours" only inside a running permit, and a club can give time with none).
 */
export interface OwnTimeSlot {
  slotId: string;
  /** The team's live practice on that slot (scheduled, still a practice). */
  eventId: string;
  venueId: string;
  facilityId: string | null;
  startMs: number;
  endMs: number;
}

/** The slot a game sits inside: same place and field, starting in it and ending by its end (a game with no end, its
 *  start). The earliest such slot, or null. */
export function ownTimeFor(game: { venueId: string; facilityId: string | null; startMs: number; endMs: number | null }, slots: readonly OwnTimeSlot[]): OwnTimeSlot | null {
  if (!Number.isFinite(game.startMs)) return null;
  const end = game.endMs != null && Number.isFinite(game.endMs) ? game.endMs : game.startMs;
  const inside = slots.filter(s => s.venueId === game.venueId && (s.facilityId ?? null) === (game.facilityId ?? null)
    && game.startMs >= s.startMs && game.startMs < s.endMs && end <= s.endMs);
  return inside.sort((a, b) => a.startMs - b.startMs)[0] ?? null;
}
