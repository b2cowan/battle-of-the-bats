/**
 * lib/today.ts — TODAY, the signed-in app's first screen (One app R1, Session 1, 2026-12-17; plan §6, owner rulings 1, 2, 6).
 *
 * One read fills the whole screen (GET /api/consumer/today):
 *   · needs     "Needs you": one list across every hat this person wears, each row opening the exact place it is done in
 *   · next      what is next, by time: a live followed game first, then their teams' events, today's tournament days and
 *               the games they follow
 *   · home      their places and what they follow — Home's own sections, by Home's own rules (lib/consumer-home.ts)
 *
 * ⚠ NOTHING HERE DECIDES A FACT. Every count is the one its own screen already shows, read through the same function:
 *   club "This morning"         lib/club-brief.ts + lib/attention-summary.ts, named and opened by lib/club-morning-doors.ts
 *   an organizer's event        lib/tournament-worklist.ts (the admin nav's badges)
 *   a scorekeeper's day         lib/scorekeeper-scope.ts + lib/scorekeeper-buckets.ts (their screen's "To score")
 *   a coach's next event        nextOpenEvent (lib/coach-next-event.ts), prepOutstanding (lib/coach-overview.ts), the lineup
 *                               readiness the schedule reads, eventHeadcounts (lib/family-availability-coach.ts)
 * A row is here only where one of those reads fills it (build prompt: no "Families haven't answered", no "dues received").
 *
 * ⚠ NOBODY SEES MORE THAN THEIR ROLE SHOWS. Each club is read through that club's own gate (getAuthContextWithRole /
 * getAuthContextWithScope, and getAuthContext for a coach — members only, two-step honoured), and a coach's teams through
 * getCoachingAssignmentsForUser (live coaching seats only). A club whose gate refuses adds nothing; one that fails adds
 * nothing and the rest still answer. A removed person has no context, so they get nothing. A team with no live season is
 * not a coaching assignment, so it adds nothing.
 */
import 'server-only';
import type { User } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAuthContext, getAuthContextWithRole, getAuthContextWithScope } from '@/lib/api-auth';
import { getUserAccessContextsCached } from '@/lib/user-contexts';
import { todayReach } from '@/lib/today-reach';
import { readConsumerHomeAndFeed } from '@/lib/consumer-home';
import type { ConsumerHomePayload } from '@/lib/home-following';
import { readClubBrief } from '@/lib/club-brief';
import { readAttentionSummary } from '@/lib/attention-summary';
import { MORNING_BRIEF_DOORS, MORNING_REGISTRATION_DOORS, type MorningBriefKey } from '@/lib/club-morning-doors';
import { canOpenModule } from '@/lib/member-access';
import { tournamentWorklistCounts } from '@/lib/tournament-worklist';
import { scorekeeperTournamentsQuery } from '@/lib/scorekeeper-scope';
import { isToScore, toGameStatus } from '@/lib/scorekeeper-buckets';
import { canScore } from '@/lib/volunteer-jobs';
import { runsInviteOnlyEvents } from '@/lib/invite-only-event';
import { getActiveRepProgramYear, getCoachingAssignmentsForUser, getRepTeamEvents, getRepTeamLineupReadinessByEvent, type CoachingAssignment } from '@/lib/db';
import { nextOpenEvent, eventWindowOpen } from '@/lib/coach-next-event';
import { prepOutstanding } from '@/lib/coach-overview';
import { COACH_GAME_EVENT_TYPES } from '@/lib/coach-tournament-games';
import { canViewSchedule } from '@/lib/coach-capabilities';
import { lineupBuilderHref } from '@/lib/lineups-address';
import { opponentPhrase } from '@/lib/family-schedule-format';
import { syncTournamentGameMirrorSafely } from '@/lib/rep-tournament-game-mirror';
import { eventHeadcounts } from '@/lib/family-availability-coach';
import { getSportPack, eventSurfaceLabel } from '@/lib/sports';
import { tournamentToday, zonedWallClockToUtc, orgDayKey } from '@/lib/timezone';
import { pluralize } from '@/lib/utils';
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
  kind: 'team' | 'followed' | 'tournament';
  /** When it starts, as an instant; null when not set (a followed game with no time yet). */
  startsAt: string | null;
  live?: boolean;
  /** "vs Hawks", "Practice", a tournament's name. */
  title: string;
  /** Whose it is: the team, or the club. */
  who: string;
  place: string | null;
  href: string;
  /** A coach's own event, for a coach who can mark attendance: the one count, as staff and families set it. */
  attendance?: { in: number; out: number; maybe: number; notMarked: number } | null;
  /** A followed game in progress or just played. */
  score?: { mine: number | null; theirs: number | null } | null;
  /** A tournament running today, for its staff. */
  day?: { games: number; finished: number; nextStart: string | null } | null;
  actions: { label: string; href: string }[];
}

export interface TodayPayload {
  home: ConsumerHomePayload;
  needs: TodayNeed[];
  next: TodayEvent[];
}

const HOUR_MS = 60 * 60 * 1000;
/** How far ahead "Next" looks: a week and a day, so next week's same-night practice shows. */
const LOOKAHEAD_MS = 8 * 24 * HOUR_MS;
/** Upcoming events kept per team, and on the screen in all. */
const PER_TEAM = 3;
const NEXT_MAX = 8;

const orgBase = (orgSlug: string) => `/${orgSlug}/admin`;

/** A read that fails costs its own rows, never the screen. Logged, so a silent gap is findable. */
async function quietly<T>(label: string, read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch (e) {
    console.error(`[today] ${label} failed:`, e instanceof Error ? e.message : e);
    return fallback;
  }
}

// ── A club's staff: "This morning" ──────────────────────────────────────────────────────────────────────────────────────────
async function clubNeeds(orgSlug: string): Promise<TodayNeed[]> {
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return [];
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
  // The tournament registration count is NOT taken from here: the organizer's rows below count it per event, as the admin
  // nav does, and opening the event they belong to.
  return rows;
}

// ── Tournament staff: an organizer's event worklist, a scorekeeper's games, and today's tournament days ───────────────────────
interface TournamentRead { needs: TodayNeed[]; days: TodayEvent[] }

async function tournamentWork(orgSlug: string, asScorekeeper: { home: string } | null): Promise<TournamentRead> {
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { needs: [], days: [] };
  const organizes = canOpenModule(ctx, ctx.org, 'module_tournaments');
  const scores = !!asScorekeeper && canScore(ctx.role, ctx.capabilities);
  if (!organizes && !scores) return { needs: [], days: [] };
  if (ctx.assignedTournamentIds !== null && ctx.assignedTournamentIds.length === 0) return { needs: [], days: [] };

  const { data, error } = await scorekeeperTournamentsQuery(ctx);
  if (error) throw error;
  const events = ((data ?? []) as { id: string; name: string; slug: string | null; status: string | null }[]);
  if (events.length === 0) return { needs: [], days: [] };

  const today = tournamentToday();
  const { data: games, error: gamesErr } = await supabaseAdmin
    .from('games').select('tournament_id, game_time, status')
    .in('tournament_id', events.map(e => e.id)).eq('game_date', today);
  if (gamesErr) throw gamesErr;

  const needs: TodayNeed[] = [];
  const days: TodayEvent[] = [];
  const nowMs = Date.now();
  const base = orgBase(orgSlug);
  const inviteOnly = runsInviteOnlyEvents(ctx.org.planId);

  await Promise.all(events.map(async ev => {
    const its = ((games ?? []) as { tournament_id: string; game_time: string | null; status: string | null }[])
      .filter(g => g.tournament_id === ev.id)
      .map(g => ({ status: toGameStatus(g.status), at: g.game_time ? zonedWallClockToUtc(today, g.game_time) : null }))
      .filter(g => g.status !== 'cancelled');
    const toScore = its.filter(g => isToScore(g.status));
    const place = ev.name;
    const open = `${base}/tournaments/dashboard?tournamentId=${ev.id}`;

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
    if (scores && toScore.length > 0) {
      needs.push({ key: `t:${ev.id}:score`, title: `${pluralize(toScore.length, 'game')} to score`, place, href: asScorekeeper!.home });
    }
    if (its.length > 0) {
      const starts = its.map(g => g.at).filter((a): a is string => !!a).sort();
      const nextStart = toScore.map(g => g.at).filter((a): a is string => !!a && new Date(a).getTime() >= nowMs).sort()[0] ?? null;
      days.push({
        key: `day:${ev.id}`, kind: 'tournament', startsAt: nextStart ?? starts[0] ?? null,
        title: ev.name, who: ctx.org.name, place: null, href: organizes ? open : asScorekeeper!.home,
        day: { games: its.length, finished: its.length - toScore.length, nextStart },
        actions: [
          ...(scores ? [{ label: 'Enter scores', href: asScorekeeper!.home }] : []),
          ...(organizes ? [{ label: 'Open tournament', href: open }] : []),
        ],
      });
    }
  }));
  return { needs, days };
}

// ── A coach's teams: the next events, and on game day what is still undone ─────────────────────────────────────────────────────
interface CoachRead { needs: TodayNeed[]; events: TodayEvent[] }

const isGame = (e: RepTeamEvent) => (COACH_GAME_EVENT_TYPES as readonly string[]).includes(e.eventType);

function eventTitle(e: RepTeamEvent): string {
  if (isGame(e)) return e.opponent ? opponentPhrase(e.opponent, e.homeAway ?? null) : (e.name || 'Game');
  return e.name || 'Practice';
}

async function teamWork(orgId: string, orgSlug: string, a: CoachingAssignment, nowMs: number): Promise<CoachRead> {
  // A coach who cannot see the schedule is shown none of it here either.
  if (!canViewSchedule(a.capabilities)) return { needs: [], events: [] };
  // The season the team's own screens read, so a row here opens the event it names.
  const season = await getActiveRepProgramYear(a.teamId);
  if (!season) return { needs: [], events: [] };
  // As the portal's schedule does before it reads: bring the team's tournament games up to date (debounced, never throws).
  // Nothing on the tournament side writes them, so without this a moved or newly placed game is missed.
  await syncTournamentGameMirrorSafely({ repTeamId: a.teamId, programYearId: season.id, programYearCreatedAt: season.createdAt, orgId });
  const all = await getRepTeamEvents(season.id, {
    from: new Date(nowMs - 12 * HOUR_MS).toISOString(),
    to: new Date(nowMs + LOOKAHEAD_MS).toISOString(),
  });
  const next = nextOpenEvent(all, nowMs);
  if (!next) return { needs: [], events: [] };
  const upcoming = all
    .filter(e => e.status === 'scheduled' && eventWindowOpen(e, nowMs) && e.id !== next.id)
    .slice(0, PER_TEAM - 1);

  const base = `/${orgSlug}/coaches/teams/${a.teamId}`;
  const sport = getSportPack(a.teamSport);
  const attendanceHref = `${base}/schedule?event=${next.id}&tab=attendance`;
  const nextIsGame = isGame(next);
  const playsToday = nextIsGame && orgDayKey(next.startsAt) === tournamentToday();

  const [counts, lineupReady] = await Promise.all([
    a.capabilities.attendance ? eventHeadcounts(season.id, [next.id]) : Promise.resolve(null),
    a.capabilities.lineups && nextIsGame && playsToday
      ? getRepTeamLineupReadinessByEvent(season.id, sport.fieldPositions).then(r => r.statusByEvent[next.id] === 'ready')
      : Promise.resolve(null),
  ]);
  const c = counts?.[next.id] ?? null;

  const needs: TodayNeed[] = [];
  // Game day (the Overview's phase: the next event is a game, today, and the team has players): what this coach can still do.
  const gameDay = playsToday && (c === null || c.total > 0);
  if (gameDay) {
    const left = prepOutstanding(a.capabilities, { lineupReady, attendanceTaken: !!c && c.in + c.out > 0 });
    if (left.lineup) needs.push({ key: `coach:${next.id}:lineup`, title: 'Build lineup', place: a.teamName, href: lineupBuilderHref(base, next.id, { returnTo: base }), at: next.startsAt });
    if (left.attendance) needs.push({ key: `coach:${next.id}:attendance`, title: 'Take attendance', place: a.teamName, href: attendanceHref, at: next.startsAt });
  }

  const place = (e: RepTeamEvent) => [e.location, e.fieldNumber ? eventSurfaceLabel(a.teamSport, e) : null].filter(Boolean).join(', ') || null;
  const events: TodayEvent[] = [next, ...upcoming].map((e, i) => ({
    key: `ev:${e.id}`, kind: 'team', startsAt: e.startsAt, title: eventTitle(e), who: a.teamName, place: place(e),
    href: `${base}/schedule?event=${e.id}`,
    attendance: i === 0 && c ? { in: c.in, out: c.out, maybe: c.maybe, notMarked: Math.max(0, c.total - c.in - c.out - c.maybe) } : null,
    actions: i === 0 ? [
      ...(nextIsGame && a.capabilities.lineups ? [{ label: 'Open lineup', href: lineupBuilderHref(base, e.id, { returnTo: base }) }] : []),
      ...(a.capabilities.attendance ? [{ label: 'Attendance', href: attendanceHref }] : []),
    ] : [],
  }));
  return { needs, events };
}

async function coachWork(orgId: string, orgSlug: string, userId: string, nowMs: number): Promise<CoachRead> {
  // The portal's own gate first: it holds the club's two-step requirement (a required coach without it reads nothing),
  // which the assignment lookup does not.
  if (!(await getAuthContext({ orgSlug, requireOrgSlug: true }))) return { needs: [], events: [] };
  const assignments = await getCoachingAssignmentsForUser(orgId, userId);
  // One seat per team, the first, as the team's own routes take it: a team holding two seasons is coached once.
  const byTeam = new Map<string, CoachingAssignment>();
  for (const a of assignments) if (!byTeam.has(a.teamId)) byTeam.set(a.teamId, a);
  const reads = await Promise.all([...byTeam.values()].map(a => quietly(`team ${a.teamId}`, () => teamWork(orgId, orgSlug, a, nowMs), { needs: [], events: [] })));
  return { needs: reads.flatMap(r => r.needs), events: reads.flatMap(r => r.events) };
}

// ── The whole screen ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function readToday(user: User & { email: string }): Promise<TodayPayload> {
  const contexts = await getUserAccessContextsCached(user.id, user.email);
  const nowMs = Date.now();
  const { staffOrgs, officials, coaches } = todayReach(contexts);

  const [homeRead, club, tournaments, scorekeeping, coaching] = await Promise.all([
    readConsumerHomeAndFeed(user, contexts),
    Promise.all(staffOrgs.map(slug => quietly(`club ${slug}`, () => clubNeeds(slug), []))),
    Promise.all(staffOrgs.map(slug => quietly(`events ${slug}`, () => tournamentWork(slug, null), { needs: [], days: [] }))),
    Promise.all(officials.map(o => quietly(`scorekeeping ${o.orgSlug}`, () => tournamentWork(o.orgSlug, { home: o.home }), { needs: [], days: [] }))),
    Promise.all(coaches.map(c => quietly(`coaching ${c.orgSlug}`, () => coachWork(c.orgId, c.orgSlug, user.id, nowMs), { needs: [], events: [] }))),
  ]);

  // One membership per club, so a club is read as staff or as scorekeeper, never both: no tournament day arrives twice.
  const days = [...tournaments, ...scorekeeping].flatMap(t => t.days);

  const followed: TodayEvent[] = homeRead.feed
    .filter(f => f.group === 'live' || (f.group === 'upcoming' && f.startsAt && new Date(f.startsAt).getTime() - nowMs < LOOKAHEAD_MS))
    .map(f => ({
      key: `f:${f.orgSlug}/${f.tournamentSlug}/${f.teamId}`, kind: 'followed' as const, startsAt: f.startsAt ?? null,
      live: f.group === 'live', title: f.opponentName ? `vs ${f.opponentName}` : f.tournamentName, who: f.teamName,
      place: f.location, href: f.href, score: f.group === 'live' ? { mine: f.myScore, theirs: f.oppScore } : null, actions: [],
    }));

  const startMs = (e: TodayEvent) => (e.startsAt ? new Date(e.startsAt).getTime() : Number.MAX_SAFE_INTEGER);
  // A live followed game shows first with its score (build prompt); then everything else by when it starts.
  const next = [...followed.filter(e => e.live), ...[...coaching.flatMap(c => c.events), ...days, ...followed.filter(e => !e.live)].sort((a, b) => startMs(a) - startMs(b))]
    .slice(0, NEXT_MAX);

  const needs = [
    ...club.flat(),
    ...tournaments.flatMap(t => t.needs),
    ...scorekeeping.flatMap(t => t.needs),
    ...coaching.flatMap(c => c.needs).sort((a, b) => (a.at ?? '').localeCompare(b.at ?? '')),
  ];
  return { home: homeRead.home, needs, next };
}
