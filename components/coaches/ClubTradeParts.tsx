'use client';
/**
 * COACH TRADES ON A COACH'S SCHEDULE (Club schedules Stage 4, Session 4C; drawing SCHEDULE_COACH_TRADES_DRAWINGS.html,
 * https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4, tabs 2–4 and 6). Built from Hand back's shipped parts (ClubSlotParts:
 * the rare door, the choices, the facts, QuestionShell's form and question kinds).
 *
 *   TradePill          — the amber waiting pill: "Trade offered" (the offering team) · "Trade offer" (the team asked).
 *   TradeOfferCallout  — the asked team's practice, under the when line: what is offered, the note (read live from the
 *                        offer — /legal), when it ends, Decline · Accept the trade.
 *   TradeWaiting       — the offering team's practice, at the end of the body: the pill and the waiting sentence.
 *   TradedLine         — after a trade, the quiet line under the place: "Traded with 13U AA on Nov 28; it was …".
 *   TradeWindow        — "Trade for which time?" (a list under month bands on a phone, a table in the 640 window), then
 *                        "Offer {team} this trade?" (this practice only / every week, the note, Send the offer).
 *   TradeAnswerQuestion — Accept · Decline · Withdraw, the portal's question window (a small centred card on a phone). A
 *                        refusal is the window's reason line; the page says the sentence after.
 */
import { useEffect, useMemo, useState } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from './QuestionShell';
import LoadingState from '@/components/shared/LoadingState';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './ClubSlot.module.css';
import t from './ClubTrade.module.css';
import { formatMonthYear, utcToZonedInputs } from '@/lib/timezone';
import {
  TRADE_WORDS as W, tradeDay, tradeRange, tradeWhen,
  type TradeChoiceRow, type TradeMark, type TradeOpenMark, type TradePickView, type TradeWeeklyChoice,
} from '@/lib/club-schedule-trade-words';
import type { TradeCadence } from '@/lib/club-schedule-trade-rules';

const tradeUrl = (orgSlug: string, teamId: string, eventId: string) => `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/trade`;

export function TradePill({ side }: { side: 'offered' | 'asked' }) {
  return <span className={`${styles.badge} ${styles.badgePending}`}>{side === 'offered' ? W.offeredPill : W.offerPill}</span>;
}

export function TradeOfferCallout({ open, onAccept, onDecline }: { open: TradeOpenMark; onAccept: () => void; onDecline: () => void }) {
  return (
    <div className={t.callout} role="note">
      <p className={t.calloutLine}><b>{W.offerCallout(open)}</b></p>
      {open.note && <p className={t.quote}>{open.note}</p>}
      <p className={t.calloutSub}>{W.calloutSub(open)}</p>
      <div className={t.calloutActions}>
        <button type="button" className={styles.btnSecondary} onClick={onDecline}>{W.decline}</button>
        <button type="button" className={styles.btnPrimary} onClick={onAccept}>{W.accept}</button>
      </div>
    </div>
  );
}

export function TradeWaiting({ open }: { open: TradeOpenMark }) {
  return (
    // Where a waiting hand-back ask says itself, in its shapes (ClubSlot.module.css).
    <div className={`${own.asked} ${own.askedInBody}`}>
      <TradePill side="offered" />
      <p className={own.askedLine}>{W.waitingSentence(open)}</p>
    </div>
  );
}

export function TradedLine({ traded }: { traded: NonNullable<TradeMark['traded']> }) {
  return <p className={t.traded}>{W.tradedLine(traded)}</p>;
}

/** "Trade for which time?", then "Offer {team} this trade?" — one window, its second view behind a back arrow. */
export function TradeWindow({ orgSlug, teamId, eventId, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string; onClose: () => void;
  /** Sent: the sentence the page says once. */
  onDone: (text: string) => void;
}) {
  const url = tradeUrl(orgSlug, teamId, eventId);
  const [view, setView] = useState<TradePickView | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  /** The second view, once the chosen time's two choices are read. */
  const [offer, setOffer] = useState<{ weekly: TradeWeeklyChoice | null } | null>(null);
  const [cadence, setCadence] = useState<TradeCadence>('one');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? W.failed); return; }
      setView(data as TradePickView);
    }).catch(() => { if (live) setError(W.failed); });
    return () => { live = false; };
  }, [url]);

  const choice = view?.rows.find(r => r.eventId === picked) ?? null;
  const months = useMemo(() => {
    const out: { month: string; rows: TradeChoiceRow[] }[] = [];
    for (const r of view?.rows ?? []) {
      const m = formatMonthYear(utcToZonedInputs(r.startsAt).date);
      if (out[out.length - 1]?.month !== m) out.push({ month: m, rows: [] });
      out[out.length - 1].rows.push(r);
    }
    return out;
  }, [view]);

  /** Not while the chosen time's choices are being read (the second view would pair one time with another's weeks). A
   *  note was written to the team picked before it, and its coaches see it: another team's time starts it empty. */
  function pick(eventId: string) {
    if (busy) return;
    const teamOf = (id: string) => view?.rows.find(r => r.eventId === id)?.teamName;
    if (picked && teamOf(picked) !== teamOf(eventId)) setNote('');
    setPicked(eventId);
  }

  async function next() {
    if (!choice || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${url}?take=${encodeURIComponent(choice.eventId)}`);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? W.failed); setBusy(false); return; }
      const { weekly } = data as { weekly: TradeWeeklyChoice | null };
      setCadence(weekly ? 'weekly' : 'one');
      setOffer({ weekly });
    } catch { setError(W.failed); }
    setBusy(false);
  }

  async function send() {
    if (!choice || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ take: choice.eventId, cadence, note, days: offer?.weekly?.days }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error ?? W.failed); setBusy(false);
        // The weeks shown no longer hold: back to the times, so Next reads them again.
        if (data.code === 'changed') setOffer(null);
        return;
      }
      onDone(W.sentNotice(choice.teamName));
    } catch {
      setError(W.failed);
      setBusy(false);
    }
  }

  if (offer && choice && view) {
    const { weekly } = offer;
    return (
      <QuestionShell open onClose={onClose} onBack={() => { setOffer(null); setError(''); }} backLabel={W.pickTitle}
        ariaLabel={W.offerTitle(choice.teamName)} title={W.offerTitle(choice.teamName)} busy={busy} dirty={!!note.trim()} wide levelKey="offer"
        footer={<>
          <QuestionCancel className={styles.btnGhost}>{W.cancel}</QuestionCancel>
          <button type="button" className={styles.btnPrimary} onClick={() => void send()} disabled={busy}>{busy ? W.sending : W.send}</button>
        </>}>
        <div className={`${styles.formBody} ${own.questionBody}`}>
          <dl className={t.facts}>
            <dt>{W.youGive}</dt>
            <dd>{tradeWhen(view.give)}<small>{view.give.place}</small></dd>
            <dt>{W.youGet}</dt>
            <dd>{tradeWhen(choice)}<small>{choice.place}</small></dd>
          </dl>
          <div className={own.choices} role="radiogroup" aria-label={W.offerTitle(choice.teamName)}>
            <label className={own.choice} data-on={cadence === 'one' || undefined}>
              <input type="radio" name="trade-cadence" value="one" checked={cadence === 'one'} onChange={() => setCadence('one')} />
              <span><b>{W.cadence.one}</b><small>{W.oneHint(view.give.startsAt, choice.startsAt)}</small></span>
            </label>
            {weekly && (
              <label className={own.choice} data-on={cadence === 'weekly' || undefined}>
                <input type="radio" name="trade-cadence" value="weekly" checked={cadence === 'weekly'} onChange={() => setCadence('weekly')} />
                <span>
                  <b>{W.cadence.weekly}</b>
                  <small>{W.weeklyHint({ give: view.give.startsAt, take: choice.startsAt, teamName: choice.teamName, days: weekly.days })}</small>
                  {W.leftOutLines(weekly.leftOut).map(line => <small key={line} className={t.cardHint}>{line}</small>)}
                </span>
              </label>
            )}
          </div>
          <div className={`${styles.field} ${t.noteField}`}>
            <label className={styles.label} htmlFor="trade-note">{W.noteLabel(choice.teamName)}</label>
            <textarea id="trade-note" className={styles.textarea} maxLength={200} rows={3} value={note} onChange={e => setNote(e.target.value)} />
            <p className={t.noteHint}>{W.noteHint}</p>
          </div>
          <p className={t.lead}>{W.offerLead(choice.teamName)}</p>
          <QuestionReason className={styles.errorText}>{error}</QuestionReason>
        </div>
      </QuestionShell>
    );
  }

  return (
    <QuestionShell open onClose={onClose} ariaLabel={W.pickTitle} title={W.pickTitle} eyebrow={view?.teamName || undefined} busy={busy} wide levelKey="pick"
      // Nothing to pick: Cancel alone (/ux 2026-11-29 — a Next that can never work is a dead end).
      footer={view ? (
        <>
          <QuestionCancel className={styles.btnGhost}>{W.cancel}</QuestionCancel>
          {view.rows.length > 0 && (
            <button type="button" className={styles.btnSecondary} onClick={() => void next()} disabled={busy || !choice}>{W.next}</button>
          )}
        </>
      ) : undefined}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        {!view && !error && <LoadingState inline label={W.loading} />}
        {view && (
          <>
            <p className={t.yours}>{W.yourPractice}: <b>{tradeWhen(view.give)}, {view.give.place}</b></p>
            {view.rows.length ? (
              <>
                <p className={t.sub}>{W.pickSub(view.scheduleName)}</p>
                {/* A phone: the rows under month bands. */}
                <div className={t.pickList} role="radiogroup" aria-label={W.pickSub(view.scheduleName)}>
                  {months.map(m => (
                    <div key={m.month}>
                      <p className={t.band} role="heading" aria-level={3}>{m.month}</p>
                      <div className={t.pickGroup}>
                        {m.rows.map(r => (
                          <label key={r.eventId} className={t.pick} data-on={picked === r.eventId || undefined}>
                            <input type="radio" name="trade-pick" value={r.eventId} checked={picked === r.eventId} onChange={() => pick(r.eventId)} />
                            <span className={t.pickMain}><b>{tradeWhen(r)}</b><small>{r.place}</small></span>
                            <span className={t.pickTeam}>{r.teamName}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* The 640 window: the facts become columns (tab 6). */}
                <table className={t.pickTable}>
                  <thead><tr><th aria-label="Choose" /><th>{W.colDay}</th><th>{W.colTime}</th><th>{W.colField}</th><th>{W.colTeam}</th></tr></thead>
                  <tbody>
                    {view.rows.map(r => (
                      <tr key={r.eventId} data-on={picked === r.eventId || undefined} onClick={() => pick(r.eventId)}>
                        <td><input type="radio" name="trade-pick-wide" value={r.eventId} checked={picked === r.eventId} onChange={() => pick(r.eventId)}
                          aria-label={`${tradeWhen(r)}, ${r.place}, ${r.teamName}`} /></td>
                        <td>{tradeDay(r.startsAt)}</td>
                        <td>{tradeRange(r)}</td>
                        <td>{r.place}</td>
                        <td className={t.teamCell}>{r.teamName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : <p className={own.what}>{W.pickNone}</p>}
            <p className={t.caption}>{W.pickCaption(view.teamName, view.billed, view.others)}</p>
          </>
        )}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}

/** Accept, Decline and Withdraw: one question window, answering the offer it shows (`open.tradeId`). A refusal is its
 *  reason line and the button stays off after one (the offer is no longer what was asked) — except `changed`, which says
 *  try again; `onClose(true)` has the page read the practice again. */
export function TradeAnswerQuestion({ kind, orgSlug, teamId, eventId, open, familiesTold, onClose, onDone }: {
  kind: 'accept' | 'decline' | 'withdraw'; orgSlug: string; teamId: string; eventId: string; open: TradeOpenMark;
  /** The team's schedule is open to its families, so an accept tells them (the page's `familiesSeeSchedule`). */
  familiesTold: boolean;
  onClose: (refused: boolean) => void; onDone: (text: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const final = !!refusal && refusal !== 'changed';
  const q = {
    accept: { title: W.acceptTitle, keep: W.notYet, go: W.accept, going: W.accepting, button: styles.btnPrimary, method: 'PATCH', body: { answer: 'accept' }, done: () => W.acceptedNotice(open) },
    decline: { title: W.declineTitle(open.otherTeam), keep: W.declineKeep, go: W.decline, going: W.declining, button: styles.btnSecondary, method: 'PATCH', body: { answer: 'decline' }, done: () => W.declinedNotice(open.otherTeam) },
    withdraw: { title: W.withdrawTitle, keep: W.withdrawKeep, go: W.withdrawGo, going: W.withdrawing, button: styles.btnSecondary, method: 'DELETE', body: {}, done: () => W.withdrawnNotice },
  }[kind];

  async function go() {
    if (busy || final) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(tradeUrl(orgSlug, teamId, eventId), { method: q.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...q.body, tradeId: open.tradeId }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? W.failed); setRefusal(r.status === 409 ? data.code ?? 'refused' : null); setBusy(false); return; }
      onDone(q.done());
    } catch {
      setError(W.failed);
      setBusy(false);
    }
  }

  return (
    <QuestionShell kind="question" open onClose={() => onClose(!!refusal)} ariaLabel={q.title} title={q.title} busy={busy}
      footer={<>
        <QuestionCancel className={styles.btnGhost}>{q.keep}</QuestionCancel>
        <button type="button" className={q.button} onClick={() => void go()} disabled={busy || final}>{busy ? q.going : q.go}</button>
      </>}>
      <div className={own.questionBody}>
        {kind === 'accept' ? (
          <>
            <dl className={t.facts}>
              <dt>{W.acceptYours}</dt>
              <dd>{W.acceptYoursLine(open)}<small>{W.acceptYoursDetail(open)}</small></dd>
              <dt>{W.acceptTheirs(open.otherTeam)}</dt>
              <dd>{W.acceptTheirsLine(open)}<small>{open.mine.place}</small></dd>
            </dl>
            <p className={own.what}>{W.acceptLead(open, familiesTold)}</p>
          </>
        ) : <p className={own.what}>{kind === 'decline' ? W.declineWhat(open.otherTeam) : W.withdrawWhat(open.otherTeam)}</p>}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}
