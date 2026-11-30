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
  const [asking, setAsking] = useState(false);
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

  const save = async (on: boolean) => {
    setSaving(true);
    setError(null);
    setSaid(null);
    // org-slug-ok: `q` is built from the org context's slug by the page
    const r = await moneyFetch<ClubTradesView>(url, jsonInit('PATCH', { on })).catch(() => null);
    setSaving(false);
    setAsking(false);
    onChanged();
    // A save that failed may still have switched some of the added time: show what is stored.
    if (!r?.ok) { setError(refusalText(r?.data, W.saveFailed)); void load(); return; }
    setView(r.data);
    setSaid(on ? W.turnedOn : W.turnedOff);
  };

  if (asking && view) {
    return (
      // The two windows are one KitDialog to React, so each names its level: the keyboard stays inside as one takes
      // the other's place.
      <KitDialog kind="question" levelKey="off" title={W.offTitle} onClose={() => setAsking(false)} busy={saving}
        footer={(<>
          <DialogCancel>{W.offKeep}</DialogCancel>
          <button type="button" className="btn btn-danger" onClick={() => void save(false)} disabled={saving}>{W.offGo}</button>
        </>)}>
        <p>{W.offBody(view.open.length)}</p>
      </KitDialog>
    );
  }

  return (
    <KitDialog kind="form" levelKey="switch" eyebrow={scheduleName} title={W.title} onClose={onClose} busy={saving}
      status={said ? <NoticePill inline key={said} message={said} onDone={() => setSaid(null)} /> : undefined}>
      {failed ? <LoadFailed title={failed} onRetry={() => void load()} /> : !view ? <LoadingState inline label={W.loading} /> : (
        <>
          <SwitchRow id="coach-trades-on" name={W.switchName} hint={W.switchHint} on={view.on} disabled={saving}
            onChange={on => { if (on) { void save(true); return; } setSaid(null); setAsking(true); }} />
          {/* /ux: on before Finalize is allowed (Ask 11 A: off to start), but no coach can offer until then — say so. */}
          {view.on && !final && <p className={ck.hint}>{W.notFinal}</p>}
          {error && <p className={ck.hint} role="alert">{error}</p>}
          <h3 className={sch.gapSec}>{W.made}</h3>
          <TradeTable rows={view.made} empty={W.noneMade} whenHead={W.colAgreed}
            teams={W.madeTeams} whenSub={W.agreedBy} />
          <h3 className={sch.gapSec}>{W.open}</h3>
          <TradeTable rows={view.open} empty={W.noneOpen} whenHead={W.colOffered}
            teams={W.openTeams} whenSub={r => (r.lapsesAt ? W.ends(r.lapsesAt) : '')} />
        </>
      )}
    </KitDialog>
  );
}

function TradeTable({ rows, empty, whenHead, teams, whenSub }: {
  rows: readonly ClubTradeRow[]; empty: string; whenHead: string;
  teams: (r: ClubTradeRow) => string; whenSub: (r: ClubTradeRow) => string;
}) {
  if (!rows.length) return <p className={ck.hint}>{empty}</p>;
  return (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.colTeams}</th>
            <th scope="col">{W.colPractices}</th>
            <th scope="col">{whenHead}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.tradeId}>
              <td data-label={W.colTeams}>{teams(r)}</td>
              <td data-label={W.colPractices}>{W.each(r.count)}<span className={repKit.cellSub}>{W.which(r)}</span></td>
              <td data-label={whenHead}>{W.day(r.at)}<span className={repKit.cellSub}>{whenSub(r)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
