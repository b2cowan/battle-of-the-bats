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
 * Part 5 Session 2 (drawing tab 3 frames 2 and 6, ruling 35): an event offered to the team adds "Our answer" (Not sent, Saved, Sent
 * on a day, Not coming as a team) and its door, Our list (Change our list once sent) — the team's own list, never a family's.
 */
import { CalendarDays } from 'lucide-react';
import QuestionShell from './QuestionShell';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { CLUB_EVENT_ROW_WORDS as W, clubEventTime, type TeamClubEvent } from '@/lib/club-event-team-row';
import { formatShortWeekdayDate } from '@/lib/timezone';
import own from './ClubEventSheet.module.css';
import { TEAM_SIGNUP_WORDS } from '@/lib/club-event-team-words';

/** "Sat, Jun 26" · "Sat, Jun 12 – Sun, Jun 13". */
const daysWords = (e: TeamClubEvent) => (e.endsOn === e.startsOn
  ? formatShortWeekdayDate(e.startsOn)
  : `${formatShortWeekdayDate(e.startsOn)} – ${formatShortWeekdayDate(e.endsOn)}`);

export default function ClubEventSheet({ event, onClose, onOpenList }: {
  event: TeamClubEvent; onClose: () => void;
  /** Opens the team's list (Part 5); absent where the reader has no list to open. */
  onOpenList?: () => void;
}) {
  const time = clubEventTime(event);
  const several = event.endsOn !== event.startsOn && !event.allDay;
  const list = !event.cancelled ? event.teamList ?? null : null;
  const S = TEAM_SIGNUP_WORDS.sheet;
  // A list never sent that can no longer change has nothing to open.
  const door = list && onOpenList && (list.open || list.answer === 'sent') ? (
    <button type="button" className="btn btn-lime" onClick={onOpenList}>{list.answer === 'sent' && list.open ? S.changeList : S.ourList}</button>
  ) : undefined;
  return (
    <QuestionShell kind="question" open onClose={onClose} ariaLabel={event.name}
      eyebrow={W.type}
      title={event.cancelled ? <span className={own.struck}>{event.name}</span> : event.name}
      subtitle={event.cancelled ? <span className={styles.eventChipCancelled}>{W.cancelled}</span> : undefined}
      footerStart={<p className={own.end}>{W.onlyTheClub}</p>}
      footer={door}>
      <div className={`${styles.infoBanner} ${styles.sourceNote}`}>
        <CalendarDays size={13} aria-hidden style={{ flexShrink: 0 }} />
        <span>{W.from(event.clubName)}</span>
      </div>
      <dl className={own.facts}>
        <dt>{W.when}</dt>
        <dd>{daysWords(event)}<span className={own.sub}>{several ? `${time} ${W.eachDay}` : time}</span>
          {/* Ask 82A: the day the club moved it from. */}
          {event.movedFrom && <span className={own.sub}>{W.movedFrom(formatShortWeekdayDate(event.movedFrom))}</span>}</dd>
        <dt>{W.where}</dt>
        <dd>{event.location}{event.locationAddress && <span className={own.sub}>{event.locationAddress}</span>}</dd>
        <dt>{W.shownTo}</dt>
        <dd>{W.shownToWord[event.shownTo]}<span className={own.sub}>{W.shownToLine[event.shownTo]}</span></dd>
        {list && (
          <>
            <dt>{S.ourAnswer}</dt>
            <dd>
              {list.answer === 'sent' ? (list.sentDay ? S.sent(list.sentDay) : TEAM_SIGNUP_WORDS.whos.answer.sent)
                : list.answer === 'not_coming' ? S.notComing : list.answer === 'saved' ? S.saved : S.notSent}
              {list.answer === 'sent' && <span className={own.sub}>{S.comingLine(list.people)}</span>}
              {list.open && list.answer !== 'sent' && list.answer !== 'not_coming' && (
                <span className={own.sub}>{list.sendByDay ? S.sendBy(list.sendByDay) : S.sendByStart}</span>
              )}
            </dd>
          </>
        )}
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
