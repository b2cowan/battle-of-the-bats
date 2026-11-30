'use client';
/**
 * OPEN TIMES FOR U10 — the list under Where in a game's form (Scheduling, end to end, Stage 5: ruling 8, asks S5·1 to S5·5
 * ruled A 2026-11-29; drawing https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA, tabs 1 to 7). House league's own: the
 * shared Where field and dialog never learn it. The rows are `openTimeRows`' (lib/league-open-times.ts); this draws them.
 *   · Built from the shipped parts (tab 8): Open game slots' kit table with a native pick column, the picked row in the
 *     kit's olive tint, the underlined text links of "See the permit" for Show all / Show fewer, Practice time's
 *     words-and-link empty states, and its red notice for a failed read.
 *   · Five rows, then "Show all N"; the list grows the body, never a scroll of its own (tab 4).
 *   · When every row is at one park the caption names it once and Where holds only the field.
 *   · A phone draws each row as lines: the day and time, the place, "Its time before" quiet, the amber line only when a
 *     team plays that day (tab 7), each row at least 56px tall.
 */
import { useState } from 'react';
import ck from '../../ClubKit.module.css';
import { repKit } from '../../RepKit';
import { dayWords } from '@/lib/calendar-recipe';
import { orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { formatTimeRange } from '@/lib/utils';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { fieldPartsChoiceWords, type FieldSections } from '@/lib/field-parts';
import { OPEN_TIMES_WORDS as W, type OpenTimeRow, type OpenTimesEmpty } from '@/lib/league-open-times';
import lt from '../time/LeagueTime.module.css';
import pt from '../time/PracticeTime.module.css';
import css from './ByTeam.module.css';
import g from './GameWindow.module.css';

const SHOWN = 5;

export interface OpenTimePlace { park: string; field: string | null; sections: FieldSections }

export default function OpenTimesList({ divisionName, rows, empty, failed, placeAnywhere, picked, place, teamName, onPick, onGiveTime, onRetry }: {
  divisionName: string;
  rows: readonly OpenTimeRow[];
  empty: OpenTimesEmpty;
  /** The season's read of the slots failed (S5·5): said as a read that failed, never as "no open game time". */
  failed: boolean;
  /** An owner or admin may type any date, time and place (the placing rule does not hold them to game time). */
  placeAnywhere: boolean;
  /** The row the form's fields hold, by key. */
  picked: string | null;
  place: (venueId: string, facilityId: string | null) => OpenTimePlace;
  teamName: (id: string) => string;
  onPick: (row: OpenTimeRow) => void;
  /** "+ Give U10 more time": House league's time on this division, for whoever may give it. */
  onGiveTime?: () => void;
  /** Try again: the page reads the season again. */
  onRetry: () => Promise<unknown>;
}) {
  const phone = useIsPhone();
  const [all, setAll] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    if (retrying) return;
    setRetrying(true);
    try { await onRetry(); } finally { setRetrying(false); }
  };

  if (failed) {
    return (
      <div className={`${ck.notice} ${ck.noticeBad} ${g.timesNote}`} role="alert">
        <div className={ck.noticeBody}>
          <p className={g.timesLine}><strong>{W.failed(divisionName)}</strong></p>
          <p className={g.timesLine}>{W.failedSave}</p>
          <button type="button" className={ck.link} onClick={() => void retry()} disabled={retrying}>{W.tryAgain}</button>
        </div>
      </div>
    );
  }
  if (empty) {
    const lead = { never: W.never, none: W.none, none_left: W.noneLeft, none_for_these: W.noneForThese }[empty](divisionName);
    return (
      <div className={`${lt.empty} ${g.timesEmpty}`}>
        <p className={lt.emptyNote}><strong>{lead}</strong></p>
        {empty !== 'never' && placeAnywhere && <p className={lt.emptyNote}>{W.typeAny}</p>}
        {onGiveTime && (
          <button type="button" className={`${ck.link} ${pt.door} ${g.tapDoor}`} onClick={onGiveTime}>
            {empty === 'never' ? W.giveSome : W.giveMore(divisionName)}
          </button>
        )}
      </div>
    );
  }

  const parks = new Set(rows.map(r => r.venueId));
  const onePark = parks.size === 1 ? place(rows[0].venueId, rows[0].facilityId).park : null;
  const shown = all || rows.length <= SHOWN ? rows : rows.slice(0, SHOWN);
  const clock = (iso: string) => utcToZonedInputs(iso).time;
  const when = (r: OpenTimeRow) => dayWords(orgDayKey(r.startsAt));
  const time = (r: OpenTimeRow) => formatTimeRange(clock(r.startsAt), r.endsAt ? clock(r.endsAt) : null);
  const where = (r: OpenTimeRow) => {
    const p = place(r.venueId, r.facilityId);
    const field = p.field ? fieldPartsChoiceWords(p.field, r.masks, p.sections) : null;
    // dot-join-ok: the one place word, park · field, as Open game slots says it; one park names itself in the caption.
    return onePark ? field ?? p.park : [p.park, field].filter(Boolean).join(' · ');
  };
  const says = (r: OpenTimeRow) => (r.thatDay.kind === 'one' ? W.plays(teamName(r.thatDay.teamId), r.thatDay.startsAt)
    : r.thatDay.kind === 'both' ? W.both : null);
  const name = `open-times-${divisionName}`;
  /** A desk row's pick says the whole row, so who already plays that day is heard before it is picked. */
  const label = (r: OpenTimeRow) => [when(r), time(r), where(r), r.before ? W.before : null, says(r)].filter(Boolean).join(', ');

  return (
    <div className={g.times}>
      <div className={g.timesHead}>
        <span className={g.timesTitle}>{W.head(divisionName)}</span>
        {onePark && <span className={ck.hint}>{W.allAt(onePark)}</span>}
      </div>
      {phone ? (
        <div className={g.phoneRows} role="radiogroup" aria-label={W.head(divisionName)}>
          {shown.map(r => {
            const line = says(r);
            return (
              <label key={r.key} className={`${g.phoneRow} ${picked === r.key ? g.picked : ''}`}>
                <input type="radio" name={name} checked={picked === r.key} onChange={() => onPick(r)} className={g.pickInput} />
                <span className={g.phoneLines}>
                  <span className={g.phoneWhen}>{when(r)}, {time(r)}</span>
                  <span>{where(r)}</span>
                  {r.before && <span className={ck.hint}>{W.before}</span>}
                  {line && <span className={css.amber}>{line}</span>}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col" className={g.pickCol}><span className={repKit.srOnly}>{W.pick}</span></th>
                <th scope="col">{W.date}</th><th scope="col">{W.time}</th><th scope="col">{W.where}</th><th scope="col">{W.thatDay}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(r => {
                const line = says(r);
                return (
                  <tr key={r.key} className={`${g.pickRow} ${picked === r.key ? g.picked : ''}`} onClick={() => onPick(r)}>
                    <td className={g.pickCol}>
                      <input type="radio" name={name} checked={picked === r.key} onChange={() => onPick(r)}
                        onClick={e => e.stopPropagation()} aria-label={label(r)} className={g.pickInput} />
                    </td>
                    <td>{when(r)}{r.before && <span className={`${repKit.cellSub} ${g.before}`}>{W.before}</span>}</td>
                    <td className={g.nowrap}>{time(r)}</td>
                    <td>{where(r)}</td>
                    <td className={line ? css.amber : repKit.dim}>{line ?? '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > SHOWN && (
        <button type="button" className={`${ck.link} ${pt.door} ${g.tapDoor}`} onClick={() => setAll(a => !a)}>
          {all ? W.showFewer : W.showAll(rows.length)}
        </button>
      )}
    </div>
  );
}
