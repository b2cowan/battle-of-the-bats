'use client';
/**
 * THE BODY OF "TRADE FOR WHICH TIME?" (Club schedules Stage 4; the long list: drawing
 * SCHEDULE_COACH_TRADES_LONG_LIST_DRAWINGS.html, https://claude.ai/artifact/GZTHNQ7ZStqwUUpZ8SX7Cg, owner 2026-11-30).
 *
 *   PickFacts  — "Your practice" and "Schedule", as labelled lines (a club's own name is never set inside a sentence).
 *   PickBar    — a long list only: the calendar's date row (or "All dates" once a team is picked) and the Team pill.
 *   PickRows   — a list under day or month bands on a phone, a table in the 640 window.
 *
 * Which rows are listed is `pickPage` (lib/club-schedule-trade-pick.ts).
 */
import { useRef, type KeyboardEvent } from 'react';
import SingleSelectDropdown from './SingleSelectDropdown';
import { claimEscape } from './escapeOwnership';
import { ScheduleDateNav } from './ScheduleCalendarViews';
import t from './ClubTrade.module.css';
import { stepScheduleCursor } from '@/lib/coach-schedule-view';
import { formatMonthYear, utcToZonedInputs } from '@/lib/timezone';
import { BILL_WORDS, TRADE_WORDS as W, tradeDay, tradeRange, tradeWhen, type TradeChoiceRow, type TradePickView } from '@/lib/club-schedule-trade-words';
import type { PickPage } from '@/lib/club-schedule-trade-pick';

export function PickFacts({ view }: { view: TradePickView }) {
  return (
    <dl className={`${t.facts} ${t.pickFacts}`}>
      <dt>{W.yourPractice}</dt>
      <dd>{tradeWhen(view.give)}<span className={t.factPlace}>{view.give.place}</span></dd>
      <dt>{W.schedule}</dt>
      <dd>{view.scheduleName}{view.scheduleAdded && <small>{view.scheduleAdded}</small>}</dd>
    </dl>
  );
}

export function PickBar({ page, teams, team, onWeek, onTeam }: {
  page: PickPage<TradeChoiceRow>; teams: readonly string[]; team: string;
  onWeek: (week: string) => void; onTeam: (team: string) => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const pill = () => menu.current?.querySelector('summary');
  /** Escape with the Team menu open closes the menu, never the window under it. */
  const closeMenu = (e: KeyboardEvent) => {
    const open = menu.current?.querySelector('details[open]');
    if (e.key !== 'Escape' || !open) return;
    claimEscape(e);
    open.removeAttribute('open');
    pill()?.focus();
  };
  return (
    <div className={t.bar}>
      {team ? <span className={t.allDates}>{W.allDates}</span> : (
        <ScheduleDateNav view="week" cursor={page.week} onStep={dir => onWeek(stepScheduleCursor('week', page.week, dir))} ends={page} />
      )}
      <div ref={menu} className={t.barEnd} onKeyDown={closeMenu}>
        {/* A pick leaves the keyboard on the pill: the row it was on closes with the menu. */}
        <SingleSelectDropdown label={W.colTeam} value={team} onChange={name => { onTeam(name); pill()?.focus(); }} restQuiet restValue=""
          options={[{ id: '', label: W.allTeams }, ...teams.map(name => ({ id: name, label: name }))]} />
      </div>
    </div>
  );
}

export function PickRows({ page, picked, onPick, column = null }: {
  page: PickPage<TradeChoiceRow>; picked: string | null; onPick: (eventId: string) => void;
  /** Stage 5 (tab 6; the 5C drawing, tab 4): the last column — the difference to this team's bill, or what differs. */
  column?: TradePickView['column'];
}) {
  const { rows, byDay, long } = page;
  if (!rows.length) return <p className={t.empty}>{W.weekNone}</p>;
  // One team picked: its name is the filter's, so no row repeats it.
  const showTeam = !long || byDay;
  const last = (r: TradeChoiceRow) => (column === 'bill' ? BILL_WORDS.rowFigure(r.yourBillCents ?? 0) : column === 'differs' ? (r.differs ?? BILL_WORDS.same) : null);
  // The table's columns (the choose cell, Day unless banded by day, Time, Field, Team, the last): a day band spans them.
  const cols = 3 + (byDay ? 0 : 1) + (showTeam ? 1 : 0) + (column ? 1 : 0);
  const bands: { band: string; rows: TradeChoiceRow[] }[] = [];
  for (const r of rows) {
    const band = byDay ? tradeDay(r.startsAt) : formatMonthYear(utcToZonedInputs(r.startsAt).date);
    if (bands[bands.length - 1]?.band !== band) bands.push({ band, rows: [] });
    bands[bands.length - 1].rows.push(r);
  }
  const tableRow = (r: TradeChoiceRow) => (
    <tr key={r.eventId} data-on={picked === r.eventId || undefined} onClick={() => onPick(r.eventId)}>
      <td><input type="radio" name="trade-pick-wide" value={r.eventId} checked={picked === r.eventId} onChange={() => onPick(r.eventId)}
        aria-label={`${tradeWhen(r)}, ${r.place}, ${r.teamName}`} /></td>
      {!byDay && <td>{tradeDay(r.startsAt)}</td>}
      <td>{tradeRange(r)}</td>
      <td>{r.place}</td>
      {showTeam && <td className={t.teamCell}>{r.teamName}</td>}
      {column && <td className={column === 'bill' ? t.billCell : undefined}>{last(r)}</td>}
    </tr>
  );
  return (
    <>
      {/* A phone: the rows under day bands (a long list's week), else under month bands. */}
      <div className={t.pickList} data-long={long || undefined} role="radiogroup" aria-label={W.pickTitle}>
        {bands.map(b => (
          <div key={b.band}>
            <p className={t.band} role="heading" aria-level={3}>{b.band}</p>
            <div className={t.pickGroup}>
              {b.rows.map(r => (
                <label key={r.eventId} className={t.pick} data-on={picked === r.eventId || undefined}>
                  <input type="radio" name="trade-pick" value={r.eventId} checked={picked === r.eventId} onChange={() => onPick(r.eventId)} />
                  <span className={t.pickMain}><b>{byDay ? tradeRange(r) : tradeWhen(r)}</b><small>{r.place}</small></span>
                  {(showTeam || column) && (
                    <span className={t.pickTeam}>{showTeam && r.teamName}{column && <small className={t.pickLast}>{last(r)}</small>}</span>
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      {/* The 640 window: the facts become columns. A week of every team swaps the Day column for day bands. */}
      <table className={t.pickTable} data-long={long || undefined}>
        <thead>
          <tr>
            <th aria-label="Choose" />
            {!byDay && <th>{W.colDay}</th>}
            <th>{W.colTime}</th>
            <th>{W.colField}</th>
            {showTeam && <th>{W.colTeam}</th>}
            {column && <th className={column === 'bill' ? t.billCell : undefined}>{column === 'bill' ? BILL_WORDS.colYourBill : BILL_WORDS.colAgainst}</th>}
          </tr>
        </thead>
        {byDay ? bands.map(b => (
          <tbody key={b.band}>
            <tr className={t.dayRow}><th colSpan={cols} scope="colgroup">{b.band}</th></tr>
            {b.rows.map(tableRow)}
          </tbody>
        )) : <tbody>{rows.map(tableRow)}</tbody>}
      </table>
    </>
  );
}
