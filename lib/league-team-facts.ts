/**
 * league-team-facts.ts — EACH TEAM'S SEASON IN A DIVISION, WORKED OUT ONCE (Scheduling, end to end, Stage 2: rulings 1, 2
 * and 9 of 2026-11-27, and the Stage 2 drawing's asks S2·1 to S2·9, all ruled as recommended the same day; drawing
 * https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC, source docs/projects/active/SCHEDULING_STAGE2_DRAWINGS.html).
 * Client-safe, pure.
 *
 * ⚖ ONE SOURCE (the build prompt's own words: "the health window and By team read the same function, never two that can
 * disagree"). Games against the plan, postponed, home and away, byes, and which teams' home and away or byes are off, are READ from
 * Schedule health's result (lib/league-schedule-health.ts), never counted a second time here; what a game "on" is and
 * the most common count are health's own helpers. A By team figure is amber on exactly the test health makes.
 * What health never counted is added here: games played, opponents met and out of how many, meetings for each pair, games
 * at each start time, practices in the season and in a week, and each team's next game.
 *
 * ⚖ A LIST OF GAMES AND PRACTICES, NEVER DATABASE ROWS. Stage 3's draft cards call this on games that are not saved yet,
 * so it takes the same plain shapes health takes (and health built from them) and reads nothing else.
 *
 * The rulings it carries:
 *   S2·1 — a column for each start time, up to three; past three, Earliest, In between and Latest, counted within each day
 *     at each place (the first game there that day, the last, and the ones between). A day-and-place with one start time
 *     counts as Earliest: it is the first game of that evening there. Nothing in house league defines "late"; this never does.
 *   S2·2 — Games is the team's total on the schedule (a cancelled game leaves it, a postponed one stays). Played counts the
 *     games whose time has passed, scores or not, so a division that keeps no scores still reads right; a game scored early
 *     is played too, and never a team's next game.
 *   Amber is "something to do": Games under the plan, Home and Away apart by more than the tolerance, Opponents short of
 *     what the team's games allow, Practices under the team with the most. A finished season reads them with no amber,
 *     which is the SCREEN's call (it knows the season is finished); these flags say only what is off.
 */
import {
  isOn, modeOf, type LeagueHealthGame, type LeagueHealthPractice, type LeagueScheduleHealth,
} from './league-schedule-health.ts';
import { mondayOfDay, orgDayKey, utcToZonedInputs } from './timezone.ts';
import { DEFAULT_BOOKING_MINUTES } from './booking-length.ts';
import { bookingKey } from './league-schedule-conflict.ts';
import { cutInstants, pieceId } from './slot-cut.ts';

/** How many start times get a column each (S2·1); past it, the three bands. */
export const START_COLUMN_LIMIT = 3;

export type StartColumns =
  /** One column per start time, earliest first, each "HH:MM" in the org's zone. */
  | { kind: 'times'; times: string[] }
  /** Earliest, In between, Latest, in that order. */
  | { kind: 'bands' };

export interface TeamNextGame { gameId: string; startsAt: string; opponentId: string; atHome: boolean }

export interface LeagueTeamFacts {
  teamId: string;
  name: string;
  divisionId: string;
  /** Its games on the schedule: on, played or postponed; a cancelled game is not one. */
  games: number;
  /** The division's games per team, as Schedule health measures it. */
  plan: number;
  /** Games whose time has passed (scores or not). */
  played: number;
  /** Games waiting for a new date. */
  postponed: number;
  home: number;
  away: number;
  /** Teams it meets, of the teams it could meet. */
  opponents: { met: number; of: number };
  /** Its games against each other team in the division, by team id (0 for a team it never meets). */
  meetings: Record<string, number>;
  /** Its dated games at each of the division's start columns, in `startColumns` order. A postponed game has no time yet. */
  starts: number[];
  /** Weeks its division plays that it does not, as Schedule health counts them. */
  byes: number;
  /** Its practices in the season that are not cancelled. */
  practices: number;
  next: TeamNextGame | null;
  off: { games: boolean; homeAway: boolean; opponents: boolean; byes: boolean; practices: boolean };
}

export interface LeagueDivisionFacts {
  divisionId: string;
  /** By name. */
  teams: LeagueTeamFacts[];
  /** The division's games on the schedule (not cancelled). */
  games: number;
  played: number;
  eachTeam: { min: number; max: number };
  startColumns: StartColumns;
  practices: number;
  /** The usual practices a week across its teams; null while it has none. */
  practicesAWeek: { min: number; max: number } | null;
  /** Pairs meeting far less than the rest (two or more below the pair that meets most), each `pairKey`. */
  lowPairs: string[];
  /** Columns that join only while they say something (S2·2): Played from the first game played, Postponed while a game
   *  waits for a date, Byes while a team has one (the owner, 2026-11-27, when Schedule health's Team detail fold went),
   *  Practices once any are handed out, Next game and Against while a game is still ahead. */
  anyPlayed: boolean;
  anyPostponed: boolean;
  anyByes: boolean;
  anyPractices: boolean;
  anyAhead: boolean;
}

/** Two teams as one pair, either way round: the key `lowPairs` holds. */
export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** A game on the schedule: not cancelled (a postponed one is still a team's game). */
const isLive = (g: { status: string }) => g.status !== 'cancelled';

type PracticeAt = Pick<LeagueHealthPractice, 'teamId' | 'status' | 'scheduledAt'>;

/** Each team's practices that are not cancelled, by team: one pass over the season's practices. */
function practicesByTeam(practices: readonly PracticeAt[]): Map<string, PracticeAt[]> {
  const out = new Map<string, PracticeAt[]>();
  for (const p of practices) {
    if (p.status === 'cancelled') continue;
    const list = out.get(p.teamId);
    if (list) list.push(p); else out.set(p.teamId, [p]);
  }
  return out;
}

/** The usual practices a week across some teams (each team's most common count in a week it practises); null for none. */
function practicesAWeekOf(teamIds: readonly string[], byTeam: ReadonlyMap<string, readonly PracticeAt[]>): { min: number; max: number } | null {
  const usual = teamIds.flatMap(id => {
    const weeks = new Map<string, number>();
    for (const p of byTeam.get(id) ?? []) if (p.scheduledAt) {
      const w = mondayOfDay(orgDayKey(p.scheduledAt));
      weeks.set(w, (weeks.get(w) ?? 0) + 1);
    }
    return weeks.size ? [modeOf([...weeks.values()])] : [];
  });
  return usual.length ? { min: Math.min(...usual), max: Math.max(...usual) } : null;
}

const clockOf = (iso: string) => utcToZonedInputs(iso).time;

/** One place: the club's venue and facility, or the typed place (the start bands count within a day at each place). */
const placeKeyOf = (g: Pick<LeagueHealthGame, 'venueId' | 'facilityId' | 'location'>) =>
  (g.venueId ? `${g.venueId}|${g.facilityId ?? ''}` : `typed:${g.location ?? ''}`);

/** One dated thing a start column counts: a game, or a practice about to be handed out (Stage 4). `place` is its place's
 *  identity, so the bands are counted within each day at each place (a practice's is its slot's, a side of a field its
 *  own place, as the window's S4·3 has it); `day` is its club day when the caller already knows it (a slot's). */
export interface StartItem { id: string; scheduledAt: string; place: string; day?: string }

/** Each dated item's start column (S2·1): its time's index while there are up to three start times, else its band within
 *  its day and place (0 Earliest, 1 In between, 2 Latest). ONE rule for games (By team) and practices (Practice time's
 *  table, Scheduling end to end Stage 4): the build prompt's "share that rule with games; do not write a second one". */
export function startColumnsOf(dated: readonly StartItem[]): { columns: StartColumns; columnOf: Map<string, number> } {
  // One zone conversion per distinct instant (teams at once share a start), not one per item.
  const clockAt = new Map<string, string>();
  const clock = new Map(dated.map(g => {
    let c = clockAt.get(g.scheduledAt);
    if (c === undefined) clockAt.set(g.scheduledAt, (c = clockOf(g.scheduledAt)));
    return [g.id, c];
  }));
  const times = [...new Set(clock.values())].sort();
  const columnOf = new Map<string, number>();
  if (times.length <= START_COLUMN_LIMIT) {
    for (const g of dated) columnOf.set(g.id, times.indexOf(clock.get(g.id)!));
    return { columns: { kind: 'times', times }, columnOf };
  }
  const groups = new Map<string, StartItem[]>();
  for (const g of dated) {
    const key = `${g.day ?? orgDayKey(g.scheduledAt)}#${g.place}`;
    const list = groups.get(key);
    if (list) list.push(g); else groups.set(key, [g]);
  }
  for (const group of groups.values()) {
    const clocks = [...new Set(group.map(g => clock.get(g.id)!))].sort();
    for (const g of group) {
      const c = clock.get(g.id)!;
      columnOf.set(g.id, clocks.length === 1 || c === clocks[0] ? 0 : c === clocks[clocks.length - 1] ? 2 : 1);
    }
  }
  return { columns: { kind: 'bands' }, columnOf };
}

/** Each division's facts, for the divisions with games, from these games and practices and Schedule health built from the
 *  SAME games and practices (the season page scores the whole season already; a draft scores its own). */
export function leagueDivisionFacts(input: {
  games: readonly LeagueHealthGame[];
  practices: readonly LeagueHealthPractice[];
  health: LeagueScheduleHealth;
  nowMs: number;
}): LeagueDivisionFacts[] {
  const { health, nowMs } = input;
  const offHomeAway = new Set(health.issues.flatMap(i => (i.kind === 'home_away' ? i.teams.map(t => t.teamId) : [])));
  const offByes = new Set(health.issues.flatMap(i => (i.kind === 'byes_back_to_back' ? [i.teamId] : [])));
  const byTeam = practicesByTeam(input.practices);
  const gamesOf = new Map<string, LeagueHealthGame[]>();
  for (const g of input.games) {
    const list = gamesOf.get(g.divisionId);
    if (list) list.push(g); else gamesOf.set(g.divisionId, [g]);
  }

  return [...new Set(health.teams.map(t => t.divisionId))].map(d => {
    const rows = health.teams.filter(t => t.divisionId === d).sort((a, b) => a.name.localeCompare(b.name));
    const ids = rows.map(t => t.teamId);
    const of = ids.length - 1;
    const games = gamesOf.get(d) ?? [];
    const dated = games.filter(g => isOn(g.status) && !!g.scheduledAt);
    const { columns, columnOf } = startColumnsOf(dated.map(g => ({ id: g.id, scheduledAt: g.scheduledAt!, place: placeKeyOf(g) })));
    const width = columns.kind === 'times' ? columns.times.length : 3;

    // One pass over the division's games credits each to its two teams.
    const meetings = new Map(ids.map(id => [id, Object.fromEntries(ids.filter(o => o !== id).map(o => [o, 0])) as Record<string, number>]));
    const starts = new Map(ids.map(id => [id, Array.from({ length: width }, () => 0)]));
    const played = new Map(ids.map(id => [id, 0]));
    const next = new Map<string, LeagueHealthGame>();
    let playedGames = 0;
    for (const g of games) {
      if (!isLive(g)) continue;
      const h = meetings.get(g.homeTeamId), a = meetings.get(g.awayTeamId);
      if (h && g.awayTeamId in h) h[g.awayTeamId]++;
      if (a && g.homeTeamId in a) a[g.homeTeamId]++;
    }
    for (const g of dated) {
      const at = Date.parse(g.scheduledAt!);
      // Played: scored, or its time is over — its end, or the calendar's default length when it has none (a game is not
      // played the moment it starts).
      const passed = g.status === 'completed'
        || (g.endsAt ? Date.parse(g.endsAt) : at + DEFAULT_BOOKING_MINUTES * 60_000) <= nowMs;
      if (passed) playedGames++;
      for (const t of [g.homeTeamId, g.awayTeamId]) {
        const s = starts.get(t);
        if (!s) continue;
        s[columnOf.get(g.id)!]++;
        if (passed) played.set(t, played.get(t)! + 1);
        const soonest = next.get(t);
        if (g.status === 'scheduled' && at > nowMs && (!soonest || at < Date.parse(soonest.scheduledAt!))) next.set(t, g);
      }
    }

    const mostPractices = Math.max(0, ...ids.map(id => byTeam.get(id)?.length ?? 0));
    const teams: LeagueTeamFacts[] = rows.map(t => {
      const met = meetings.get(t.teamId)!;
      const teamGames = t.have + t.postponed;
      const metCount = Object.values(met).filter(c => c > 0).length;
      const practices = byTeam.get(t.teamId)?.length ?? 0;
      const n = next.get(t.teamId);
      return {
        teamId: t.teamId, name: t.name, divisionId: d,
        games: teamGames, plan: t.plan, played: played.get(t.teamId)!, postponed: t.postponed,
        home: t.home, away: t.away,
        opponents: { met: metCount, of },
        meetings: met, starts: starts.get(t.teamId)!, byes: t.byes, practices,
        next: n ? {
          gameId: n.id, startsAt: n.scheduledAt!,
          opponentId: n.homeTeamId === t.teamId ? n.awayTeamId : n.homeTeamId, atHome: n.homeTeamId === t.teamId,
        } : null,
        off: {
          games: teamGames < t.plan,
          homeAway: offHomeAway.has(t.teamId),
          opponents: metCount < Math.min(of, teamGames),
          byes: offByes.has(t.teamId),
          practices: mostPractices > 0 && practices < mostPractices,
        },
      };
    });

    const pairCounts = ids.flatMap((a, i) => ids.slice(i + 1).map(b => ({ key: pairKey(a, b), n: meetings.get(a)![b] })));
    const most = Math.max(0, ...pairCounts.map(p => p.n));
    const counts = teams.map(t => t.games);
    const practiceTotal = teams.reduce((sum, t) => sum + t.practices, 0);
    return {
      divisionId: d, teams,
      games: games.filter(isLive).length, played: playedGames,
      eachTeam: { min: Math.min(...counts), max: Math.max(...counts) },
      startColumns: columns,
      practices: practiceTotal,
      practicesAWeek: practicesAWeekOf(ids, byTeam),
      lowPairs: pairCounts.filter(p => most - p.n >= 2).map(p => p.key),
      anyPlayed: playedGames > 0,
      anyPostponed: teams.some(t => t.postponed > 0),
      anyByes: teams.some(t => t.byes > 0),
      anyPractices: practiceTotal > 0,
      anyAhead: teams.some(t => t.next),
    };
  });
}

/** A published division's facts: when, how many families its Publish emailed and how it went, and how many GAMES have a
 *  change waiting. A division with none is a draft. */
export interface DivisionPublishing { publishedAt: string; families: number | null; reached: number; failed: number; held: number }

/** One division's row on the season Overview's Schedules table (lib/league-schedule-summary-server.ts builds it).
 *  `gameMinutes` is null when house league's time could not be read. */
export interface DivisionScheduleSummary {
  games: number;
  practicesAWeek: { min: number; max: number } | null;
  gameMinutes: number | null;
  publishing: DivisionPublishing | null;
}

/** Each division's games on the schedule and usual practices a week, by the same rules as `leagueDivisionFacts`, without
 *  Schedule health (the season Overview's Schedules table, built on the server from bare rows). */
export function divisionScheduleCounts(input: {
  games: readonly { divisionId: string; status: string }[];
  practices: readonly PracticeAt[];
  teams: readonly { id: string; divisionId: string }[];
}): Map<string, { games: number; practicesAWeek: { min: number; max: number } | null }> {
  const byTeam = practicesByTeam(input.practices);
  const out = new Map<string, { games: number; practicesAWeek: { min: number; max: number } | null }>();
  for (const d of new Set(input.teams.map(t => t.divisionId))) {
    out.set(d, {
      games: input.games.filter(g => g.divisionId === d && isLive(g)).length,
      practicesAWeek: practicesAWeekOf(input.teams.filter(t => t.divisionId === d).map(t => t.id), byTeam),
    });
  }
  return out;
}

/** A game as "taken" reads it: its slot link, its time and whether it holds the slot (`holdsSlot`). */
export interface SlotGame { id: string; slotUseId?: string | null; scheduledAt: string | null; endsAt: string | null; status: string }

/** One open game slot: the slot's fields with the GAME SLOT's start and end, and its own key (the piece's id, or the slot's
 *  when it is taken whole). `slotId` stays the club's slot, which a game placed there links to. */
export type OpenGameSlot<S> = S & { key: string; startsAt: string; endsAt?: string };

/**
 * A division's open game slots from now on (S2·6; Stage 8, S8·GL1, GL7): each slot cut into game slots of its division's
 * length (`minutes`, null = the whole slot, as before), a game slot open when it has not begun and no live game on its
 * slot overlaps it — so a slot with a game in its first half has its second half open.
 * ⚖ A SLOT A BOOKING MADE BY HAND USES IS NOT OPEN (Scheduling end to end S5·3c, owner 2026-11-29): `usedBy` is the league
 * bookings on its place and time that hold no slot (`slotsUsedByHand`, lib/league-open-times.ts), which the save would
 * refuse it against; it closes the whole slot. `exceptGameId` is the game being moved: its own booking by hand never uses
 * a slot it is leaving (its own linked game still takes its own time: it is already there).
 */
export function openGameSlots<S extends { slotId: string; startsAt: string; endsAt?: string; usedBy?: readonly string[] }>(
  slots: readonly S[], games: readonly SlotGame[], nowMs: number,
  opts: { exceptGameId?: string | null; minutes?: number | null } = {},
): OpenGameSlot<S>[] {
  const onSlot = new Map<string, SlotGame[]>();
  for (const g of games) {
    if (!g.slotUseId || !holdsSlot(g)) continue;
    (onSlot.get(g.slotUseId) ?? onSlot.set(g.slotUseId, []).get(g.slotUseId)!).push(g);
  }
  const out: OpenGameSlot<S>[] = [];
  const minutes = opts.minutes ?? null;
  for (const s of slots) {
    if (usedByOther(s.usedBy, opts.exceptGameId)) continue;
    const pieces = minutes != null && s.endsAt
      ? cutInstants({ startsAt: s.startsAt, endsAt: s.endsAt }, minutes).map(x => ({ ...x, key: pieceId(s.slotId, x.offset) }))
      : [{ startsAt: s.startsAt, endsAt: s.endsAt, key: s.slotId }];
    const here = onSlot.get(s.slotId) ?? [];
    for (const x of pieces) {
      if (Date.parse(x.startsAt) <= nowMs) continue;
      if (here.some(g => spansOverlap({ startsAt: g.scheduledAt!, endsAt: g.endsAt }, x))) continue;
      out.push({ ...s, startsAt: x.startsAt, ...(x.endsAt ? { endsAt: x.endsAt } : {}), key: x.key });
    }
  }
  return out.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/**
 * Two bookings' times overlap, [start, end), in one place for the page and the server. A booking with no end (or an end at
 * or before its start) lasts the default booking length, as the save's booking check reads it, so a list never offers (and
 * Generate the rest never places into) a time that check refuses. ⚠ Mig 607's `league_game_span`, the re-check under the
 * lock, reads such a game as its start instant alone: looser, never stricter.
 */
export function spansOverlap(a: { startsAt: string; endsAt?: string | null }, b: { startsAt: string; endsAt?: string | null }): boolean {
  const span = (x: { startsAt: string; endsAt?: string | null }): [number, number] => {
    const from = Date.parse(x.startsAt), to = x.endsAt ? Date.parse(x.endsAt) : NaN;
    return [from, Number.isFinite(to) && to > from ? to : from + DEFAULT_BOOKING_MINUTES * 60_000];
  };
  const [as, ae] = span(a), [bs, be] = span(b);
  return as < be && bs < ae;
}

/** A slot's bookings by hand (`usedBy`) other than the game being moved: any one of them makes it not open (S5·3c). */
export function usedByOther(usedBy: readonly string[] | undefined, exceptGameId?: string | null): boolean {
  const own = exceptGameId ? bookingKey({ id: exceptGameId, kind: 'game' }) : null;
  return (usedBy ?? []).some(k => k !== own);
}

/** A game that holds its slot: on or played, and dated (mig 561's and mig 570's `taken` test, in one place for the page). */
export const holdsSlot = (g: { status: string; scheduledAt: string | null }) =>
  (g.status === 'scheduled' || g.status === 'completed') && !!g.scheduledAt;
