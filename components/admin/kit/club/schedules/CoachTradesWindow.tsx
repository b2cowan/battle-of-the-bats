'use client';
/**
 * "COACH TRADES…" — the club's side of coaches trading practices (Club schedules Stage 4, Session 4D; drawing
 * SCHEDULE_COACH_TRADES_DRAWINGS.html tab 5 C, https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4). Tools › "Coach trades…".
 *
 * The shipped switch row (sponsorships' SwitchRow), saved at once and said in this window's own pill; the × closes the
 * window, as the Send log's does. Turning
 * it OFF asks first ("Turn trades off?"), in a small question window that takes this one's place and gives it back. Below
 * the switch, the one record a schedule keeps of trades: those made, and the offers still open. A row opens nothing in this
 * stage. ⚖ The coaches' note is never here (the route doesn't read it). Off to start on every schedule (Ask 11 A).
 *
 * Stage 5, Session 5D (drawing SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html tab 7): a SECOND switch, gives and uneven trades
 * (Ask 8 A; off to start); gives listed in both tables; and the Moved / Would move column with which team pays — drawn only
 * for a reader with the club's money access (the route sends no figure otherwise; /legal).
 *
 * ⚖ THE SECOND SWITCH IS AN ADD-ON TO THE FIRST (owner 2026-12-01): unavailable ("Turn on trades first.") while trades are
 * off, and turning trades off turns both off, asked once and counting every open offer.
 */
import { useCallback, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { LoadFailed, NoticePill, repKit, useDeferredLoad, useLatestRead } from '../RepKit';
import SwitchRow from '../sponsorships/SwitchRow';
import LoadingState from '@/components/shared/LoadingState';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { CLUB_TRADE_WORDS as W, type ClubTradeRow, type ClubTradesView } from '@/lib/club-schedule-trade-words';
import sch from './Schedules.module.css';

type Switch = 'trades' | 'gives';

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
  /** The saved switch, said in this window: the page's own pill would sit behind it. */
  const [said, setSaid] = useState<string | null>(null);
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
    setSaid(which === 'gives' ? (on ? W.givesOn : W.givesOff) : (on ? W.turnedOn : W.turnedOff));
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
    <KitDialog kind="form" levelKey="switch" eyebrow={scheduleName} title={W.title} onClose={onClose} busy={saving}
      status={said ? <NoticePill inline key={said} message={said} onDone={() => setSaid(null)} /> : undefined}>
      {failed ? <LoadFailed title={failed} onRetry={() => void load()} /> : !view ? <LoadingState inline label={W.loading} /> : (
        <>
          <SwitchRow id="coach-trades-on" name={W.switchName} hint={W.switchHint} on={view.on} disabled={saving} onChange={flip('trades')} />
          <SwitchRow id="coach-gives-on" name={W.givesName} hint={view.on ? W.givesHint : W.givesNeeds} on={view.gives}
            disabled={saving || !view.on} onChange={flip('gives')} />
          {/* /ux: on before Finalize is allowed (Ask 11 A: off to start), but no coach can offer until then — say so. */}
          {view.on && !final && <p className={ck.hint}>{W.notFinal}</p>}
          {error && <p className={ck.hint} role="alert">{error}</p>}
          <h3 className={sch.gapSec}>{W.made}</h3>
          <TradeTable rows={view.made} open={false} money={view.money} empty={W.noneMade} whenHead={W.colAgreed} whenSub={W.agreedBy} />
          <h3 className={sch.gapSec}>{W.open}</h3>
          <TradeTable rows={view.open} open money={view.money} empty={W.noneOpen} whenHead={W.colOffered}
            whenSub={r => (r.lapsesAt ? W.ends(r.lapsesAt) : '')} />
        </>
      )}
    </KitDialog>
  );
}

function TradeTable({ rows, open, money, empty, whenHead, whenSub }: {
  rows: readonly ClubTradeRow[]; open: boolean;
  /** The reader has the club's money access: the Moved / Would move column (absent otherwise). */
  money: boolean;
  empty: string; whenHead: string;
  whenSub: (r: ClubTradeRow) => string;
}) {
  if (!rows.length) return <p className={ck.hint}>{empty}</p>;
  const movedHead = open ? W.colWouldMove : W.colMoved;
  // A give reads as one team handing to the other, made or open; a trade made as "A and B", open as "A to B".
  const teams = (r: ClubTradeRow) => (r.kind === 'give' || open ? W.giveTeams(r) : W.madeTeams(r));
  return (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.colTeams}</th>
            <th scope="col">{W.colPractices}</th>
            {money && <th scope="col" className={repKit.num}>{movedHead}</th>}
            <th scope="col">{whenHead}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.tradeId}>
              <td data-label={W.colTeams}>{teams(r)}</td>
              <td data-label={W.colPractices}>{W.practices(r, open)}<span className={repKit.cellSub}>{W.which(r)}</span></td>
              {money && (
                <td data-label={movedHead} className={repKit.num}>
                  {r.moved ? <>{W.movedCents(r.moved.cents)}<span className={repKit.cellSub}>{W.movedPays(r.moved.payer)}</span></> : W.movedNothing}
                </td>
              )}
              <td data-label={whenHead}>{W.day(r.at)}<span className={repKit.cellSub}>{whenSub(r)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
