/**
 * lib/today.ts — TODAY, the signed-in app's first screen (One app R1, Session 1, 2026-12-17; plan §6, owner rulings 1, 2, 6).
 *
 * One read fills the whole screen (GET /api/consumer/today):
 *   · needs     "Needs you": one list across every hat this person wears, each row opening the exact place it is done in
 *   · next      what is next, by time: the first rows of Schedule's own list (lib/my-schedule.ts — ONE LIST, Session 3 ruling
 *               7), a live game first, then everything still ahead, eight at most; a week with nothing to come shows the one
 *               event after it instead (One app C3, ruling 4)
 *   · missed    a part of either failed to load. The screen says so: an empty section is only ever left out, or called
 *               "Nothing coming up", when everything it is read from answered
 *   · home      their places and what they follow — Home's own sections, by Home's own rules (lib/consumer-home.ts)
 *
 * ⚠ NOTHING HERE DECIDES A FACT. Every count is the one its own screen already shows, read through the same function:
 *   club "This morning"         lib/club-brief.ts + lib/attention-summary.ts, named and opened by lib/club-morning-doors.ts
 *   an organizer's event        lib/tournament-worklist.ts (the admin nav's badges)
 *   a scorekeeper's day         lib/scorekeeper-scope.ts + lib/scorekeeper-buckets.ts (their screen's "To score")
 *   a coach's next event        nextOpenEvent (lib/coach-next-event.ts), prepOutstanding (lib/coach-overview.ts), the lineup
 *                               readiness the schedule reads, eventHeadcounts (lib/family-availability-coach.ts, read by
 *                               Schedule's coach rows and handed here)
 * A row is here only where one of those reads fills it (build prompt: no "Families haven't answered", no "dues received").
 *
 * ⚠ NOBODY SEES MORE THAN THEIR ROLE SHOWS. Each club is read through that club's own gate (the role gate, asked once per club
 * for "This morning" and Schedule's club events both; the scope gate, the coach's portal gate and live seats in lib/my-schedule.ts). A club whose gate refuses adds
 * nothing; one that fails adds nothing and the rest still answer. A removed person has no context, so they get nothing. A
 * team with no live season is not a coaching assignment, so it adds nothing.
 */
import 'server-only';
import type { User } from '@supabase/supabase-js';
import { getUserAccessContextsCached } from '@/lib/user-contexts';
import { todayReach } from '@/lib/today-reach';
import { readConsumerHomeAndFeed } from '@/lib/consumer-home';
import type { ConsumerHomePayload } from '@/lib/home-following';
import { readClubBrief } from '@/lib/club-brief';
import { readAttentionSummary } from '@/lib/attention-summary';
import { MORNING_BRIEF_DOORS, MORNING_REGISTRATION_DOORS, type MorningBriefKey } from '@/lib/club-morning-doors';
import { canOpenModule } from '@/lib/member-access';
import { tournamentWorklistCounts } from '@/lib/tournament-worklist';
import { finishedCampsCount } from '@/lib/club-camp-money';
import { isToScore, toGameStatus } from '@/lib/scorekeeper-buckets';
import { runsInviteOnlyEvents } from '@/lib/invite-only-event';
import { getRepTeamLineupReadinessByEvent } from '@/lib/db';
import { nextOpenEvent } from '@/lib/coach-next-event';
import { prepOutstanding } from '@/lib/coach-overview';
import { lineupBuilderHref } from '@/lib/lineups-address';
import { getSportPack } from '@/lib/sports';
import { addCalendarDays, tournamentToday, orgDayKey } from '@/lib/timezone';
import { pluralize } from '@/lib/utils';
import {
  isRepGame, quietly as quietlyIn, readMySchedule, readNextBeyond, sharedOnce, sharedRoleGate, type CoachTeamWindow, type RoleGate, type TournamentWindow,
} from '@/lib/my-schedule';
import { isTwoStepRequiredError } from '@/lib/two-step-gate';
import { twoStepStepUrl } from '@/lib/two-step-paths';
import { nextRows, rowAhead, type ScheduleRow, type ScheduleSource } from '@/lib/my-schedule-view';
import type { RepTeamEvent } from '@/lib/types';

/** One "Needs you" row: what is waiting, whose it is, and the one place it is done in. */
export interface TodayNeed {
  key: string;
  /** "3 games to finalize", "Build lineup". */
  title: string;
  /** Whose it is: the club, team or event. */
  place: string;
  href: string;
  /** When it is for, as an instant — the screen words it ("tonight, 7:30 p.m."). */
  at?: string | null;
}

/** What one followed or coached game, practice or tournament day looks like on Today's "Next". */
export interface TodayEvent {
  key: string;
  kind: ScheduleSource;
  /** The club-local day it falls on (YYYY-MM-DD). */
  date: string;
  /** When it starts, as an instant; null when not set (a followed game with no time yet). */
  startsAt: string | null;
  /** A club event with no time: its day, no clock. */
  allDay?: boolean;
  live?: boolean;
  /** "vs Hawks", "Practice", a tournament's name. */
  title: string;
  /** Whose it is: the team, or the club. */
  who: string;
  place: string | null;
  href: string;
  /** A coach's own event, for a coach who can mark attendance: the one count, as staff and families set it. */
  attendance?: ScheduleRow['attendance'];
  /** Today's game, over with no score entered: it keeps its row and says so. Never the first row while anything is ahead. */
  noScore?: boolean;
  /** A followed game in progress or just played. */
  score?: { mine: number | null; theirs: number | null } | null;
  /** A tournament day, for its staff: its games, how many are over, the next start. */
  day?: { games: number; finished: number; nextStart: string | null } | null;
  actions: { label: string; href: string }[];
}

export interface TodayPayload {
  home: ConsumerHomePayload;
  needs: TodayNeed[];
  next: TodayEvent[];
  /** Something that fills `needs` or `next` failed to load, so an empty one is not "nothing". */
  missed: { needs: boolean; next: boolean };
  /** A club requires two-step sign-in and has not had it from this session, so its part is absent: where to do it, coming
   *  back here. Null otherwise. Not `missed`: trying again does not help. */
  twoStepHref: string | null;
  /** They hold or follow something with a schedule (a followed club team shows in none of Home's sections), so an empty
   *  screen is not a new account's. */
  hasSchedule: boolean;
}

/** One place's "Needs you" rows, and whether some of them failed to load. */
type NeedsRead = { needs: TodayNeed[]; missed: boolean };
const NO_NEEDS: NeedsRead = { needs: [], missed: false };
const NEEDS_FAILED: NeedsRead = { needs: [], missed: true };

/** How far ahead "Next" looks: a week and a day, so next week's same-night practice shows. */
const NEXT_DAYS = 8;
/** Rows on the screen in all (ruling 7 keeps the cap). */
const NEXT_MAX = 8;

const orgBase = (orgSlug: string) => `/${orgSlug}/admin`;

/** One place's needs: a failure costs its own rows and says so, never the screen. A club waiting for two-step sign-in is not a
 *  failure; Schedule's read of the same club says it (`locked`). */
const quietly = (label: string, read: () => Promise<NeedsRead>) => quietlyIn(label, () => read().catch(e => {
  if (isTwoStepRequiredError(e)) return NO_NEEDS;
  throw e;
}), NEEDS_FAILED, 'today');

// ── A club's staff: "This morning" ──────────────────────────────────────────────────────────────────────────────────────────
async function clubNeeds(orgSlug: string, roleGate: RoleGate): Promise<NeedsRead> {
  const ctx = await roleGate(orgSlug);
  if (!ctx) return NO_NEEDS;
  const [read, attention] = await Promise.all([
    readClubBrief(ctx, { countsForToday: true }),
    readAttentionSummary(ctx, { leagueOnly: true }),
  ]);
  const base = orgBase(orgSlug);
  const can = { repTeams: canOpenModule(ctx, ctx.org, 'module_rep_teams'), accounting: canOpenModule(ctx, ctx.org, 'module_accounting') };
  const rows: TodayNeed[] = [];
  // A failed brief is not a zero (the club's own screen says so): Today drops its rows rather than print a calm nothing.
  if (!('error' in read)) {
    for (const key of Object.keys(MORNING_BRIEF_DOORS) as MorningBriefKey[]) {
      const n = read.brief.counts[key] ?? 0;
      const href = n > 0 ? MORNING_BRIEF_DOORS[key].href(base, read.brief.detail, can) : null;
      if (href) rows.push({ key: `club:${ctx.org.id}:${key}`, title: `${n} ${MORNING_BRIEF_DOORS[key].label.toLowerCase()}`, place: ctx.org.name, href });
    }
  }
  if (attention.pendingLeagueCount > 0) {
    const door = MORNING_REGISTRATION_DOORS.league;
    rows.push({
      key: `club:${ctx.org.id}:league`, title: `${attention.pendingLeagueCount} ${door.label.toLowerCase()} ${door.sub}`,
      place: ctx.org.name, href: door.href(base, attention.openLeagueSeasonId),
    });
  }
  // Board Ready Stage 7 Session 3 (C8): camp sign-ups to review, read through the same summary (held camps answer 0).
  if (attention.pendingCampCount > 0) {
    const door = MORNING_REGISTRATION_DOORS.camps;
    rows.push({
      key: `club:${ctx.org.id}:camps`, title: `${attention.pendingCampCount} ${door.label.toLowerCase()} ${door.sub}`,
      place: ctx.org.name, href: door.href(base),
    });
  }
  // Session 5 second half (C21): families still owing the rest of a camp fee, read through the same summary.
  if (attention.campRestOwing.families > 0) {
    const door = MORNING_REGISTRATION_DOORS.campRest;
    rows.push({
      key: `club:${ctx.org.id}:campRest`, title: `${attention.campRestOwing.families} ${door.sub(attention.campRestOwing.families)} of a camp fee`,
      place: ctx.org.name, href: door.href(base, attention.campRestOwing.eventId),
    });
  }
  // Session 6 (/legal O-1): camps that are over with a refund to send, money to give back or a request to withdraw to answer.
  if (finishedCampsCount(attention.finishedCamps) > 0) {
    const door = MORNING_REGISTRATION_DOORS.finishedCamps;
    rows.push({
      key: `club:${ctx.org.id}:finishedCamps`, title: `${door.label}: ${door.sub(attention.finishedCamps)}`,
      place: ctx.org.name, href: door.href(base, attention.finishedCamps.eventId),
    });
  }
  // The tournament registration count is NOT taken from here: the organizer's rows below count it per event, as the admin
  // nav does, and opening the event they belong to.
  return { needs: rows, missed: 'error' in read || attention.missed };
}

// ── Tournament staff: an organizer's event worklist and a scorekeeper's games (their days are Schedule's rows) ───────────────────
async function tournamentWork(t: TournamentWindow, today: string): Promise<NeedsRead> {
  // The club's own scope gate and the window's games, as Schedule's tournament days read them (lib/my-schedule.ts): read once,
  // so the two never disagree.
  const { orgSlug, asScorekeeper, scope: { ctx, organizes, scores, events } } = t;
  const needs: TodayNeed[] = [];
  const base = orgBase(orgSlug);
  const inviteOnly = runsInviteOnlyEvents(ctx.org.planId);

  await Promise.all(events.map(async ev => {
    const its = t.games
      .filter(g => g.tournament_id === ev.id && g.game_date === today)
      .map(g => ({ status: toGameStatus(g.status) }))
      .filter(g => g.status !== 'cancelled');
    const toScore = its.filter(g => isToScore(g.status));
    const place = ev.name;

    // The organizer's worklist: an ACTIVE event (the admin nav counts the event they are on).
    if (organizes && ev.status === 'active') {
      const counts = await tournamentWorklistCounts(ev.id);
      if (counts.results > 0) {
        needs.push({ key: `t:${ev.id}:finalize`, title: `${pluralize(counts.results, 'game')} to finalize`, place, href: `${base}/tournaments/results?tournamentId=${ev.id}` });
      }
      // Never on an invite-only event: no team waits to be reviewed there (the admin strip's own rule).
      if (counts.registrations > 0 && !inviteOnly) {
        needs.push({ key: `t:${ev.id}:review`, title: `${pluralize(counts.registrations, 'team')} to review`, place, href: `${base}/tournaments/registrations?tournamentId=${ev.id}` });
      }
    }
    // Never a finished event's: Field scores lists those games closed, so nobody can score them (One app C7-A).
    if (scores && ev.status !== 'completed' && toScore.length > 0) {
      needs.push({ key: `t:${ev.id}:score`, title: `${pluralize(toScore.length, 'game')} to score`, place, href: asScorekeeper!.home });
    }
  }));
  return { needs, missed: false };
}

// ── A coach's teams: on game day, what is still undone (their events are Schedule's rows) ─────────────────────────────────────
const attendanceHref = (base: string, eventId: string) => `${base}/schedule?event=${eventId}&tab=attendance`;

/** On the game day of the team's next open event (from the window Schedule already read), what this coach can still do. */
async function teamWork(t: CoachTeamWindow, nowMs: number): Promise<NeedsRead> {
  const a = t.assignment;
  const next = nextOpenEvent(t.events, nowMs);
  if (!next) return NO_NEEDS;
  const base = t.base;
  const nextIsGame = isRepGame(next);
  const playsToday = nextIsGame && orgDayKey(next.startsAt) === tournamentToday();
  const lineupReady = a.capabilities.lineups && nextIsGame && playsToday
    ? await getRepTeamLineupReadinessByEvent(t.seasonId, getSportPack(a.teamSport).fieldPositions).then(r => r.statusByEvent[next.id] === 'ready')
    : null;
  // The attendance count Schedule read (eventHeadcounts), only for a coach who can mark attendance.
  const c = t.counts?.[next.id] ?? null;

  const needs: TodayNeed[] = [];
  // Game day (the Overview's phase: the next event is a game, today, and the team has players): what this coach can still do.
  const gameDay = playsToday && (c === null || c.total > 0);
  if (gameDay) {
    const left = prepOutstanding(a.capabilities, { lineupReady, attendanceTaken: !!c && c.in + c.out > 0 });
    if (left.lineup) needs.push({ key: `coach:${next.id}:lineup`, title: 'Build lineup', place: a.teamName, href: lineupBuilderHref(base, next.id, { returnTo: base }), at: next.startsAt });
    if (left.attendance) needs.push({ key: `coach:${next.id}:attendance`, title: 'Take attendance', place: a.teamName, href: attendanceHref(base, next.id), at: next.startsAt });
  }
  return { needs, missed: false };
}

/** The lead card's doors on a coach's own next event: the lineup (a game, for a coach who builds lineups) and attendance. */
function coachActions(t: CoachTeamWindow, e: RepTeamEvent): TodayEvent['actions'] {
  const { base, assignment: a } = t;
  return [
    ...(isRepGame(e) && a.capabilities.lineups ? [{ label: 'Open lineup', href: lineupBuilderHref(base, e.id, { returnTo: base }) }] : []),
    ...(a.capabilities.attendance ? [{ label: 'Attendance', href: attendanceHref(base, e.id) }] : []),
  ];
}

/** A Schedule row as Today's "Next" draws it: the same row, in Today's card and row shape. */
function asTodayEvent(r: ScheduleRow, groupName: string, actions: TodayEvent['actions']): TodayEvent {
  const d = r.tournamentDay;
  return {
    key: r.key, kind: r.source, date: r.day, noScore: r.state === 'noScore' || undefined,
    startsAt: d?.nextStart ?? r.startsAt, allDay: r.allDay && !d ? true : undefined,
    live: r.state === 'live' || undefined,
    // A club's or a tournament's own row names its club where a team's names the team.
    title: r.what, who: r.who ?? groupName, place: r.place, href: r.door.href,
    attendance: r.attendance ?? null,
    score: r.state === 'live' ? r.score ?? null : null,
    day: d ? { games: d.games, finished: d.finished, nextStart: d.nextStart } : null,
    actions,
  };
}

// ── The whole screen ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function readToday(user: User & { email: string }): Promise<TodayPayload> {
  const contexts = await getUserAccessContextsCached(user.id, user.email);
  const nowMs = Date.now();
  const { staffOrgs } = todayReach(contexts);
  const today = tournamentToday();
  // Each club's role gate is asked once, for "This morning" and Schedule's club events both.
  const roleGate = sharedRoleGate();
  // …and what is followed is read once, for the week and for the look past it.
  const once = sharedOnce();

  const [homeRead, club, read] = await Promise.all([
    readConsumerHomeAndFeed(user, contexts),
    Promise.all(staffOrgs.map(slug => quietly(`club ${slug}`, () => clubNeeds(slug, roleGate)))),
    // ONE LIST (ruling 7): "Next" is the first rows of Schedule's own read, from today for a week and a day. The same read
    // hands back each coached team's window and each club's tournaments, so their work below asks nothing twice.
    readMySchedule(user, contexts, { from: today, to: addCalendarDays(today, NEXT_DAYS) }, { roleGate, once }).then(async week => {
      // Nothing to come this week: the one event after it. Not asked for a person with nothing that has a schedule.
      const look = week.schedule.groups.length > 0 && !week.schedule.rows.some(r => rowAhead(r, nowMs, today));
      const [beyond, tournaments, coaching] = await Promise.all([
        look ? readNextBeyond(user, contexts, today, NEXT_DAYS + 1, nowMs, { roleGate, once }) : null,
        Promise.all(week.tournaments.map(t => quietly(`events ${t.orgSlug}`, () => tournamentWork(t, today)))),
        Promise.all(week.coachTeams.map(t => quietly(`team ${t.assignment.teamId}`, () => teamWork(t, nowMs)))),
      ]);
      return { ...week, beyond, tournaments, coaching };
    }),
  ]);
  const { schedule, coachTeams, beyond, tournaments, coaching } = read;
  const later = beyond?.found;

  // The lead card's doors belong to the coached event that leads "Next", whichever it is: a game with its result saved leaves
  // the list at once (3F), while the game-day window still calls it the team's next. Any other row opens its own door only.
  const coachedEvent = new Map<string, { t: CoachTeamWindow; e: RepTeamEvent }>([...coachTeams, ...(later?.read.coachTeams ?? [])].flatMap(t => t.events.map(e => [`ev:${e.id}`, { t, e }])));
  const leadDoors = (r: ScheduleRow) => { const c = coachedEvent.get(r.key); return c ? coachActions(c.t, c.e) : []; };

  // A live game shows first with its score (build prompt); then everything still ahead by when it starts.
  const groupName = new Map([...schedule.groups, ...(later?.read.schedule.groups ?? [])].map(g => [g.id, g.name]));
  const next = [...(later ? [later.row] : []), ...nextRows(schedule.rows, nowMs, today, NEXT_MAX)].slice(0, NEXT_MAX)
    .map((r, i) => asTodayEvent(r, groupName.get(r.group) ?? '', i === 0 && r.state !== 'noScore' ? leadDoors(r) : []));

  const needs = [
    ...club.flatMap(c => c.needs),
    ...tournaments.flatMap(t => t.needs),
    ...coaching.flatMap(c => c.needs).sort((a, b) => (a.at ?? '').localeCompare(b.at ?? '')),
  ];
  const missed = {
    needs: read.missed.work || homeRead.home.invitesMissed === true || [...club, ...tournaments, ...coaching].some(p => p.missed),
    next: read.missed.events || beyond?.missed === true,
  };
  const twoStepHref = read.locked && twoStepStepUrl(read.locked, '/today', read.locked === 'set_up' ? { why: 'required' } : {});
  return { home: homeRead.home, needs, next, missed, twoStepHref, hasSchedule: schedule.groups.length > 0 };
}
