'use client';
/**
 * A CLUB EVENT'S READ-ONLY SHEET in the coaches portal (Board Ready Stage 5, Part 2 Session 3; E12; Session 1 drawing tab 6;
 * rulings 4, 5 and 11, A 2026-11-27). Opened from the club event's row in List, Week or Month (and a phone's day rows).
 *   · Head: the "Club event" type word (the window's plain eyebrow, no pill, so it lines up with the title) and the ×; the
 *     title is the event's name.
 *   · The amber source note "From Riverdale Minor Ball" (the club practice sheet's construction, never a bare "From the
 *     club", P11-03; it no longer repeats "a club event" under that eyebrow, owner 2026-11-29).
 *   · When, Where, Shown to (with what it means for the team's families), About it.
 *   · It ends, above a rule, "Only the club can change this event." No pencil, no hand back and no "Ask the club" door (F2).
 * /legal: the event's when, where and the club's lines only; nothing about who is coming or who signed up.
 */
import { CalendarDays } from 'lucide-react';
import QuestionShell from './QuestionShell';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { CLUB_EVENT_ROW_WORDS as W, clubEventTime, type TeamClubEvent } from '@/lib/club-event-team-row';
import { formatShortWeekdayDate } from '@/lib/timezone';
import own from './ClubEventSheet.module.css';

/** "Sat, Jun 26" · "Sat, Jun 12 – Sun, Jun 13". */
const daysWords = (e: TeamClubEvent) => (e.endsOn === e.startsOn
  ? formatShortWeekdayDate(e.startsOn)
  : `${formatShortWeekdayDate(e.startsOn)} – ${formatShortWeekdayDate(e.endsOn)}`);

export default function ClubEventSheet({ event, onClose }: { event: TeamClubEvent; onClose: () => void }) {
  const time = clubEventTime(event);
  const several = event.endsOn !== event.startsOn && !event.allDay;
  return (
    <QuestionShell kind="question" open onClose={onClose} ariaLabel={event.name}
      eyebrow={W.type}
      title={event.cancelled ? <span className={own.struck}>{event.name}</span> : event.name}
      subtitle={event.cancelled ? <span className={styles.eventChipCancelled}>{W.cancelled}</span> : undefined}
      footerStart={<p className={own.end}>{W.onlyTheClub}</p>}>
      <div className={`${styles.infoBanner} ${styles.sourceNote}`}>
        <CalendarDays size={13} aria-hidden style={{ flexShrink: 0 }} />
        <span>{W.from(event.clubName)}</span>
      </div>
      <dl className={own.facts}>
        <dt>{W.when}</dt>
        <dd>{daysWords(event)}<span className={own.sub}>{several ? `${time} ${W.eachDay}` : time}</span></dd>
        <dt>{W.where}</dt>
        <dd>{event.location}{event.locationAddress && <span className={own.sub}>{event.locationAddress}</span>}</dd>
        <dt>{W.shownTo}</dt>
        <dd>{W.shownToWord[event.shownTo]}<span className={own.sub}>{W.shownToLine[event.shownTo]}</span></dd>
      </dl>
      {event.about && (
        <div className={own.about}>
          <p className={own.aboutQ}>{W.about}</p>
          <p className={own.aboutA}>{event.about}</p>
        </div>
      )}
    </QuestionShell>
  );
}
