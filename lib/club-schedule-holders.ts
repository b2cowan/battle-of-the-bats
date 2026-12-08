/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHO HOLDS THE CLUB'S TIME (Club Tier Stage 11b — plan HOUSE_LEAGUE_STAGE9_PLAN.md §0h, rulings 9d2·15, 11b·A–B; mig
 * 392). A slot is held by rep teams or by HOUSE LEAGUE AS A WHOLE, never both. Inside the scheduler (the settings, the
 * engine, the grid, Fair shares) house league is one more holder with the fixed id `HOUSE_LEAGUE`, so every list and every
 * share reads it as a row; at each edge it is taken back out:
 *   · the database: a slot's `program` (club_schedule_slot_programs), never a `club_schedule_slot_teams` row;
 *   · the bill: never billed (11b·A) — `billShares` and `sharesAtRate` leave it out;
 *   · the sends: never a rep team's audience, practice row, season or credit (the send's teams never include it);
 *   · the rules: it shares a slot with nobody (11b·B), holds many slots at once (its league admins divide them among
 *     divisions and teams), and no team rule — a day off, a day cap, back-to-back — reaches it.
 *
 * A CLUB EVENT is the third holder (Board Ready Stage 5 Part 2, ruling 1, mig 562: club_schedule_slot_events): the event
 * window's "Fields for this event" (was "Field time from your permit"), or the schedule's Give it to › Club events. It holds time the way House league
 * does — kept by the club, never billed, never shared, never traded, never sent to a team — so `teamsOnly` takes it out at
 * every edge House league is taken out. Its holder id is `event:{eventId}`, never a bare uuid, so it can never be read as a
 * rep team's id. It is never one of a schedule's running holders (the settings, the engine's teams): an event slot is
 * KEPT through every remake, as a locked slot is (F8), and the engine never assigns one.
 * Pure and client-safe.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The one program that holds club time, as a holder id beside the rep teams' ids. */
export const HOUSE_LEAGUE = 'house_league' as const;

/** House league exactly (not "any holder that isn't a team": that is `!isTeamHolder`). */
export const isProgramHolder = (id: string): boolean => id === HOUSE_LEAGUE;

const EVENT_PREFIX = 'event:';

/** A club event as a holder id. */
export const eventHolder = (eventId: string): string => `${EVENT_PREFIX}${eventId}`;

export const isEventHolder = (id: string): boolean => id.startsWith(EVENT_PREFIX);

/** The event's id of an event holder (null for any other holder). */
export const eventIdOf = (id: string): string | null => (isEventHolder(id) ? id.slice(EVENT_PREFIX.length) : null);

/** A rep team's id: neither House league nor a club event. */
export const isTeamHolder = (id: string): boolean => !isProgramHolder(id) && !isEventHolder(id);

/** The rep teams of a holder list (house league and club events taken out). */
export const teamsOnly = (ids: readonly string[]): string[] => ids.filter(isTeamHolder);

/** The club event holding a slot, as its holder list says (null when none). */
export const eventOfHolders = (ids: readonly string[]): string | null => {
  const h = ids.find(isEventHolder);
  return h ? eventIdOf(h) : null;
};

/** A slot's program row as PostgREST embeds it (one-to-one on the slot: an object, or an array from an older client). */
export type ProgramEmbed = { program: string } | { program: string }[] | null;

/** A slot's event row as PostgREST embeds it (one-to-one on the slot). */
export type EventEmbed = { event_id: string } | { event_id: string }[] | null;

/** Every holder of a slot, as a select embeds them. Every read of a slot's holders selects THIS (mig 562: a read that
 *  leaves the event out reads an event's slot as open, and a save from it would hand that slot to a team). */
export const HOLDER_EMBEDS = 'club_schedule_slot_teams(team_id), club_schedule_slot_programs(program), club_schedule_slot_events(event_id)';

/** A slot's holders as the scheduler reads them: its teams in id order, or House league when a program row holds it, or the
 *  club event that holds it — the floor keeps the three apart (`slot_both`), so it is exactly one kind. */
export function holdersOf(s: {
  club_schedule_slot_teams: { team_id: string }[] | null;
  club_schedule_slot_programs?: ProgramEmbed;
  club_schedule_slot_events?: EventEmbed;
}): string[] {
  const teams = (s.club_schedule_slot_teams ?? []).map(t => t.team_id).sort();
  const p = s.club_schedule_slot_programs;
  const program = Array.isArray(p) ? p[0]?.program : p?.program;
  const e = s.club_schedule_slot_events;
  const event = Array.isArray(e) ? e[0]?.event_id : e?.event_id;
  return [...teams, ...(program === HOUSE_LEAGUE ? [HOUSE_LEAGUE] : []), ...(event ? [eventHolder(event)] : [])];
}

/** A slot's holders as the database stores them: its rep teams, its program (or null), and its event (or null). */
export function storedHolders(ids: readonly string[]): { teamIds: string[]; program: typeof HOUSE_LEAGUE | null; eventId: string | null } {
  return { teamIds: teamsOnly(ids), program: ids.some(isProgramHolder) ? HOUSE_LEAGUE : null, eventId: eventOfHolders(ids) };
}

/** A stored slot a remake keeps exactly as it is: locked, moved by hand, or held by a club event (F8 — the engine never assigns
 *  an event's slot, and the save re-sends it with its stored holders, so the event table is never touched). */
export const keptAsStored = (s: { locked: boolean; movedByHand: boolean; teamIds: readonly string[]; removed: boolean }): boolean =>
  !s.removed && (s.locked || s.movedByHand || s.teamIds.some(isEventHolder));
