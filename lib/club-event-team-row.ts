/**
 * A CLUB EVENT ON A TEAM'S SCHEDULE — the pure rules and words (Board Ready Stage 5, Part 2 Session 3; E12; mig 565). PURE
 * and client-safe: the coaches portal's List, Week and Month and its phone, the read-only sheet, a house league coach's team
 * page, both coaches' calendar feeds and the families' signed-in schedule read one statement of it.
 *
 * Rulings (plan BOARD_READY_PLAN.md §5 Stage 5; E12 2026-11-25; Part 2 Session 1 rulings 4, 5 and 11, A 2026-11-27):
 *   · 4 — the club practice row's construction: "Rep year-end banquet · From Riverdale Minor Ball" (the suffix in grey); the
 *     type word is "Club event"; the sheet reads "From Riverdale Minor Ball" (was "… · a club event"; shortened, owner
 *     2026-11-29) and ends "Only the club can change this event." (never a bare "From the club": to a coach that already
 *     means money, P11-03).
 *   · 5 — the same row in List, Week and Month and on a phone, with its own grey mark; a read-only sheet with no door; a house
 *     league coach sees it when the event lists the team's division; both coaches' feeds carry it ("13U AAA · Rep year-end
 *     banquet"); a named team's families see an Everyone event on their signed-in schedule, and a Club staff event never
 *     leaves the team's staff.
 *   · 11 — a cancelled event's row is struck through with "Cancelled"; the feed writes "Cancelled · …".
 * /legal (Part 2): the coach reads the event's when, where and the club's lines, nothing about who signed up or comes.
 * Part 5 Session 2 (ruling 35, F4): a rep team offered the event also reads ITS OWN answer (`teamList`), never anyone else's.
 */
import { addCalendarDays, zonedWallClockToUtc, ORG_TIME_ZONE } from './timezone';
import { eventTime } from './club-events';
import { CAMP_WORDS } from './club-event-camp-words';

/** What a team's reader is told of a club event: its when, where and the club's lines, and nothing else. */
export type TeamClubEvent = {
  id: string;
  name: string;
  /** YYYY-MM-DD, club zone. */
  startsOn: string;
  endsOn: string;
  allDay: boolean;
  /** HH:MM, or null (All day). */
  startTime: string | null;
  endTime: string | null;
  location: string;
  locationAddress: string | null;
  shownTo: 'everyone' | 'staff';
  about: string | null;
  cancelled: boolean;
  /** The club's name: "From Riverdale Minor Ball". */
  clubName: string;
  /** Part 5 Session 2 (ruling 35, F4): the team's own answer, on a rep team's staff schedule only, and only when the event is
   *  offered to the team (or the team has a list for it). Absent everywhere else: the row reads as before. */
  teamList?: TeamListAnswer;
  /** Part 5 Session 3 part 4 (ask 82A): the day (YYYY-MM-DD) the club moved the event from; its row and sheet say "Moved from …".
   *  Absent or null when it never moved, or is cancelled. */
  movedFrom?: string | null;
  /** Board Ready Stage 7 (C3): a camp or clinic runs on its sessions' days only, each at its own time. Present only on a camp;
   *  its rows are one per session day, titled "Summer skills camp · Week 1". */
  sessionDays?: { day: string; name: string; startTime: string; endTime: string }[];
};

/** The team's answer as its row and sheet read it (the server's `TeamListState`). */
export type TeamListAnswer = {
  answer: 'none' | 'saved' | 'sent' | 'not_coming';
  people: number;
  sentDay: string | null;
  sendByDay: string | null;
  open: boolean;
};

/** Who reads: a team's staff (coaches, managers), its families, or the public (a season's public schedule and the event's
 *  own page, Board Ready Stage 5 Part 3: an Everyone event only, as families). */
export type TeamScheduleAudience = 'staff' | 'families' | 'public';

/**
 * Does this event reach this reader? THE one rule every listing read asks (round 3 ask 43: an "Only people with the link"
 * event, Part 5, leaves every listing by one more line here). Families see only an Everyone event; staff see both.
 */
export function eventReaches(e: Pick<TeamClubEvent, 'shownTo'>, audience: TeamScheduleAudience): boolean {
  return audience === 'staff' || e.shownTo === 'everyone';
}

export const CLUB_EVENT_ROW_WORDS = {
  /** The type word (ruling 4). */
  type: 'Club event',
  /** The row's grey suffix after the name ("· From Riverdale Minor Ball"), and the sheet's source note. */
  from: (club: string) => `From ${club}`,
  /** The sheet's last line, above a rule; no door (ruling 5, F2). */
  onlyTheClub: 'Only the club can change this event.',
  cancelled: 'Cancelled',
  /** Part 5 Session 3 part 4 (ask 82A): a moved event's row and sheet, the family's Your sign-up's words ("Moved from Sat, Jun 26."). */
  movedFrom: (day: string) => `Moved from ${day}.`,
  when: 'When',
  where: 'Where',
  shownTo: 'Shown to',
  about: 'About it',
  shownToWord: { everyone: 'Everyone', staff: 'Club staff' } as const,
  /** Under the Shown to fact (drawn for Club staff; the Everyone line is not drawn). */
  shownToLine: { everyone: 'Your team’s families see it too.', staff: 'Your team’s families don’t see it.' } as const,
  allDay: 'All day',
  eachDay: 'each day',
} as const;

/** "6:00–10:00 p.m." · "6:00 p.m." · "All day" — the Events list's own clock words (`eventTime`), never a second copy. */
export const clubEventTime: (e: Pick<TeamClubEvent, 'allDay' | 'startTime' | 'endTime'>) => string = eventTime;

/** Each club day the event runs on, first to last (an event of several days has ONE time for every day, Part 1 ask 8). */
export function clubEventDays(e: Pick<TeamClubEvent, 'startsOn' | 'endsOn'>): string[] {
  const out: string[] = [];
  // A year's worth at most: a guard against a bad row, never a limit an event meets (a camp of weeks is listed every day).
  for (let d = e.startsOn; d <= e.endsOn && out.length < 366; d = addCalendarDays(d, 1)) out.push(d);
  return out;
}

/** One id for a day's row of an event. A camp can meet twice in one day (two sessions), so its rows carry the session's start too;
 *  every other event keeps `{id}-{day}`, so a subscribed calendar's existing entries are not re-made. */
export const clubEventDayKey = (d: Pick<ClubEventDay, 'day' | 'event'>): string =>
  `${d.event.id}-${d.day}${d.event.sessionDays ? `-${d.event.startTime ?? ''}` : ''}`;

/** One day of an event as a schedule draws it: the instant it starts (club zone) and ends, or null for All day. */
export type ClubEventDay = { event: TeamClubEvent; day: string; startsAt: string; endsAt: string | null; allDay: boolean };

/**
 * The event as one row per day (a schedule's day columns, the list's dated rows). An All day row starts at the day's
 * midnight (it orders first in its day and is drawn as All day).
 */
export function clubEventDayRows(e: TeamClubEvent, timeZone: string = ORG_TIME_ZONE): ClubEventDay[] {
  // Stage 7 (C3): a camp's rows are its session days, each a copy of the event with that session's title and time, so every
  // schedule, sheet and feed that draws `event.name` and its time reads the session without knowing camps exist.
  if (e.sessionDays) {
    return e.sessionDays.flatMap(s => {
      const startsAt = zonedWallClockToUtc(s.day, s.startTime, timeZone);
      if (!startsAt) return [];
      const event: TeamClubEvent = { ...e, name: CAMP_WORDS.dayTitle(e.name, s.name), startsOn: s.day, endsOn: s.day, allDay: false, startTime: s.startTime, endTime: s.endTime };
      return [{ event, day: s.day, startsAt, endsAt: zonedWallClockToUtc(s.day, s.endTime, timeZone), allDay: false }];
    });
  }
  return clubEventDays(e).flatMap(day => {
    const timed = !e.allDay && !!e.startTime;
    const startsAt = zonedWallClockToUtc(day, timed ? e.startTime! : '00:00', timeZone);
    if (!startsAt) return [];
    const endsAt = timed && e.endTime ? zonedWallClockToUtc(day, e.endTime, timeZone) : null;
    return [{ event: e, day, startsAt, endsAt, allDay: !timed }];
  });
}
