/**
 * lib/my-schedule.ts — ONE PERSON'S SCHEDULE (One app R1, Session 3; drawing ONE_APP_R1_SCHEDULE_DRAWING.html, all eight asks
 * ruled 2026-12-18). Nothing listed a person's whole schedule before this; every piece of it was already read per team or per
 * club by the screen that owns it. This gathers them for one window of days, through each hat's own gate and its own read:
 *
 *   rep or club coach      the portal's gate, their live coaching seats; the team's events as the portal reads them (its season,
 *                          tournament games brought up to date first), attendance as marked (eventHeadcounts), and the club's
 *                          events listed for the team (readListedEvents)
 *   house league coach     their live seasons' games as last sent and practices (readCoachFeedEvents), and listed club events
 *   free coach             the team's own events (getBasicCoachTeamEvents) and its tournament games (getRegistrationGamesForTeam)
 *   follower               every game of a followed tournament team in the window (the tournament's public games), and a
 *                          followed club team's public schedule (getPublicTeamSchedule) — exactly what its public page shows
 *   organizer, scorekeeper one row per tournament day: no per-game rows (scorekeepers and officials are not assigned to games)
 *   club staff             the club's own events, for a person whose job opens Events (ruling 1) — never every field booking
 *
 * ⚠ NOBODY SEES MORE THAN THEIR ROLE SHOWS. Each club is read through that club's own gate; a gate that refuses adds nothing,
 * and a read that fails costs its own rows, never the list. A removed person has no context and no seat, so they get nothing. A
 * team with no live season is not a coaching seat (rep), a finished season is skipped (house league), and a followed club team
 * without one has no public schedule — so a closed season adds nothing.
 *
 * ⚠ ONE LIST. Today's "Next" is the first rows of this read (ruling 7; lib/today.ts), so the two screens never disagree.
 * One request per window from the phone, however many teams and clubs: the fan-out is here, on the server.
 */
import 'server-only';
import type { User } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAuthContext, getAuthContextWithRole, getAuthContextWithScope, type AuthContextWithRole } from '@/lib/api-auth';
import { isTwoStepRequiredError, type TwoStepRequiredError } from '@/lib/two-step-gate';
import type { UserAccessContext } from '@/lib/user-contexts';
import { canOpenModule } from '@/lib/member-access';
import { scorekeeperTournamentsQuery } from '@/lib/scorekeeper-scope';
import { isToScore, toGameStatus } from '@/lib/scorekeeper-buckets';
import { canScore } from '@/lib/volunteer-jobs';
import { getActiveRepProgramYear, getCoachingAssignmentsForUser, getRepTeam, getRepTeamEvents, type CoachingAssignment } from '@/lib/db';
import { COACH_GAME_EVENT_TYPES } from '@/lib/coach-tournament-games';
import { canViewSchedule } from '@/lib/coach-capabilities';
import { opponentPhrase, scheduleRowTitle } from '@/lib/family-schedule-format';
import { deriveGameResult } from '@/lib/coach-game-day';
import { syncTournamentGameMirrorSafely } from '@/lib/rep-tournament-game-mirror';
import { eventHeadcounts } from '@/lib/family-availability-coach';
import { eventSurfaceLabel } from '@/lib/sports';
import { addCalendarDays, orgDayKey, tournamentToday, zonedWallClockToUtc } from '@/lib/timezone';
import { readClubOwnEvents, readListedEvents } from '@/lib/club-events-server';
import { opensEvents } from '@/lib/club-events-place';
import { clubEventDayRows, type TeamClubEvent } from '@/lib/club-event-team-row';
import { getCoachTeamCards, readCoachFeedEvents, readCoachFeedTeam } from '@/lib/house-league-coach';
import { isFinishedLeagueSeason } from '@/lib/house-league-access';
import { coachTeamPath as leagueTeamPath } from '@/lib/house-league-coach-invites';
import { getBasicCoachTeamsForUser, getBasicCoachTournamentHistoryForTeam, getRegistrationGamesForTeam } from '@/lib/basic-coach-teams';
import { getBasicCoachTeamEvents } from '@/lib/basic-coach-schedule';
import { excludeActivePremiumUpgrades } from '@/lib/coach-team-page';
import { coachTeamPath } from '@/lib/coaches-portal-routes';
import { isPlatformAdminEmail } from '@/lib/platform-auth';
import { getFollowedRepTeamsForUser, getFollowedTeamsForUser } from '@/lib/fan-follows';
import { getPublicTournamentPageData } from '@/lib/public-tournament-data';
import { isGameLive, isGameOverUnscored, isOverUnscored, opponentNameFor, publicGameState, teamScoreFor } from '@/lib/game-status';
import { clubGameWindow } from '@/lib/club-game-live';
import { gameLengthMinutes } from '@/lib/booking-length';
import { fetchAll } from '@/lib/supabase-paging';
import { getOrganizationBySlugForServer } from '@/lib/server-organizations';
import { publicClubRefusal } from '@/lib/public-club-access';
import { getPublicTeamSchedule } from '@/lib/public-team-schedule';
import { scheduleReach } from '@/lib/today-reach';
import type { RepTeamEvent } from '@/lib/types';
import {
  inGroup, mergeShared, nextRows, pageCut, sortRows, uniqueBy, SCHEDULE_PAGE_ROWS, SCHEDULE_PAGE_SPANS, type ScheduleGroup, type SchedulePage,
  type SchedulePayload, type ScheduleRow, type ScheduleWindow,
} from '@/lib/my-schedule-view';

/** A coach's team as read for the window — what Today needs besides the rows (its game-day work, the lead card's doors). */
export interface CoachTeamWindow {
  orgSlug: string;
  /** The team's portal address (`/{org}/coaches/teams/{id}`). */
  base: string;
  assignment: CoachingAssignment;
  seasonId: string;
  events: RepTeamEvent[];
  counts: Record<string, { in: number; out: number; maybe: number; total: number }> | null;
}

type TournamentGame = { id: string; tournament_id: string; game_date: string; game_time: string | null; status: string | null; location: string | null; duration_minutes: number | null };

/** A club's tournaments as read for the window — what Today's worklist needs besides the rows (read once, through one gate). */
export interface TournamentWindow {
  orgSlug: string;
  asScorekeeper: { home: string } | null;
  scope: NonNullable<Awaited<ReturnType<typeof tournamentScope>>>;
  /** Every game of the window, cancelled ones included. */
  games: TournamentGame[];
}

/** The whole read. Only `schedule` goes to a phone: the rest is Today's, and never leaves the server. */
export interface MySchedule {
  schedule: ScheduleWindow;
  coachTeams: CoachTeamWindow[];
  tournaments: TournamentWindow[];
  /** A part that failed to load, so an empty answer is not "nothing": `events`, any part of the list; `work`, a part Today's
   *  "Needs you" is read from (a coached team, a club's tournaments). Today says so (One app C3, ruling 4). */
  missed: { events: boolean; work: boolean };
  /** A club's part waits for the two-step sign-in it requires: what the person still has to do, or null. */
  locked: TwoStepLock | null;
}

/** One read per key for as long as it is held; a read still running is shared. */
export type Once = <T>(key: string, read: () => Promise<T>) => Promise<T>;
export function sharedOnce(): Once {
  const asked = new Map<string, Promise<unknown>>();
  return <T,>(key: string, read: () => Promise<T>) => {
    const held = asked.get(key) as Promise<T> | undefined;
    if (held) return held;
    const now = read();
    asked.set(key, now);
    // A failed read is not an answer: whoever asks next reads again.
    now.catch(() => asked.delete(key));
    return now;
  };
}

/** A club's role gate. Today passes one shared per request, so its own "This morning" and these events ask the club once. */
export type RoleGate = (orgSlug: string) => Promise<AuthContextWithRole | null>;
const ownRoleGate: RoleGate = orgSlug => getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
/** A role gate that asks each club once, however many readers ask it (React's cache does not dedupe in a route handler). */
export function sharedRoleGate(): RoleGate {
  const once = sharedOnce();
  return orgSlug => once(orgSlug, () => ownRoleGate(orgSlug));
}

/** What one request's window reads share: the role gate, and what is followed. A followed team's games come whole, whatever the
 *  window, so looking further on reads them no second time (for a fan with nothing ahead, a year's look went from 1.1 s to nothing). */
type Shared = { roleGate?: RoleGate; once?: Once };

export type TwoStepLock = TwoStepRequiredError['need'];

type Window = { from: string; to: string };
/** `missed`: some of it failed to load (its rows are absent, not none). `locked`: some of it waits for the person's two-step
 *  sign-in, which their club requires (absent too, and trying again does not help). */
type Part = { rows: ScheduleRow[]; groups: ScheduleGroup[]; missed?: boolean; locked?: TwoStepLock | null };
type CoachPart = Part & { teams: CoachTeamWindow[] };
type TournamentPart = Part & { work: TournamentWindow | null };
const NONE: Part = { rows: [], groups: [] };
const COACH_NONE: CoachPart = { ...NONE, teams: [] };
const TOURNAMENT_NONE: TournamentPart = { ...NONE, work: null };

const anyMissed = (parts: readonly Part[]) => parts.some(p => p.missed === true);
/** Many parts as one: their rows and their picks, in order, and whether any failed. */
const merge = (parts: Part[]): Part => ({
  rows: parts.flatMap(p => p.rows), groups: parts.flatMap(p => p.groups), missed: anyMissed(parts), locked: parts.find(p => p.locked)?.locked ?? null,
});

/** A read that fails costs its own rows, never the list. Logged under `scope`, so a silent gap is findable. */
export async function quietly<T>(label: string, read: () => Promise<T>, fallback: T, scope = 'my-schedule'): Promise<T> {
  try {
    return await read();
  } catch (e) {
    console.error(`[${scope}] ${label} failed:`, e instanceof Error ? e.message : e);
    return fallback;
  }
}

/**
 * One part of the list. A failure costs its own rows and says so, so an empty list is never taken for "nothing" (One app C3,
 * ruling 4). A club that requires two-step sign-in and has not had it from this session is not a failure: it is locked.
 */
async function part<P extends Part>(label: string, read: () => Promise<P>, none: P): Promise<P> {
  return quietly(label, () => read().catch(e => {
    if (isTwoStepRequiredError(e)) return { ...none, locked: e.need };
    throw e;
  }), { ...none, missed: true });
}

/** The window as instants: from the start of its first day to the start of the day after its last, in the club's zone. */
function bounds(w: Window): { fromIso: string; toIso: string } {
  return {
    fromIso: zonedWallClockToUtc(w.from, '00:00') ?? `${w.from}T00:00:00Z`,
    toIso: zonedWallClockToUtc(addCalendarDays(w.to, 1), '00:00') ?? `${w.to}T23:59:59Z`,
  };
}
const inWindow = (day: string, w: Window) => day >= w.from && day <= w.to;
/** A finished game's result from the row's team's side, or null while it has none or a score is missing. */
const savedResult = (outcome: 'win' | 'loss' | 'tie' | null | undefined, mine: number | null | undefined, theirs: number | null | undefined) =>
  outcome && mine != null && theirs != null ? { outcome, mine, theirs } : null;

export const isRepGame = (e: { eventType: string }) => (COACH_GAME_EVENT_TYPES as readonly string[]).includes(e.eventType);

/** A team's game, practice or event in the words a schedule row leads with. */
function eventWhat(e: { eventType: string; opponent: string | null; homeAway: string | null; name: string | null }): string {
  if (isRepGame(e) || e.eventType === 'game') return e.opponent ? opponentPhrase(e.opponent, e.homeAway) : (e.name || 'Game');
  return e.name || (e.eventType === 'practice' ? 'Practice' : 'Event');
}
const kindOf = (e: { eventType: string }): ScheduleRow['kind'] =>
  isRepGame(e) || e.eventType === 'game' ? 'game' : e.eventType === 'practice' ? 'practice' : 'event';

/** A listed (or a club's own) event, one row per day of it in the window. */
function clubEventRows(events: TeamClubEvent[], w: Window, at: { group: string; door: ScheduleRow['door'] }): ScheduleRow[] {
  return events.flatMap(e => clubEventDayRows(e)).filter(d => inWindow(d.day, w)).map(d => ({
    key: `club:${d.event.id}:${d.day}${d.event.sessionDays ? `:${d.event.startTime ?? ''}` : ''}`,
    day: d.day, startsAt: d.startsAt, endsAt: d.endsAt, allDay: d.allDay, kind: 'club' as const, source: 'club' as const,
    group: at.group, who: null, what: d.event.name, place: d.event.location || null,
    state: d.event.cancelled ? 'cancelled' as const : d.event.movedFrom ? 'moved' as const : null,
    door: at.door,
  }));
}

// ── A rep or club coach: the portal's gate, their live seats, each team's season as its own schedule reads it ──────────────────
async function repTeam(orgId: string, orgSlug: string, a: CoachingAssignment, w: Window): Promise<CoachPart> {
  // A coach who cannot see the schedule is shown none of it here either.
  if (!canViewSchedule(a.capabilities)) return COACH_NONE;
  const group: ScheduleGroup = { id: `rep:${a.teamId}`, name: a.teamName, section: 'teams' };
  // The season the team's own screens read, so a row here opens the event it names.
  const season = await getActiveRepProgramYear(a.teamId, { strict: true });
  if (!season) return COACH_NONE;
  // The club's listed events do not wait on the tournament games below: they start now.
  const listedRead = quietly(`listed ${a.teamId}`, () => readListedEvents(orgId, { kind: 'rep', teamId: a.teamId }, 'staff', { fromDay: w.from, toDay: w.to }), null);
  // As the portal's schedule does before it reads: bring the team's tournament games up to date (debounced, never throws).
  await syncTournamentGameMirrorSafely({ repTeamId: a.teamId, programYearId: season.id, programYearCreatedAt: season.createdAt, orgId });
  const { fromIso, toIso } = bounds(w);
  const base = `/${orgSlug}/coaches/teams/${a.teamId}`;
  const [read, listed] = await Promise.all([getRepTeamEvents(season.id, { from: fromIso, to: toIso }), listedRead]);
  // The read's end is inclusive: an event at midnight after the window's last day belongs to the next window.
  const events = read.filter(e => inWindow(orgDayKey(e.startsAt), w));
  const counts = a.capabilities.attendance && events.length ? await eventHeadcounts(season.id, events.map(e => e.id)) : null;
  const rows: ScheduleRow[] = events.map(e => ({
    key: `ev:${e.id}`, day: orgDayKey(e.startsAt), startsAt: e.startsAt, endsAt: e.endsAt, kind: kindOf(e), source: 'team',
    group: group.id, who: a.teamName, what: eventWhat(e),
    // The surface label is empty without a field number.
    // The park, then the field, with a comma (2026-12-19): one item on the row's second line, never a second dot.
    place: [e.location, eventSurfaceLabel(a.teamSport, e)].filter(Boolean).join(', ') || null,
    state: e.status === 'cancelled' ? 'cancelled' : null,
    // The game's saved result (End game, or the organizer's, mirrored, on a tournament game): a running score with no result
    // says nothing (3F call, owner 2026-12-18).
    result: e.status === 'cancelled' ? null : savedResult(e.result, e.teamScore, e.opponentScore),
    // A mirrored tournament game, from this team's side: one row with a follow of the same side (3F; mergeShared).
    game: e.sourceTournamentGameId && (e.homeAway === 'home' || e.homeAway === 'away') ? `${e.sourceTournamentGameId}:${e.homeAway}` : undefined,
    attendance: counts?.[e.id] ?? null,
    door: { label: 'Open team schedule', href: `${base}/schedule?event=${e.id}` },
  }));
  return {
    rows: [...rows, ...clubEventRows(listed ?? [], w, { group: group.id, door: { label: 'Open team schedule', href: `${base}/schedule` } })],
    groups: [group],
    missed: listed === null,
    teams: [{ orgSlug, base, assignment: a, seasonId: season.id, events, counts }],
  };
}

/** The portal's own gate first (it holds the club's two-step requirement), then one seat per team. */
async function repCoach(orgId: string, orgSlug: string, userId: string, w: Window): Promise<CoachPart> {
  // The club the gate passed is the club whose seats are read.
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx || ctx.org.id !== orgId) return COACH_NONE;
  const assignments = await getCoachingAssignmentsForUser(orgId, userId);
  const byTeam = new Map<string, CoachingAssignment>();
  for (const a of assignments) if (!byTeam.has(a.teamId)) byTeam.set(a.teamId, a);
  const parts = await Promise.all([...byTeam.values()].map(a => part(`team ${a.teamId}`, () => repTeam(orgId, orgSlug, a, w), COACH_NONE)));
  return { ...merge(parts), teams: parts.flatMap(p => p.teams) };
}

// ── A house league coach: each live season's games as last sent and its practices ─────────────────────────────────────────────
async function leagueCoach(userId: string, w: Window): Promise<Part> {
  const cards = await getCoachTeamCards(userId);
  const parts = await Promise.all(cards.map(card => part(`league ${card.teamId}`, async (): Promise<Part> => {
    const team = await readCoachFeedTeam(card.teamId);
    // A finished season adds nothing (its page stays open 30 days to read; a schedule is what is coming).
    if (!team || isFinishedLeagueSeason(team.season)) return NONE;
    const group: ScheduleGroup = { id: `league:${card.teamId}`, name: card.teamName, section: 'teams' };
    const href = leagueTeamPath(card.orgSlug, card.seasonSlug, card.teamId);
    const door = { label: 'Open team page', href };
    const [events, listed] = await Promise.all([
      readCoachFeedEvents({ orgId: card.orgId, seasonId: team.seasonId, divisionId: team.divisionId, schedulePublished: team.schedulePublished, teamId: card.teamId }),
      quietly(`listed ${card.teamId}`, () => readListedEvents(card.orgId, { kind: 'league', seasonId: team.seasonId, divisionId: team.divisionId }, 'staff', { fromDay: w.from, toDay: w.to }), null),
    ]);
    const rows: ScheduleRow[] = events.filter(e => e.startsAt && inWindow(orgDayKey(e.startsAt), w)).map(e => ({
      key: `hl:${e.id}`, day: orgDayKey(e.startsAt), startsAt: e.startsAt, endsAt: e.endsAt ?? null, kind: kindOf(e), source: 'team',
      group: group.id, who: card.teamName, what: eventWhat(e), place: e.location ?? null,
      state: e.status === 'cancelled' ? 'cancelled' : e.status === 'postponed' ? 'postponed' : null,
      door,
    }));
    return { rows: [...rows, ...clubEventRows(listed ?? [], w, { group: group.id, door })], groups: [group], missed: listed === null };
  }, NONE)));
  return merge(parts);
}

// ── A free coach: the team's own events and its tournament games (the team's Schedule page's two reads) ────────────────────────
async function freeCoach(user: User & { email: string }, w: Window): Promise<Part> {
  // Staff are not coaches (resolveCoachTeamPage refuses them the team's pages).
  if (await isPlatformAdminEmail(user.email)) return NONE;
  // A team upgraded to a live Premium portal is read there (the rep coach's seat), never twice — the free team list's own rule.
  const teams = await excludeActivePremiumUpgrades(await getBasicCoachTeamsForUser(user.id));
  const parts = await Promise.all(teams.map(t => part(`free ${t.id}`, async (): Promise<Part> => {
    const group: ScheduleGroup = { id: `free:${t.id}`, name: t.name, section: 'teams' };
    const door = { label: 'Open team schedule', href: `${coachTeamPath(t.id)}/schedule` };
    const [events, games] = await Promise.all([
      getBasicCoachTeamEvents(t.id),
      getBasicCoachTournamentHistoryForTeam(t.id).then(getRegistrationGamesForTeam),
    ]);
    const own: ScheduleRow[] = events.filter(e => inWindow(orgDayKey(e.startsAt), w)).map(e => ({
      key: `fe:${e.id}`, day: orgDayKey(e.startsAt), startsAt: e.startsAt, endsAt: e.endsAt, kind: kindOf(e), source: 'team',
      group: group.id, who: t.name,
      what: e.eventType === 'game' && e.opponent ? `vs ${e.opponent}` : e.title, place: e.location,
      state: e.status === 'cancelled' ? 'cancelled' : null, door,
    }));
    const tournament: ScheduleRow[] = games.filter(g => g.gameDate && inWindow(g.gameDate, w)).map(g => {
      return {
        // `startsAt` is already the instant (the club's wall clock resolved); a game with no time has no time label, and its
        // instant is a stand-in midnight, so it reads "To be set".
        key: `fg:${g.id}`, day: g.gameDate!, startsAt: g.timeLabel ? g.startsAt : null, endsAt: null,
        kind: 'game' as const, source: 'team' as const, group: group.id, who: t.name, what: opponentPhrase(g.opponentName, g.homeAway),
        place: [g.tournamentName, g.location].filter(Boolean).join(', ') || null,
        state: g.status === 'cancelled' ? 'cancelled' as const : g.phase === 'live' ? 'live' as const : g.overUnscored ? 'noScore' as const : null,
        score: g.phase === 'live' ? { mine: g.myScore, theirs: g.oppScore } : null,
        // A finalized game's result, as the team's own page shows it — and so it leaves Today's "Next".
        result: savedResult(g.result, g.myScore, g.oppScore),
        // From this team's side: one row with a follow of the same team in the tournament (3F; mergeShared).
        game: `${g.id}:${g.homeAway}`,
        door,
      };
    });
    return { rows: [...own, ...tournament], groups: [group] };
  }, NONE)));
  return merge(parts);
}

// ── A follower: every game of a followed tournament team in the window; a followed club team's public schedule ───────────────
async function followedTournamentTeams(userId: string, w: Window, once: Once): Promise<Part> {
  const follows = await once('followed teams', () => getFollowedTeamsForUser(userId));
  const byTournament = new Map<string, typeof follows>();
  for (const f of follows) {
    const k = `${f.orgSlug}/${f.tournamentSlug}`;
    (byTournament.get(k) ?? byTournament.set(k, []).get(k)!).push(f);
  }
  const now = new Date();
  // One read per tournament, shared by every team followed in it — the public games, by the Schedule page's own visibility.
  const parts = await Promise.all([...byTournament.values()].map(list => part(`tournament ${list[0].orgSlug}/${list[0].tournamentSlug}`, async (): Promise<Part> => {
    const data = await once(`tournament ${list[0].orgSlug}/${list[0].tournamentSlug}`, () => getPublicTournamentPageData(list[0].orgSlug, list[0].tournamentSlug, 'scores', { strict: true }));
    if (!data?.tournament) return NONE;
    const requireFinal = data.organization.requireScoreFinalization ?? true;
    const names = new Map(data.teams.map(t => [t.id, t.name]));
    // The window's games, by each team that plays in them.
    const gamesOf = new Map<string, typeof data.games>();
    for (const g of data.games) {
      if (!g.date || !inWindow(g.date, w)) continue;
      for (const id of [g.homeTeamId, g.awayTeamId]) if (id) (gamesOf.get(id) ?? gamesOf.set(id, []).get(id)!).push(g);
    }
    const rows: ScheduleRow[] = [];
    const groups: ScheduleGroup[] = [];
    for (const f of list) {
      const name = names.get(f.teamId) ?? f.teamName;
      const group: ScheduleGroup = { id: `follow:${f.teamId}`, name, section: 'following' };
      groups.push(group);
      for (const g of gamesOf.get(f.teamId) ?? []) {
        if (!g.date) continue;
        const opponent = opponentNameFor(g, f.teamId, data.teams);
        const state = publicGameState(g, requireFinal, now);
        const s = teamScoreFor(g, f.teamId);
        const outcome = state === 'final' || state === 'unofficial' ? deriveGameResult(s.my, s.opp) : null;
        const side = g.homeTeamId === f.teamId ? 'home' : 'away';
        rows.push({
          key: `fg:${g.id}:${f.teamId}`, day: g.date, startsAt: g.time ? zonedWallClockToUtc(g.date, g.time) : null, endsAt: null,
          kind: 'game', source: 'followed', group: group.id, who: name,
          // "at" for an away game, as a coach's own row says it (3F).
          what: opponent ? opponentPhrase(opponent, side) : g.isPlayoff ? 'playoffs' : 'Game',
          // The coach of this same team sees one row, their own (3F; mergeShared).
          game: `${g.id}:${side}`,
          place: [data.tournament.name, g.location].filter(Boolean).join(', ') || null,
          state: state === 'cancelled' ? 'cancelled' : state === 'live' ? 'live' : isGameOverUnscored(g, now) ? 'noScore' : null,
          score: state === 'live' ? { mine: s.my, theirs: s.opp } : null,
          result: savedResult(outcome, s.my, s.opp),
          door: { label: 'Open game', href: `/${f.orgSlug}/${f.tournamentSlug}/schedule/${g.id}` },
        });
      }
    }
    return { rows, groups };
  }, NONE)));
  return merge(parts);
}

async function followedClubTeams(userId: string, w: Window, once: Once): Promise<Part> {
  const follows = await once('followed club teams', () => getFollowedRepTeamsForUser(userId));
  const nowMs = Date.now();
  // One read of each club, however many of its teams are followed.
  const clubOf = (slug: string) => once(`club ${slug}`, () => getOrganizationBySlugForServer(slug));
  const parts = await Promise.all(follows.map(f => part(`club team ${f.repTeamId}`, async (): Promise<Part> => {
    const [org, team] = await Promise.all([clubOf(f.orgSlug), once(`club team ${f.repTeamId}`, () => getRepTeam(f.repTeamId))]);
    // The follow was just read with its live team and club: neither is missing, so one of these reads failed.
    if (!org || !team) throw new Error('club or team not read');
    const group: ScheduleGroup = { id: `follow:${f.repTeamId}`, name: f.teamName, section: 'following' };
    // Exactly what the team's public page shows anyone (ruling 2): its page's own two questions, in its feed's order.
    const view = publicClubRefusal(org, 'teams') ? null : await once(`club team schedule ${f.repTeamId}`, () => getPublicTeamSchedule({ org, team }));
    if (!view) return { rows: [], groups: [group] };
    const door = { label: 'Open team page', href: `/${view.orgSlug}/teams/${view.teamSlug}` };
    const rows: ScheduleRow[] = view.entries.filter(e => inWindow(orgDayKey(e.startsAt), w)).map(e => {
      const result = e.completed && e.hasScore ? savedResult(e.result, e.teamScore, e.opponentScore) : null;
      // The club's own game by the club's own window; `completed` is a result or a score saved against it.
      const noScore = kindOf(e) === 'game' && isOverUnscored({
        calledOff: e.status === 'cancelled' || e.status === 'postponed', scored: e.completed || e.hasScore, endMs: clubGameWindow(e)?.endMs ?? null,
      }, nowMs);
      return {
        key: `pe:${e.id}`, day: orgDayKey(e.startsAt), startsAt: e.startsAt, endsAt: e.endsAt, kind: kindOf(e), source: 'followed',
        // The title the team's public page gives the row, word for word.
        group: group.id, who: view.teamName, what: scheduleRowTitle(e, 'Event'), place: e.location,
        state: e.status === 'cancelled' ? 'cancelled' : e.status === 'postponed' ? 'postponed' : e.live ? 'live' : noScore ? 'noScore' : null,
        score: e.live && e.hasScore ? { mine: e.teamScore, theirs: e.opponentScore } : null,
        result, door,
      };
    });
    return { rows, groups: [group] };
  }, NONE)));
  return merge(parts);
}

// ── Tournament staff: one row per tournament day ───────────────────────────────────────────────────────────────────────────────
/** The events a person runs or scores at one club, through the club's own scope gate — Today's worklist reads its answer. */
async function tournamentScope(orgSlug: string, asScorekeeper: { home: string } | null) {
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return null;
  const organizes = canOpenModule(ctx, ctx.org, 'module_tournaments');
  const scores = !!asScorekeeper && canScore(ctx.role, ctx.capabilities);
  if (!organizes && !scores) return null;
  if (ctx.assignedTournamentIds !== null && ctx.assignedTournamentIds.length === 0) return null;
  const { data, error } = await scorekeeperTournamentsQuery(ctx);
  if (error) throw error;
  const events = (data ?? []) as { id: string; name: string; slug: string | null; status: string | null }[];
  return events.length ? { ctx, organizes, scores, events } : null;
}

async function tournamentDays(orgSlug: string, asScorekeeper: { home: string } | null, w: Window): Promise<TournamentPart> {
  const scope = await tournamentScope(orgSlug, asScorekeeper);
  if (!scope) return TOURNAMENT_NONE;
  const { ctx, organizes, events } = scope;
  // Every page of the window (a busy club's month passes a thousand games): Today's "to score" counts read this list too.
  const windowGames = await fetchAll<TournamentGame>((a, b) => supabaseAdmin.from('games')
    .select('id, tournament_id, game_date, game_time, status, location, duration_minutes')
    .in('tournament_id', events.map(e => e.id)).gte('game_date', w.from).lte('game_date', w.to)
    .order('game_date').order('game_time').order('id').range(a, b));
  type G = TournamentGame;
  const eventOf = new Map(events.map(e => [e.id, e]));
  const byDay = new Map<string, G[]>();
  for (const g of windowGames) {
    if (toGameStatus(g.status) === 'cancelled') continue;
    const k = `${g.tournament_id}|${g.game_date}`;
    (byDay.get(k) ?? byDay.set(k, []).get(k)!).push(g);
  }
  const group: ScheduleGroup = { id: `club:${ctx.org.id}`, name: ctx.org.name, section: 'clubs' };
  const nowMs = Date.now();
  const base = `/${orgSlug}/admin`;
  const rows: ScheduleRow[] = [];
  for (const [k, games] of byDay) {
    const [tid, day] = k.split('|');
    const ev = eventOf.get(tid);
    if (!ev) continue;
    const at = (g: G) => (g.game_time ? zonedWallClockToUtc(day, g.game_time) : null);
    const open = games.filter(g => isToScore(toGameStatus(g.status)));
    const starts = games.map(at).filter((a): a is string => !!a).sort();
    const nextStart = open.map(at).filter((a): a is string => !!a && Date.parse(a) >= nowMs).sort()[0] ?? null;
    // dot-join-ok: splits a stored "Venue · Facility" to read the venue alone; it joins nothing.
    const venues = [...new Set(games.map(g => (g.location ?? '').split(' · ')[0].trim()).filter(Boolean))];
    rows.push({
      key: `day:${tid}:${day}`, day, startsAt: starts[0] ?? null, endsAt: null, allDay: true, kind: 'tournament_day', source: 'tournament',
      group: group.id, who: null, what: ev.name, place: null,
      // Each game by its own length (a zero or missing one is the house length, never "never live").
      state: games.some(g => isGameLive({ status: g.status ?? '', date: day, time: g.game_time }, gameLengthMinutes(g.duration_minutes))) ? 'live' : null,
      tournamentDay: { games: games.length, finished: games.length - open.length, nextStart, venues },
      door: organizes
        ? { label: 'Open tournament', href: `${base}/tournaments/dashboard?tournamentId=${tid}` }
        : { label: 'Enter scores', href: asScorekeeper!.home },
    });
  }
  return { rows, groups: [group], work: { orgSlug, asScorekeeper, scope, games: windowGames } };
}

// ── Club staff: the club's own events (ruling 1) ───────────────────────────────────────────────────────────────────────────────
async function clubEvents(orgSlug: string, roleGate: RoleGate, w: Window): Promise<Part> {
  const ctx = await roleGate(orgSlug);
  // Which events follows the person's job (ruling 1): only someone whose job opens Events, as the club calendar decides.
  if (!ctx || !opensEvents(ctx, ctx.org)) return NONE;
  const group: ScheduleGroup = { id: `club:${ctx.org.id}`, name: ctx.org.name, section: 'clubs' };
  const events = await readClubOwnEvents(ctx.org.id, { fromDay: w.from, toDay: w.to });
  const rows = events.flatMap(e => clubEventRows([e], w, {
    group: group.id, door: { label: 'Open event', href: `/${orgSlug}/admin/events/${e.id}` },
  }));
  return { rows, groups: [group] };
}

// ── The whole read ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function readMySchedule(
  user: User & { email: string }, contexts: UserAccessContext[], w: Window, opts: Shared = {},
): Promise<MySchedule> {
  const reach = scheduleReach(contexts);
  const roleGate = opts.roleGate ?? ownRoleGate;
  const once = opts.once ?? sharedOnce();
  const [coaching, league, free, followed, clubTeams, days, scoring, staff] = await Promise.all([
    Promise.all(reach.coaches.map(c => part(`coaching ${c.orgSlug}`, () => repCoach(c.orgId, c.orgSlug, user.id, w), COACH_NONE))),
    reach.leagueCoach ? part('league coaching', () => leagueCoach(user.id, w), NONE) : NONE,
    reach.freeCoach ? part('free coaching', () => freeCoach(user, w), NONE) : NONE,
    part('followed teams', () => followedTournamentTeams(user.id, w, once), NONE),
    part('followed club teams', () => followedClubTeams(user.id, w, once), NONE),
    Promise.all(reach.staffOrgs.map(slug => part(`events ${slug}`, () => tournamentDays(slug, null, w), TOURNAMENT_NONE))),
    Promise.all(reach.officials.map(o => part(`scorekeeping ${o.orgSlug}`, () => tournamentDays(o.orgSlug, { home: o.home }, w), TOURNAMENT_NONE))),
    Promise.all(reach.staffOrgs.map(slug => part(`club events ${slug}`, () => clubEvents(slug, roleGate, w), NONE))),
  ]);
  const all = merge([...coaching, league, free, followed, clubTeams, ...days, ...scoring, ...staff]);
  return {
    schedule: {
      from: w.from, to: w.to, today: tournamentToday(),
      // One row per thing (ruling 9): a club event listed for two of a coach's teams, or for their team AND as the club's own
      // for its staff, is one row naming every team and shown under each pick; so is a tournament game the person coaches and
      // follows (3F). The team's door wins: it is read first, and a followed copy never wins over the person's own.
      rows: mergeShared(all.rows),
      groups: uniqueBy(all.groups, g => g.id),
    },
    coachTeams: coaching.flatMap(c => c.teams),
    tournaments: [...days, ...scoring].flatMap(t => (t.work ? [t.work] : [])),
    missed: { events: all.missed === true, work: anyMissed([...coaching, ...days, ...scoring]) },
    locked: all.locked ?? null,
  };
}

/**
 * THE NEXT EVENT PAST A WINDOW WITH NOTHING STILL AHEAD (One app C3, ruling 4 as amended 2026-12-24): Today reads a week, and
 * only when nothing in it is to come does it look on from `reached` days out: to the page read's first step, then to its last.
 * Two reads at most, since a quiet person's read costs its round trips, not its days (measured); four weeks first, so a busy
 * club with a quiet week does not read its whole year. `read` is that step (the coached team the row may belong to, its pick's name); null when the year
 * holds nothing. `missed`: a step failed in part, so "nothing" would not be known.
 */
export async function readNextBeyond(
  user: User & { email: string }, contexts: UserAccessContext[], today: string, reached: number, nowMs: number, opts: Shared = {},
): Promise<{ found: { row: ScheduleRow; read: MySchedule } | null; missed: boolean }> {
  let from = reached;
  let missed = false;
  for (const span of [SCHEDULE_PAGE_SPANS[0], SCHEDULE_PAGE_SPANS[SCHEDULE_PAGE_SPANS.length - 1]]) {
    const read = await readMySchedule(user, contexts, { from: addCalendarDays(today, from), to: addCalendarDays(today, span - 1) }, opts);
    missed ||= read.missed.events;
    const [row] = nextRows(read.schedule.rows, nowMs, today, 1);
    if (row) return { found: { row, read }, missed };
    from = span;
  }
  return { found: null, missed };
}

// ── One page of the list, and what Schedule opens with ──────────────────────────────────────────────────────────────────────
/**
 * TWENTY AT A TIME, NOT FOUR WEEKS (owner 2026-12-18, after the S3 walk; replaces ruling 4): a followed team with no games for
 * a month read an empty four weeks, and Show later could be tapped forever. A page is the next (or the previous)
 * SCHEDULE_PAGE_ROWS rows of one pick, wherever they fall, a year either way; a day is never split, and the page says whether
 * anything lies past it, so a button is only offered toward something. It is the list's own read, window by window, widening
 * only while the page is short: a busy person costs one read, a quiet one up to three.
 */
export async function readSchedulePage(
  user: User & { email: string }, contexts: UserAccessContext[],
  p: { dir: 'after' | 'before'; day: string; group: string | null }, opts: Shared = {},
): Promise<SchedulePage> {
  const shared: Shared = { roleGate: opts.roleGate ?? sharedRoleGate(), once: opts.once ?? sharedOnce() };
  // Every row read so far, joined across windows BEFORE the pick narrows it: a coach's copy of a tournament game and its
  // followed copy can fall on two days (two zones) and so in two windows, and must still be one row under the followed pick (3F).
  let read: ScheduleRow[] = [];
  let rows: ScheduleRow[] = [];
  let groups: ScheduleGroup[] = [];
  let today = tournamentToday();
  let reached = 0;
  for (const span of SCHEDULE_PAGE_SPANS) {
    // Later: from `day` itself. Earlier: up to the day before it (`day` belongs to the page after).
    const w: Window = p.dir === 'after'
      ? { from: addCalendarDays(p.day, reached), to: addCalendarDays(p.day, span - 1) }
      : { from: addCalendarDays(p.day, -span), to: addCalendarDays(p.day, -reached - 1) };
    const { schedule } = await readMySchedule(user, contexts, w, shared);
    today = schedule.today;
    groups = uniqueBy([...groups, ...schedule.groups], g => g.id);
    read = mergeShared([...read, ...schedule.rows]);
    // The pick narrows what counts toward the page (a quiet team fills its own twenty, not a slice of everyone's). It does not
    // narrow the read: every hat is still read and filtered here, so a quiet pick costs the person's whole read per window.
    rows = read.filter(r => !p.group || inGroup(r, p.group));
    reached = span;
    const cut = pageCut(rows, p.dir, SCHEDULE_PAGE_ROWS);
    if (cut) return { today, groups, rows: cut.rows, edge: cut.edge, more: true };
  }
  // The year ran out first: everything read is the page, and nothing lies past it.
  return { today, groups, rows: sortRows(rows), edge: addCalendarDays(p.day, p.dir === 'after' ? reached - 1 : -reached), more: false };
}

/** What Schedule opens with, for one pick: the page from today and, held for Show earlier, the page before it, read side by side
 *  (so whether Show earlier is offered is known before anything is drawn). */
export async function readScheduleFirst(
  user: User & { email: string }, contexts: UserAccessContext[], group: string | null,
): Promise<SchedulePayload> {
  const shared: Shared = { roleGate: sharedRoleGate(), once: sharedOnce() };
  const day = tournamentToday();
  const [before, after] = await Promise.all([
    readSchedulePage(user, contexts, { dir: 'before', day, group }, shared),
    readSchedulePage(user, contexts, { dir: 'after', day, group }, shared),
  ]);
  return {
    today: after.today,
    groups: uniqueBy([...after.groups, ...before.groups], g => g.id),
    rows: mergeShared([...after.rows, ...before.rows]),
    from: before.edge, to: after.edge, moreBefore: before.more, moreAfter: after.more,
  };
}
