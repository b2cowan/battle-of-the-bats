/**
 * lib/scores-view.ts — PURE (client-safe) contract + view helpers for the Unified Home
 * Scores tab (Phase 3). No server-only dependency, so both the server resolver
 * (lib/scores-feed.ts → /api/consumer/scores) and the client (ScoresClient, signed-out
 * device follows) import it — same split as lib/home-following.ts vs lib/follow-feed.ts.
 *
 * Two jobs:
 *  1. The shared payload contract (ScoresEvent / ScoresGameRow / ScoresPayload) + the
 *     reason-chip vocabulary and its precedence (membership wins over Following).
 *  2. Pure view assembly for the games list: bucket rows into Live / upcoming day
 *     groups / past day groups, in the binding order (Live pinned first, then Today →
 *     later, then Yesterday backward), so the component stays declarative.
 */
import { daysBetweenDateStrings } from './timezone';
import { rowStateWords } from './my-schedule-view';
import { deriveGameResult } from './coach-game-day';

/** Why an entity is on your Scores tab. Precedence: a membership chip always beats a
 *  fan Following chip (a coach sees their team without following it). */
export type ScoresReason = 'coach' | 'staff' | 'official' | 'following';

export const REASON_LABEL: Record<ScoresReason, string> = {
  coach: 'Coach',
  staff: 'Staff',
  official: 'Volunteer',
  following: 'Following',
};

/** Lower = stronger. Memberships (coach/staff/official) all beat Following; among
 *  memberships "your team is here" (coach) reads as the most personal relationship. */
export const REASON_RANK: Record<ScoresReason, number> = {
  coach: 0,
  staff: 1,
  official: 2,
  following: 3,
};

/** The stronger (lower-rank) of two reasons — used to collapse a tournament reachable
 *  via several relationships to one chip. */
export function strongerReason(a: ScoresReason, b: ScoresReason): ScoresReason {
  return REASON_RANK[a] <= REASON_RANK[b] ? a : b;
}

/** A single team-game row in the games list (member/followed teams only). */
export interface ScoresGameRow {
  /** `${teamId}:${gameId}` — stable React key (one game can surface under two of your teams). */
  key: string;
  gameId: string;
  teamId: string;
  teamName: string;
  opponentName: string | null;
  /** The phone row's title: "vs Oakville", "at Oakville" for an away game, as Schedule says it. */
  matchup: string;
  orgSlug: string;
  tournamentSlug: string;
  tournamentName: string;
  /** Game-detail deep-link. */
  href: string;
  /** `noScore`: over with no score entered (`isGameOverUnscored`). */
  state: 'live' | 'unofficial' | 'final' | 'upcoming' | 'noScore';
  live: boolean;
  myScore: number | null;
  oppScore: number | null;
  /** Tournament-local calendar date (YYYY-MM-DD) — the day-bucket key. */
  date: string;
  /** 0 = today, 1 = tomorrow, -1 = yesterday (tournament-local calendar days). */
  dayOffset: number;
  /** "Today" / "Tomorrow" / "Jul 18" — the day-group header label. */
  dayLabel: string;
  /** Local start time ("6:00 p.m."); null when none is set. */
  timeLabel: string | null;
  location: string | null;
  reason: ScoresReason;
  /** Scheduled start (ms) for stable in-day ordering. */
  sortMs: number;
}

/** A compact event tile in the Your events grid (one per followed/member tournament). */
export interface ScoresEvent {
  /** `${orgSlug}/${tournamentSlug}` — stable key + dedupe key. */
  key: string;
  orgSlug: string;
  tournamentSlug: string;
  name: string;
  /** The event's own schedule page (tap target — never expands inline). */
  href: string;
  logoUrl: string | null;
  reason: ScoresReason;
  group: 'live' | 'upcoming' | 'completed';
  /** The ONE status fragment: "● 3 live" / "12 today" / "Next: Sat 10 AM" / "Completed · Jul 12". */
  fragment: string;
  /** The same status in plain words, for a phone's row: "1 game today", "Next game tomorrow, 10:00 a.m.". */
  caption: string;
  liveCount: number;
  /** Ordering key: group rank first, then time within the group. */
  sortMs: number;
}

/** F4: ONE rollup tile per followed organization in the Your events grid (round monogram +
 *  Following chip + one mono fragment; tap → the org page). Present only while the org has
 *  something live/upcoming/≤1-week-completed — Home holds the durable off-season card. */
export interface ScoresOrgTile {
  /** `org:${orgSlug}` — stable key, namespaced so it can't collide with a ScoresEvent key. */
  key: string;
  orgSlug: string;
  orgName: string;
  /** The org landing page (self-routes to its one live event when exactly one is on). */
  href: string;
  logoUrl: string | null;
  /** The ONE mono rollup fragment ("Live now · {event}" / "Today · {event}" / "Next · {event} · {dates}"). */
  fragment: string;
  /** The same in plain words, for a phone's row: "Next: Fall Ball, Oct 3–5". */
  caption: string;
  live: boolean;
}

export interface ScoresPayload {
  signedIn: boolean;
  /** Tournament-local "today" the rows were bucketed against (YYYY-MM-DD). */
  today: string;
  events: ScoresEvent[];
  games: ScoresGameRow[];
  /** F4: followed-org rollup tiles (additive — the shipped ScoresEvent contract is untouched). */
  orgTiles: ScoresOrgTile[];
  /** Live game rows — the number on the [Live •N] filter pill. */
  liveCount: number;
}

/** Whole calendar days from `today` to `date`, both `YYYY-MM-DD` and both already in
 *  tournament-local time (game.date is stored wall-clock), so this is pure date math —
 *  no timezone needed here (the tz correctness lives in lib/timezone on the server).
 *  Delegates to the shared date-string primitive so the diff formula lives in one place. */
export function dayOffset(date: string, today: string): number {
  return daysBetweenDateStrings(today, date);
}

export interface ScoresDayGroup {
  /** The group's date (YYYY-MM-DD). */
  date: string;
  label: string;
  dayOffset: number;
  rows: ScoresGameRow[];
}

/** The first window of games (design R2-1): live + today + next 3 days + last 7 days.
 *  Everything else hides behind the "Show later" / "Show earlier" ghost buttons. */
export const FUTURE_WINDOW_DAYS = 3;
export const PAST_WINDOW_DAYS = 7;

/**
 * Assemble the games list from flat rows:
 *  - `live`  = every live row, earliest first — pinned above all day groups;
 *  - `today` = today's other rows, played or not (One app C3-B: "Today", never "Next up" over a game that is over);
 *  - `upcoming` = rows after today, grouped by day, days ascending ("Coming up");
 *  - `past`  = non-live rows before today, grouped by day, most-recent day first ("Earlier").
 * Each day group carries its `dayOffset` so the component can split the initial window
 * from the "show more" overflow without re-deriving dates.
 */
export function buildScoresView(games: ScoresGameRow[]): {
  live: ScoresGameRow[];
  today: ScoresGameRow[];
  upcoming: ScoresDayGroup[];
  past: ScoresDayGroup[];
} {
  const live: ScoresGameRow[] = [];
  const byDay = new Map<string, ScoresGameRow[]>();
  for (const g of games) {
    if (g.live) { live.push(g); continue; }
    const list = byDay.get(g.date);
    if (list) list.push(g);
    else byDay.set(g.date, [g]);
  }
  live.sort((a, b) => a.sortMs - b.sortMs);

  const groups: ScoresDayGroup[] = [];
  for (const [date, rows] of byDay) {
    rows.sort((a, b) => a.sortMs - b.sortMs);
    groups.push({ date, label: rows[0].dayLabel, dayOffset: rows[0].dayOffset, rows });
  }

  const upcoming = groups
    .filter(g => g.dayOffset > 0)
    .sort((a, b) => a.dayOffset - b.dayOffset); // tomorrow → later
  const past = groups
    .filter(g => g.dayOffset < 0)
    .sort((a, b) => b.dayOffset - a.dayOffset); // yesterday → older
  return { live, today: groups.find(g => g.dayOffset === 0)?.rows ?? [], upcoming, past };
}

/** The days shown before "Show later" / "Show earlier results": those inside the window, or the nearest one when none is, so a
 *  heading always stands over a game. Both lists run outward from today. */
export function firstDays(days: ScoresDayGroup[], windowDays: number): ScoresDayGroup[] {
  const near = days.filter(g => Math.abs(g.dayOffset) <= windowDays);
  return near.length > 0 ? near : days.slice(0, 1);
}

/** The headings over the games, at every width (owner 2026-12-25); each stands only over games. */
export const SCORES_HEADINGS = { live: 'Live now', today: 'Today', upcoming: 'Coming up', past: 'Earlier' } as const;

/** A phone row's state, as Schedule's rows say it: the result or the running score, from this team's side. */
export function gameRowState(row: Pick<ScoresGameRow, 'state' | 'myScore' | 'oppScore'>): {
  words: string | null; note?: string; kind: 'live' | 'noScore' | 'result' | null;
} {
  const { state, myScore: mine, oppScore: theirs } = row;
  if (state === 'live') return { words: rowStateWords({ state, score: { mine, theirs } }), kind: 'live' };
  if (state === 'noScore') return { words: rowStateWords({ state }), kind: 'noScore' };
  if (state === 'upcoming') return { words: null, kind: null };
  const outcome = deriveGameResult(mine, theirs);
  if (!outcome || mine == null || theirs == null) return { words: state === 'final' ? 'Final' : 'Unofficial', kind: 'result' };
  return {
    words: rowStateWords({ state: null, result: { outcome, mine, theirs } }), kind: 'result',
    ...(state === 'unofficial' ? { note: 'Unofficial' } : {}),
  };
}
