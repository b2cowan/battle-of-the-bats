'use client';
/**
 * "COACH TRADES…" — the club's side of coaches trading practices (Club schedules Stage 4, Session 4D; drawing
 * SCHEDULE_COACH_TRADES_DRAWINGS.html tab 5 C, https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4). Tools › "Coach trades…".
 *
 * The shipped switch row (sponsorships' SwitchRow), saved at once and said at this window's corner; the × closes the
 * window, as the Send log's does. Turning
 * it OFF asks first ("Turn trades off?"), in a small question window that takes this one's place and gives it back. Below
 * the switch, the one record a schedule keeps of trades: the offers still open, and those made. A row opens nothing in this
 * stage. ⚖ The coaches' note is never here (the route doesn't read it). Off to start on every schedule (Ask 11 A).
 *
 * Stage 5, Session 5D (drawing SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html tab 7): a SECOND switch, gives and uneven trades
 * (Ask 8 A; off to start); gives listed in both lists; and what moves, with which team pays — drawn only for a reader with
 * the club's money access (the route sends no figure otherwise; /legal).
 *
 * ⚖ THE LISTS (owner 2026-12-01, "Coach Trades list drawings", Asks A–C as recommended): the window is the wide one; open
 * offers come first and lead with when they end; each team has its own line; the made list shows its 10 newest, the rest
 * opening in place; a phone reads a trade as a block, "pays" beside the paying team.
 * ⚖ AT A DESK THE PAYER IS WRITTEN (owner 2026-12-01, replacing "the figure on the paying team's line", which read as a
 * figure slipped into the row's grey line): under "Pays" ("Would pay") the amount is on the main line, the team under it.
 *
 * ⚖ THE SECOND SWITCH IS AN ADD-ON TO THE FIRST (owner 2026-12-01): unavailable ("Turn on trades first.") while trades are
 * off, and turning trades off turns both off, asked once and counting every open offer.
 */
import { useCallback, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { LoadFailed, repKit, useDeferredLoad, useLatestRead } from '../RepKit';
import SwitchRow from '../sponsorships/SwitchRow';
import LoadingState from '@/components/shared/LoadingState';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { CLUB_TRADE_WORDS as W, type ClubTradeRow, type ClubTradesView, type TradePayer } from '@/lib/club-schedule-trade-words';
import sch from './Schedules.module.css';
import css from './CoachTradesWindow.module.css';
import PageNotice, { saidDone, useNotice } from '@/components/shared/PageNotice';

type Switch = 'trades' | 'gives';

/** How many made trades show before "Show all". */
const MADE_SHOWN = 10;

export default function CoachTradesWindow({ q, scheduleId, scheduleName, final, onClose, onChanged }: {
  /** `orgSlug=…` */
  q: string;
  scheduleId: string;
  scheduleName: string;
  /** The schedule is final: coaches trade only then (the steps refuse `not_final`). */
  final: boolean;
  onClose: () => void;
  /** The switch was sent, saved or not: the page reads again (the Tools hint). */
  onChanged: () => void;
}) {
  const [view, setView] = useState<ClubTradesView | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** Which switch's "Turn … off?" question is open. */
  const [asking, setAsking] = useState<Switch | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The saved switch, said in this window: the page's own notice would sit behind it. */
  const [said, setSaid] = useNotice();
  const [allMade, setAllMade] = useState(false);
  const url = `/api/admin/schedules/${encodeURIComponent(scheduleId)}/trades?${q}`;

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    // org-slug-ok: `q` is built from the org context's slug by the page
    const r = await moneyFetch<ClubTradesView>(url).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(refusalText(r?.data, W.failed)); return; }
    setFailed(null);
    setView(r.data);
  }, [url, beginRead]);
  useDeferredLoad(true, load);

  const save = async (which: Switch, on: boolean) => {
    setSaving(true);
    setError(null);
    setSaid(null);
    // org-slug-ok: `q` is built from the org context's slug by the page
    const r = await moneyFetch<ClubTradesView>(url, jsonInit('PATCH', which === 'gives' ? { gives: on } : { on })).catch(() => null);
    setSaving(false);
    setAsking(null);
    onChanged();
    // A save that failed may still have switched some of the added time: show what is stored.
    if (!r?.ok) { setError(refusalText(r?.data, W.saveFailed)); void load(); return; }
    setView(r.data);
    setSaid(saidDone(which === 'gives' ? (on ? W.givesOn : W.givesOff) : (on ? W.turnedOn : W.turnedOff)));
  };
  const flip = (which: Switch) => (on: boolean) => {
    if (on) { void save(which, true); return; }
    setSaid(null);
    setAsking(which);
  };

  if (asking && view) {
    // The question counts what ends: the second switch its own kinds (mig 574), the first every open offer.
    const gives = asking === 'gives';
    const open = gives ? view.open.filter(r => r.kind !== 'like').length : view.open.length;
    return (
      // The two windows are one KitDialog to React, so each names its level: the keyboard stays inside as one takes
      // the other's place.
      <KitDialog kind="question" levelKey="off" title={gives ? W.givesOffTitle : W.offTitle} onClose={() => setAsking(null)} busy={saving}
        footer={(<>
          <DialogCancel>{gives ? W.givesOffKeep : W.offKeep}</DialogCancel>
          <button type="button" className="btn btn-danger" onClick={() => void save(asking, false)} disabled={saving}>{W.offGo}</button>
        </>)}>
        <p>{gives ? W.givesOffBody(open) : W.offBody(open, view.gives)}</p>
      </KitDialog>
    );
  }

  return (
    <KitDialog kind="form" levelKey="switch" size="wide" eyebrow={scheduleName} title={W.title} onClose={onClose} busy={saving}
      status={said ? <PageNotice notice={said} /> : undefined}>
      {failed ? <LoadFailed title={failed} onRetry={() => void load()} /> : !view ? <LoadingState inline label={W.loading} /> : (
        <>
          <SwitchRow id="coach-trades-on" name={W.switchName} hint={W.switchHint} on={view.on} disabled={saving} onChange={flip('trades')} />
          <SwitchRow id="coach-gives-on" name={W.givesName} hint={view.on ? W.givesHint : W.givesNeeds} on={view.gives}
            disabled={saving || !view.on} onChange={flip('gives')} />
          {/* /ux: on before Finalize is allowed (Ask 11 A: off to start), but no coach can offer until then — say so. */}
          {view.on && !final && <p className={ck.hint}>{W.notFinal}</p>}
          {error && <p className={ck.hint} role="alert">{error}</p>}
          <h3 className={`${sch.gapSec} ${css.heading}`}>{W.open}</h3>
          <TradeList rows={view.open} open money={view.money} empty={W.noneOpen} />
          <h3 className={`${sch.gapSec} ${css.heading}`}>{W.made}</h3>
          <TradeList rows={allMade ? view.made : view.made.slice(0, MADE_SHOWN)} open={false} money={view.money} empty={W.noneMade} />
          {view.made.length > MADE_SHOWN && (
            <button type="button" className={`btn btn-secondary ${css.all}`} aria-expanded={allMade} onClick={() => setAllMade(v => !v)}>
              {allMade ? W.showNewest(MADE_SHOWN) : W.showAll(view.made.length)}
            </button>
          )}
        </>
      )}
    </KitDialog>
  );
}

/** One list: a table at a desk, a block per trade on a phone (only one of the two renders at any width). */
function TradeList({ rows, open, money, empty }: {
  rows: readonly ClubTradeRow[]; open: boolean;
  /** The reader has the club's money access: the Pays / Would pay column and a phone's figure (absent otherwise). */
  money: boolean;
  empty: string;
}) {
  if (!rows.length) return <p className={ck.hint}>{empty}</p>;
  const label = open ? W.open : W.made;
  const movedOf = (r: ClubTradeRow) => (money ? r.moved ?? null : null);
  return (
    <>
      <div className={`${repKit.tableFrame} ${repKit.deskOnly}`}>
        <table className={`${repKit.table} ${css.list}`} aria-label={label}>
          <thead>
            <tr>
              <th scope="col">{open ? W.colEnds : W.colAgreed}</th>
              <th scope="col">{W.colTeams}</th>
              {money && <th scope="col" className={repKit.num}>{open ? W.colWouldPay : W.colPays}</th>}
              <th scope="col">{W.colPractices}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const moved = movedOf(r);
              const [first, second] = W.practiceLines(r, open);
              return (
                <tr key={r.tradeId}>
                  <td className={css.when}>
                    {open
                      ? r.lapsesAt && <>{W.endsDay(r.lapsesAt)}<span className={css.under}>{W.endsTime(r.lapsesAt)}</span></>
                      : <>{W.day(r.at)}{r.by && <span className={`${css.under} ${css.name}`}>{r.by}</span>}</>}
                  </td>
                  <td>{r.offeringTeam}<span className={css.second}>{W.secondTeam(r, open)}</span></td>
                  {money && (moved ? (
                    <td className={`${repKit.num} ${css.pays}`}>
                      {W.movedCents(moved.cents)}
                      <span className={`${css.under} ${css.name} ${css.payer}`}>{moved.payer === 'offering' ? r.offeringTeam : r.askedTeam}</span>
                    </td>
                  ) : <td className={`${repKit.num} ${css.pays} ${css.nothing}`}>{W.movedNothing}</td>)}
                  <td className={css.what}>{first}<span className={css.under}>{second}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className={`${css.cards} ${repKit.phoneOnly}`} aria-label={label}>
        {rows.map(r => {
          const moved = movedOf(r);
          const team = (name: string, side: TradePayer) => (
            <div className={css.teamLine}>
              <span>{name}</span>
              {moved?.payer === side && <span className={css.cardPay}>{W.cardPays(moved.cents, open)}</span>}
            </div>
          );
          return (
            <li key={r.tradeId} className={css.card}>
              {team(r.offeringTeam, 'offering')}
              {team(W.secondTeam(r, open), 'asked')}
              <p className={css.cardWhat}>{W.cardPractices(r, open)}</p>
              <p className={css.cardBy}>{open ? r.lapsesAt && W.cardEnds(r.lapsesAt) : W.cardAgreed(r)}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
