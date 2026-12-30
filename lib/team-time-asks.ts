/**
 * "ASK FOR THIS TIME" — a team's coach asks the club for field time (⚖ Club seats Stage 4, ruling 14 as re-ruled by the owner
 * 2026-12-25; words and conditions: docs/agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md, addendum 2026-12-25).
 *
 *   WHO      anyone who can add to that team's schedule and can't give field time themselves: the team's coaches, and a level head
 *            who coaches it. An owner, an admin or a Fields and permits holder gives time, so is never offered the ask.
 *   WHERE    on the booking line, when the club hasn't given the team that time — told (amber) or refused (red).
 *   HOW OFTEN once in 7 days per TEAM (whoever on it asked), inside each person's 5 asks a day across every kind of ask.
 *   WHO SEES IT the owners, the admins and the Fields and permits holders: a card on the Overview, a short list on Schedules, one
 *            bell to the owners and the holders. The team's coaches see the date only: no name, no place.
 *   WHEN IT ENDS the club sends the team ANY time, someone leaves it, or the last date asked for passes. (A trade between two teams
 *            doesn't end it: the club hasn't answered.)
 *
 * Pure and client-safe. The server half is lib/team-time-asks-server.ts.
 */
import { ACCESS_ASK_WORDS } from './access-asks';
import { formatStoredDate, utcToZonedInputs } from './timezone';
import { endSentence, formatTimeRange, pluralize, possessive } from './utils';

/** The coach's own reading of their team's ask, beside the booking line. Null from the server: this person isn't offered it. */
export interface MyTeamAsk { askedAt: string | null; waiting: boolean }

/** What was asked for: the first date's start and end, how many dates, and the place by name. */
export interface AskedTime { place: string; startsAt: string; endsAt: string; dates: number }

/** One waiting ask, as the Schedules page lists it (never sent to the team's coaches). */
export interface TeamTimeAsk extends AskedTime { teamId: string; team: string; askedBy: string | null; askedAt: string }

/** The Overview card: the teams asking, oldest first. */
export interface TeamTimeAsksCard { teams: { team: string; askedAt: string }[] }

const day = (iso: string) => formatStoredDate(iso, { withYear: false });

/** "Field 1 at Riverside Park", or the venue alone when no field was picked. */
export const askedPlace = (venue: string, facility: string | null) => (facility ? `${facility} at ${venue}` : venue);

/** "Field 1 at Riverside Park on Jan 12, 6:00–7:30 p.m." · "… at 6:00–7:30 p.m. on 8 dates from Jan 12" */
export function askedWhat(a: AskedTime): string {
  const time = formatTimeRange(utcToZonedInputs(a.startsAt).time, utcToZonedInputs(a.endsAt).time);
  return a.dates > 1
    ? `${a.place} at ${time} on ${pluralize(a.dates, 'date')} from ${day(a.startsAt)}`
    : `${a.place} on ${day(a.startsAt)}, ${time}`;
}

const WAITS = 'It waits on your Overview until the club sends the team time or someone leaves it.';

export const TEAM_TIME_ASK_WORDS = {
  /** The booking line's button and its states: Ask for access's, except what it asks for and who sees it. */
  button: 'Ask for this time',
  asking: ACCESS_ASK_WORDS.asking,
  asked: ACCESS_ASK_WORDS.asked,
  again: ACCESS_ASK_WORDS.again,
  failed: ACCESS_ASK_WORDS.failed,
  capped: ACCESS_ASK_WORDS.capped,
  seen: 'The owners, admins and the people who hold Fields and permits see it on their Overview.',
  card: {
    label: 'Teams ask for field time',
    sub: (teams: TeamTimeAsksCard['teams']) => (teams.length === 1
      ? `${teams[0].team}, asked ${day(teams[0].askedAt)}`
      : `${teams.length} teams, the oldest asked ${day(teams[0].askedAt)}`),
  },
  bell: {
    title: (name: string | null, team: string) => `${name ?? team} asks for field time`,
    body: (name: string | null, team: string, a: AskedTime) => {
      if (!name) return `${endSentence(`Someone on ${team} asked for ${askedWhat(a)}`)} ${WAITS}`;
      return `${name} asked for ${askedWhat(a)}${a.dates > 1 ? ',' : ''} for ${team}. ${WAITS}`;
    },
  },
  list: {
    heading: 'Teams ask for field time',
    line: (a: TeamTimeAsk) => endSentence(`${a.askedBy ?? 'A coach'} asked on ${day(a.askedAt)} for ${askedWhat(a)}`),
    leave: 'Leave it',
    leaveLabel: (team: string) => `Leave ${possessive(team)} ask`,
    hint: 'An ask clears once the club sends the team time. Leave it clears it without telling the team.',
    leaveFailed: ACCESS_ASK_WORDS.manage.leaveFailed,
  },
} as const;
