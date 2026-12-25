'use client';
import { useMemo, useState } from 'react';
import { formatShortWeekdayDate } from '@/lib/timezone';
import { joinWithAnd, pluralize } from '@/lib/utils';
import { HAND_BACK_WORDS as H } from '@/lib/club-hand-back-words';
import { SCHEDULE_SCREEN_WORDS as W } from '@/lib/club-schedule-words';
import { weekdayPlural } from '@/lib/permit-words';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';
import { scheduleOverview } from '@/lib/club-schedule-overview';
import { dateOffCovers, type DateOff } from '@/lib/permit-time';
import { heldWords, slotTime, type PlaceRow, type SlotView } from '@/lib/club-schedule-view';
import sch from './Schedules.module.css';

const FIRST_EXCEPTIONS = 5;

export default function ScheduleOverview({ rows, days, slots, askedIds, nameOf, onOpenGrid, outsideDays = [], datesOff = [] }: {
  rows: readonly PlaceRow[];
  days: readonly string[];
  slots: readonly SlotView[];
  askedIds: ReadonlySet<string>;
  nameOf: (id: string) => string;
  /** A row’s facility and day; a pulled date opens its whole day (rowKey null). */
  onOpenGrid: (rowKey: string | null, day: string) => void;
  /** 13c Session C (C2): the permit’s pulled dates, each with the slots of this schedule still on it — listed first, a
   *  whole day each (“every facility”), so they no longer read as normal days. */
  outsideDays?: readonly { day: string; slotKeys: readonly string[]; at?: string | null }[];
  /** The schedule’s own dates off: an empty row reads "Date off" only on one of these (on that row’s park); otherwise it just has nothing. */
  datesOff?: readonly DateOff[];
}) {
  const [allExceptions, setAllExceptions] = useState(false);
  const patterns = useMemo(() => scheduleOverview(rows, days, slots, askedIds), [rows, days, slots, askedIds]);
  const exceptions = patterns.flatMap(pattern => pattern.different.map(read => ({ pattern, read })))
    .sort((a, b) => a.read.day.localeCompare(b.read.day) || a.pattern.place.fullName.localeCompare(b.pattern.place.fullName)
      || a.pattern.startClock.localeCompare(b.pattern.startClock));
  const shown = allExceptions ? exceptions : exceptions.slice(0, FIRST_EXCEPTIONS);

  // Who holds the row's time, in words (no dotted join, stage 5): "14U AA and 15U AA", a second slot after a semicolon.
  const who = (list: readonly SlotView[], off = false) => list.length ? list.map(slot => {
    if (slot.teamIds.length) return joinWithAnd(slot.teamIds.map(nameOf));
    if (slot.heldBy) return heldWords(slot.heldBy);
    return slot.handedBack?.teamId ? W.handedBackSlot(nameOf(slot.handedBack.teamId)) : W.openSlot;
  }).join('; ') : off ? CSW.schedule.marks.dateOff : CSW.schedule.marks.nothingOn;
  // The row's marks, each its own line (no dotted join, stage 5): a lock and a hand move are ONE mark, "Set by hand" — the
  // census (2026-12-09, P3 = one mark): every hand move also locks, both stay put in a rebuild, and Unlock clears both.
  const marks = (list: readonly SlotView[]) => [...new Set(list.flatMap(slot => [
    slot.clash ? 'Clash' : '', askedIds.has(slot.id) ? H.pill : '', slot.locked || slot.movedByHand ? CSW.schedule.marks.setByHand : '',
  ]).filter(Boolean))];
  const markLines = (list: readonly SlotView[]) => marks(list).map(m => (
    <small key={m} title={m === CSW.schedule.marks.setByHand ? CSW.schedule.marks.setByHandHint : undefined}>{m}</small>
  ));

  if (!days.length || !patterns.length) return <p className={sch.overviewEmpty}>No time is scheduled on these dates. Open Grid to inspect the week.</p>;
  return (
    <div className={sch.overviewBody}>
      <p className={sch.overviewIntro}>The usual assignment on these {pluralize(days.length, 'date')}. Every different or empty date is listed beside it. Open Grid for an individual slot or an edit.</p>
      <div className={sch.overviewCols}>
        <section className={sch.overviewPanel} aria-labelledby="schedule-patterns-title">
          <div className={sch.overviewPanelHead}><h2 id="schedule-patterns-title">Typical {weekdayPlural(patterns[0].usual[0].weekday)}</h2><span>{pluralize(patterns.length, 'time row')}</span></div>
          {patterns.map(pattern => (
            <button key={pattern.key} type="button" className={sch.overviewPattern}
              onClick={() => onOpenGrid(pattern.place.key, pattern.usualDays[0] ?? days[0])}>
              <span className={sch.overviewPlace}>{pattern.place.name}<small>{pattern.place.sub}</small></span>
              <span className={sch.overviewTime}>{slotTime(pattern.usual[0])}</span>
              <span className={sch.overviewWho}>{who(pattern.usual)}{markLines(pattern.usual)}</span>
              <span className={`${sch.overviewCount}${pattern.different.length ? ` ${sch.overviewCountDifferent}` : ''}`}>{pattern.usualDays.length} of {days.length}</span>
            </button>
          ))}
        </section>
        <section className={sch.overviewPanel} aria-labelledby="schedule-exceptions-title">
          <div className={sch.overviewPanelHead}><h2 id="schedule-exceptions-title">Different on a date</h2><span>{pluralize(exceptions.length + outsideDays.length, 'difference')}</span></div>
          {outsideDays.map(o => (
            <button key={`outside|${o.day}`} type="button" className={sch.overviewException} data-outside-permit onClick={() => onOpenGrid(null, o.day)}>
              <b>{formatShortWeekdayDate(o.day)} · {W.outsideDayPlace(o.at)}</b>
              <span className={sch.overviewOutside}>{CSW.schedule.marks.dateOffSlots(o.slotKeys.length)}</span>
            </button>
          ))}
          {exceptions.length ? shown.map(({ pattern, read }) => (
            <button key={`${pattern.key}|${read.day}`} type="button" className={sch.overviewException}
              onClick={() => onOpenGrid(pattern.place.key, read.day)}>
              <b>{formatShortWeekdayDate(read.day)} · {pattern.place.fullName}</b>
              {/* dot-join-ok: the exception's quiet line: its time and who has it (two items) */}
              <span>{slotTime(pattern.usual[0])} · {who(read.slots, datesOff.some(o => o.day === read.day && dateOffCovers(o, pattern.place.venueId)))}</span>
              {markLines(read.slots)}
            </button>
          )) : outsideDays.length ? null : <p className={sch.overviewQuiet}>The assignments match on every date shown.</p>}
          {exceptions.length > FIRST_EXCEPTIONS && <button type="button" className={sch.overviewMore}
            onClick={() => setAllExceptions(open => !open)} aria-expanded={allExceptions}>
            {allExceptions ? 'Show fewer differences' : `Show ${exceptions.length - FIRST_EXCEPTIONS} more differences`}
          </button>}
        </section>
      </div>
    </div>
  );
}
