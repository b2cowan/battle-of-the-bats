'use client';
import { Fragment } from 'react';
import { CalendarDays } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { canOpenClubSchedules, holderHandsTime } from '@/lib/club-schedule-gate';
import { divisionTimeLine, timeLineWords, LEAGUE_TIME_WORDS as W, type LeagueTime } from '@/lib/league-time';
import s from './LeagueTime.module.css';

/**
 * THE TIME LINE (Club Tier Stage 11b Part 3; drawings "The schedule page" c, ruled 2026-10-27 card 8): one quiet line on
 * the house-league Schedule page naming where the picked division's time comes from, ending in the door to House
 * league's time. It sits at the left of the actions' row; on a phone, one line on a row of its own under them.
 * Days and clocks only, no facilities; a clause only for what the division has.
 *
 * ⚖ Shown only when the club has given house league time this season can divide, or the viewer builds Schedules (an
 * owner or an admin, so a division with none yet has a way to start). Otherwise ABSENT: a club that books by hand never
 * gets a permanent nag. The caller decides with `showTimeLine`.
 */
export const showTimeLine = (time: LeagueTime | null, buildsSchedules: boolean) =>
  !!time && (time.sources.length > 0 || buildsSchedules);

/** The signed-in member builds the club's Schedules — the rail's own door (`kitSchedulesLink`), read here so a season
 *  screen never reads a role itself (house-league-season-frame's guard). */
export function useBuildsSchedules(): boolean {
  const { currentOrg, userRole, userCapabilities, limitedToTeamGroups, canOpen } = useOrg();
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits holder builds schedules, and hands time to any
  // program the plan carries (`holderHandsTime`).
  const member = { role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups };
  return canOpenClubSchedules({ planId: currentOrg?.planId, ...member }) && (holderHandsTime(member, currentOrg) || canOpen('module_rep_teams') || canOpen('module_house_league'));
}

export default function HouseLeagueTimeLine({ time, divisionId, divisionName, gameMinutes = null, onOpen }: {
  time: LeagueTime;
  divisionId: string;
  divisionName: string;
  /** The division's game length (Scheduling Stage 8), said after its game time; null says nothing new. */
  gameMinutes?: number | null;
  onOpen: () => void;
}) {
  const words = timeLineWords(divisionTimeLine(time.sources, divisionId), divisionName, gameMinutes);
  const door = <button type="button" className={s.lineDoor} onClick={onOpen}>{W.line.door}</button>;
  return (
    <p className={`${s.line} ${s.timeLine}`}>
      <CalendarDays size={15} aria-hidden className={s.lineIcon} />
      <span className={s.lineDesk}>
        {words
          ? <>
              {words.facts && <span className={s.lineFacts}>{words.facts}</span>}
              <span className={s.lineFrom}>
                {words.from}{words.schedules.map((name, i) => (
                  <Fragment key={name}>
                    <b>{name}</b>
                    {i < words.schedules.length - 2 ? ', ' : i === words.schedules.length - 2 ? ' and ' : ''}
                  </Fragment>
                ))}.
              </span>{' '}
            </>
          : <>{W.line.none(divisionName)} </>}
        {door}
      </span>
      <span className={s.linePhone}><span className={s.linePhoneText}>{W.line.phone} ·</span> {door}</span>
    </p>
  );
}
