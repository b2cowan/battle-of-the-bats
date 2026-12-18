import 'server-only';
import { getOrgForGate, isFamilyLayerEnabled } from './family-access';
import { getFamilyTeamView, type FamilyScheduleEntry } from './family-view';
import { isLiveLeagueSeasonStatus, type TeamKind } from './family-link-reach';
import { readCoachFeedEvents, readCoachFeedTeam } from './house-league-coach';
import { leagueEntries } from './family-league-entries';
import { readListedEvents } from './club-events-server';
import { clubEventDayKey, clubEventDayRows, type TeamClubEvent } from './club-event-team-row';
import { orgDayKey } from './timezone';

/**
 * ONE TEAM'S SCHEDULE AS A CONNECTED FAMILY READS IT, either kind (Signed-in family accounts Stage 4a, Parts 6–7). The family
 * team page and the parent's one calendar address both read a team through here, so the page and the calendar can never
 * disagree on what a family sees.
 *
 *   rep     the team's family view (lib/family-view.ts): its live season, the schedule-visibility rule (a team set to staff
 *           shares nothing) and the premium gate (`isFamilyLayerEnabled`) — exactly as the rep family page always read it.
 *   league  a house-league team's games AS LAST SENT once the division's schedule is published (a held change is never shown),
 *           and its practices — the same reader the house-league coach's calendar uses (`readCoachFeedEvents`), so a family is
 *           never told a time the coach wasn't. A finished season shares nothing. A connected family gets practices (owner
 *           2026-10-20: families get every kind; only the PUBLIC page is games-only).
 *
 * ⚠ Team-level only. The entries carry no player field (lib/family-view.ts's allow-list); nothing here reads a roster.
 * ⚠ The CALLER proves the parent reaches the team (`getFamilyReach`); this module never authorizes.
 * Board Ready Stage 5 Part 2 Session 3 (E12, ruling 5): the club's events listed on the team reach its families ONLY when
 * shown to Everyone (`readListedEvents(…, 'families')`; a Club staff event never leaves the team's staff) — as rows of the
 * schedule (`eventType` 'club_event', one a day, never answerable: no Coming switch covers them) and, for the calendar
 * address, as `clubEvents` (an All day one is written as the day there).
 * House-league scores are not carried in 4a (the sent-games reader keeps them, the feed shape doesn't): a past game reads as done.
 */

export interface FamilyTeamSchedule {
  kind: TeamKind;
  teamId: string;
  orgId: string;
  orgName: string;
  teamName: string;
  /** House league: the division ("U9 Rookie"), shown after the team name. Null on a rep team. */
  divisionName: string | null;
  /** "2027" / "House League 2027". */
  seasonLine: string | null;
  /** A rep team's record ("12–6–2") once it has one. */
  record: { wins: number; losses: number; ties: number } | null;
  sport: string | null;
  entries: FamilyScheduleEntry[];
  /** E12: the club's Everyone events listed on the team (the calendar address writes these; `entries` carries their rows). */
  clubEvents: TeamClubEvent[];
}

/** A team this family reaches but whose schedule is not shared right now (staff only, premium lapsed, season finished). */
export const HIDDEN = 'hidden' as const;

export async function familyTeamSchedule(kind: TeamKind, teamId: string): Promise<FamilyTeamSchedule | typeof HIDDEN | null> {
  return kind === 'rep' ? repSchedule(teamId) : leagueSchedule(teamId);
}

async function repSchedule(teamId: string): Promise<FamilyTeamSchedule | typeof HIDDEN | null> {
  const view = await getFamilyTeamView({ repTeamId: teamId, requireVisibility: 'families' });
  if (!view) return HIDDEN;
  // Re-checked on every read: a team whose entitlement lapses stops serving families the same day.
  const org = await getOrgForGate(view.orgId);
  if (!org || !(await isFamilyLayerEnabled({ org, repTeamId: teamId }))) return HIDDEN;
  const clubEvents = await readListedEvents(view.orgId, { kind: 'rep', teamId }, 'families');
  const { wins, losses, ties } = view.record;
  return {
    kind: 'rep',
    teamId,
    orgId: view.orgId,
    orgName: view.orgName,
    teamName: view.teamName,
    divisionName: null,
    seasonLine: view.seasonYear ? String(view.seasonYear) : null,
    record: wins + losses + ties > 0 ? view.record : null,
    sport: view.sport,
    entries: withClubEvents(view.entries, clubEvents),
    clubEvents,
  };
}

async function leagueSchedule(teamId: string): Promise<FamilyTeamSchedule | typeof HIDDEN | null> {
  const team = await readCoachFeedTeam(teamId);
  if (!team) return null;
  // A cancelled club's family pages stop (the same chokepoint the rep side rides).
  const org = await getOrgForGate(team.card.orgId);
  if (!org || !isLiveLeagueSeasonStatus(team.season.status)) return HIDDEN;
  const [events, clubEvents] = await Promise.all([
    readCoachFeedEvents({
      orgId: team.card.orgId, seasonId: team.seasonId, divisionId: team.divisionId,
      schedulePublished: team.schedulePublished, teamId,
    }),
    readListedEvents(team.card.orgId, { kind: 'league', seasonId: team.seasonId, divisionId: team.divisionId }, 'families'),
  ]);
  return {
    kind: 'league',
    teamId,
    orgId: team.card.orgId,
    orgName: team.card.orgName,
    teamName: team.card.teamName,
    divisionName: team.card.divisionName || null,
    seasonLine: team.card.seasonName || null,
    record: null,
    sport: null,
    entries: withClubEvents(leagueEntries(events, Date.now()), clubEvents),
    clubEvents,
  };
}

/** The schedule's row type for a club event (never covered by the Coming switch, never a game). */
export const CLUB_EVENT_ENTRY_TYPE = 'club_event';

/** A family's schedule with the club's events among its rows, one a day, in time order. Nothing about who is coming. */
function withClubEvents(entries: FamilyScheduleEntry[], events: readonly TeamClubEvent[], now: number = Date.now()): FamilyScheduleEntry[] {
  if (!events.length) return entries;
  const today = orgDayKey(new Date(now).toISOString());
  // A past one reads as done (its day, no clock), as a played game does (/review 2026-11-28).
  const over = (d: { day: string; allDay: boolean; startsAt: string; endsAt: string | null }) => (d.allDay ? d.day < today : Date.parse(d.endsAt ?? d.startsAt) < now);
  const rows: FamilyScheduleEntry[] = events.flatMap(e => clubEventDayRows(e).map((d): FamilyScheduleEntry => ({
    id: `club-event-${clubEventDayKey(d)}`, eventType: CLUB_EVENT_ENTRY_TYPE, name: d.event.name, startsAt: d.startsAt, endsAt: d.endsAt,
    location: e.location, locationAddress: e.locationAddress, fieldNumber: null, arrivalTime: null, opponent: null, homeAway: null,
    teamScore: null, opponentScore: null, result: null, status: e.cancelled ? 'cancelled' : 'scheduled', completed: over(d),
    live: false, hasScore: false, isNextUp: false, mark: null, allDay: d.allDay,
  })));
  return [...entries, ...rows].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id));
}
