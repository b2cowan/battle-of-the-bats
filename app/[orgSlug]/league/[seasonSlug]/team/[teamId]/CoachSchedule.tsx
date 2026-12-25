import type { ReactNode } from 'react';
import type { CoachGame, CoachPractice } from '@/lib/house-league-coach';
import { COACH_PRACTICE_WORDS as W } from '@/lib/league-practice-time';
import { coachToldWords, type CoachToldLine } from '@/lib/league-practice-tell';
import { SCHEDULE_PUBLIC_WORDS as P } from '@/lib/league-schedule-words';
import { SEASON_PUBLIC_WORDS, SEASON_SCHEDULE_WORDS } from '@/lib/league-season-calendar';
import { STATE_WORDS, TODAY_WORD, dayWords } from '@/lib/calendar-recipe';
import { formatInOrgZone, formatShortWeekdayDate, orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { formatTime, formatTimeRange } from '@/lib/utils';
import column from '../../../league-column.module.css';
import kit from '@/components/public/ClubKit.module.css';
import s from './CoachSchedule.module.css';
import { CLUB_EVENT_ROW_WORDS as CW, clubEventDayRows, clubEventTime, type ClubEventDay, type TeamClubEvent } from '@/lib/club-event-team-row';

/**
 * THE TEAM'S SCHEDULE on a house-league coach's page (House League 9d-2b Part 5, frame g3, ruling 9d2·7; 11b·C's
 * practices): one list from today on, games and practices together in date order, each row the public schedule's game
 * row ("Today / Jun 17 · Twins vs Royals · 6:00 p.m."). Games are only the PUBLISHED ones, as families last heard them —
 * a coach never reads a game or a change families haven't been told about. A game waiting for a new date follows the list
 * under "Needs a new date", whatever its old day. Read only: the league admin changes them. Never on a family-facing page:
 * practices stay off the public schedule.
 * Board Ready Stage 5 Part 2 Session 3 (E12, F3; ruling 5): a club event listed on the team's division is a row in the page's
 * own row style — "Year-end banquet · 6:00–10:00 p.m." over "Riverdale Legion Hall · From Riverdale Minor Ball" — one a day,
 * struck with the page's neutral Cancelled chip when cancelled, as its practices are. It reads; it opens nothing.
 */
export default function CoachSchedule({ practices, clubEvents = [], games, gamesPublished, divisionName, toldLine, timeZone }: {
  practices: CoachPractice[];
  /** E12: the club's events listed on the team's division, from today on. */
  clubEvents?: TeamClubEvent[];
  games: CoachGame[];
  gamesPublished: boolean;
  divisionName: string;
  /** 9d-3 (frame b2): whether the families know these practice times — one quiet line under the heading. */
  toldLine: CoachToldLine | null;
  /** The club's zone (Club time zone, 2C-2): every day and clock on the page reads in it. */
  timeZone: string;
}) {
  const today = orgDayKey(new Date().toISOString(), timeZone);
  const dated = games.filter(g => g.state !== 'postponed' && g.startsAt);
  const waiting = games.filter(g => g.state === 'postponed' || !g.startsAt);
  // A game and a practice at one minute: the game first (the season calendar's order).
  const rows: { ms: number; order: number; node: ReactNode }[] = [
    ...dated.map(g => ({ ms: Date.parse(g.startsAt!), order: 0, node: <GameRow key={g.id} game={g} today={today} timeZone={timeZone} /> })),
    ...practices.map(p => ({ ms: Date.parse(p.startsAt), order: 1, node: <PracticeRow key={p.id} practice={p} today={today} timeZone={timeZone} /> })),
    ...clubEvents.flatMap(e => clubEventDayRows(e, timeZone)).filter(d => d.day >= today).map(d => ({
      ms: Date.parse(d.startsAt), order: 2, node: <ClubEventRow key={`ce-${d.event.id}-${d.day}`} row={d} today={today} timeZone={timeZone} />,
    })),
  ].sort((a, b) => a.ms - b.ms || a.order - b.order);

  return (
    <>
      {toldLine && <p className={`${kit.sub} ${s.told}`}>{coachToldWords(toldLine, timeZone)}</p>}
      {rows.length > 0 && <ul className={`${kit.list} ${s.list}`}>{rows.map(r => r.node)}</ul>}
      {waiting.length > 0 && (
        <>
          <h3 className={s.heading}>{SEASON_SCHEDULE_WORDS.needsDate}</h3>
          <ul className={`${kit.list} ${s.list}`}>{waiting.map(g => <GameRow key={g.id} game={g} today={today} timeZone={timeZone} />)}</ul>
        </>
      )}
      <div className={s.notes}>
        {!gamesPublished
          ? <p className={kit.sub}>{P.coachUnpublished(divisionName)}</p>
          : games.length === 0 && <p className={kit.sub}>{P.coachNoneAhead}</p>}
        {/* "No practices yet. Nobody has handed any out." above already says it. */}
        {practices.length === 0 && toldLine?.kind !== 'never' && <p className={kit.sub}>{W.none}</p>}
      </div>
    </>
  );
}

/** The day cell: "Today" or "Wed" over "Jun 23" (g3); a postponed game's "Was Sat" over the day it had. The Scores section's too. */
export function When({ iso, today, was, timeZone }: { iso: string; today: string; was?: boolean; timeZone?: string }) {
  const weekday = formatInOrgZone(iso, { weekday: 'short' }, undefined, timeZone);
  const top = was ? SEASON_PUBLIC_WORDS.was(weekday) : orgDayKey(iso, timeZone) === today ? TODAY_WORD : weekday;
  return (
    <time className={column.when} dateTime={iso}>
      {top}<span>{formatInOrgZone(iso, { month: 'short', day: 'numeric' }, undefined, timeZone)}</span>
    </time>
  );
}

/** A game's clock ("6:00 p.m.") in the club's zone; Toronto's when none is given. */
export const clockAt = (iso: string, timeZone?: string) => formatTime(utcToZonedInputs(iso, timeZone).time);

function GameRow({ game: g, today, timeZone }: { game: CoachGame; today: string; timeZone: string }) {
  const cancelled = g.state === 'cancelled', postponed = g.state === 'postponed';
  // Moved (9d2·10): re-dated since families first heard, once sent — the public schedule's rule.
  const movedFrom = g.movedFrom && !postponed && !cancelled && !g.result ? g.movedFrom : null;
  return (
    <li className={`${column.game}${cancelled ? ` ${column.struck}` : ''}`}>
      {g.startsAt ? <When iso={g.startsAt} today={today} was={postponed} timeZone={timeZone} /> : <span className={column.when}>{SEASON_PUBLIC_WORDS.dateToCome}</span>}
      <span className={column.match}>
        {/* dot-join-ok: the match and its start time (two items), the public schedule's own words */}
        <span className={column.matchName}>{g.startsAt && !postponed ? `${g.title} · ${clockAt(g.startsAt, timeZone)}` : g.title}</span>
        {g.place && <span className={column.place}>{g.place}</span>}
        {movedFrom && <span className={column.place}>{P.movedWas(dayWords(orgDayKey(movedFrom, timeZone)), clockAt(movedFrom, timeZone))}</span>}
      </span>
      {postponed ? <span className={column.state}><span className={`${kit.chip} ${kit.chipWarn}`}>{STATE_WORDS.postponed}</span></span>
        : cancelled ? <span className={column.state}><span className={`${kit.chip} ${kit.chipNeutral}`}>{STATE_WORDS.cancelled}</span></span>
        : g.result ? <span className={column.state}>{g.result}</span>
        : movedFrom ? <span className={column.state}><span className={`${kit.chip} ${kit.chipWarn}`}>{P.moved}</span></span>
        : null}
    </li>
  );
}

function ClubEventRow({ row: d, today, timeZone }: { row: ClubEventDay; today: string; timeZone: string }) {
  const e = d.event;
  // dot-join-ok: the row's place line, as the practice row's (drawn, F3: "Riverdale Legion Hall · From Riverdale Minor Ball").
  const place = [e.location, CW.from(e.clubName)].filter(Boolean).join(' · ');
  // Ask 82A (Part 5 Session 3 part 4): a moved event leads its place line with the day it moved from.
  const sub = e.movedFrom ? `${CW.movedFrom(formatShortWeekdayDate(e.movedFrom))} ${place}` : place;
  return (
    <li className={`${column.game}${e.cancelled ? ` ${column.struck}` : ''}`}>
      <When iso={d.startsAt} today={today} timeZone={timeZone} />
      <span className={column.match}>
        {/* dot-join-ok: the name and its time, the page's own row (drawn, F3: "Year-end banquet · 6:00–10:00 p.m."). */}
        <span className={column.matchName}>{e.name} · {clubEventTime(e)}</span>
        <span className={column.place}>{sub}</span>
      </span>
      {e.cancelled && <span className={column.state}><span className={`${kit.chip} ${kit.chipNeutral}`}>{CW.cancelled}</span></span>}
    </li>
  );
}

function PracticeRow({ practice: p, today, timeZone }: { practice: CoachPractice; today: string; timeZone: string }) {
  const start = utcToZonedInputs(p.startsAt, timeZone), end = p.endsAt ? utcToZonedInputs(p.endsAt, timeZone) : null;
  const sub = [p.location, p.fromClub ? W.from(p.fromSchedule) : null].filter(Boolean).join(' · ');
  return (
    <li className={`${column.game}${p.cancelled ? ` ${column.struck}` : ''}`}>
      <When iso={p.startsAt} today={today} timeZone={timeZone} />
      <span className={column.match}>
        <span className={column.matchName}>{W.practice} · {formatTimeRange(start.time, end?.time ?? null)}</span>
        {sub && <span className={column.place}>{sub}</span>}
      </span>
      {p.cancelled && <span className={column.state}><span className={`${kit.chip} ${kit.chipNeutral}`}>{W.cancelled}</span></span>}
    </li>
  );
}
