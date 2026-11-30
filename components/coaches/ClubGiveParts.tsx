'use client';
/**
 * GIVE AND TAKE ON A COACH'S SCHEDULE (Club schedules Stage 5, Session 5C; drawing SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html,
 * https://claude.ai/artifact/J52NB2YB4mZzC4i62DXWpg, tabs 2–5; the 5C drawing https://claude.ai/artifact/L3zGEkXeeB2fY6w5qYZiRP).
 * Built from the trade's shipped parts (ClubTradeParts, ClubSlotParts' choices and facts, QuestionShell).
 *
 *   GiveWindow          — "Give it to which team?" (only teams that could take it, names only), then "Give {team} this
 *                         practice?": this practice only / every week, "Your bill" (the reader's own, money access only),
 *                         the note, Send the offer. When money moves it starts on "This practice only".
 *   PracticeOfferWindow — the taker's offer, opened from its dashed row or the notice: the giving team's practice, the note,
 *                         "Your bill", when it ends, Decline · Take the practice; each asked once more.
 */
import { useEffect, useState } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from './QuestionShell';
import LoadingState from '@/components/shared/LoadingState';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './ClubSlot.module.css';
import t from './ClubTrade.module.css';
import { BillFacts } from './ClubTradeParts';
import { TradePill } from './ClubTradePill';
import {
  GIVE_WORDS as G, TRADE_WORDS as W, tradeDay, tradeWhen, tradeWeekdays, tradeRange,
  type PracticeOfferView, type TradeBillLine, type TradeTime, type TradeWeeklyChoice,
} from '@/lib/club-schedule-trade-words';
import type { TradeCadence } from '@/lib/club-schedule-trade-rules';

const giveUrl = (orgSlug: string, teamId: string, eventId: string) => `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/give`;
const offerUrl = (orgSlug: string, teamId: string, tradeId: string) => `/api/coaches/${orgSlug}/teams/${teamId}/practice-offers/${tradeId}`;

interface GiveList { scheduleName: string; teamName: string; give: TradeTime; teams: { id: string; name: string }[]; cant: number }
interface GiveRead { weekly: TradeWeeklyChoice | null; billed: boolean; bill: Record<TradeCadence, TradeBillLine | null>; cents: Record<TradeCadence, number>; familiesTold: boolean }

/** "Give it to which team?", then "Give {team} this practice?" — one window, its second view behind a back arrow. */
export function GiveWindow({ orgSlug, teamId, eventId, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string; onClose: () => void; onDone: (text: string) => void;
}) {
  const url = giveUrl(orgSlug, teamId, eventId);
  const [list, setList] = useState<GiveList | null>(null);
  const [to, setTo] = useState<{ id: string; name: string } | null>(null);
  const [read, setRead] = useState<(GiveRead & { to: string }) | null>(null);
  const [cadence, setCadence] = useState<TradeCadence>('one');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? W.failed); if (r.status < 500) setList(null); return; }
      setList(data as GiveList);
    }).catch(() => { if (live) setError(W.failed); });
    return () => { live = false; };
  }, [url, reads]);

  function pick(team: { id: string; name: string }) {
    if (busy) return;
    // A note was written to the team picked before; another team's coaches would see it.
    if (to && to.id !== team.id) setNote('');
    setTo(team);
  }

  async function next() {
    if (!to || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${url}?to=${encodeURIComponent(to.id)}`);
      const data = await r.json().catch(() => ({}));
      // Refused: the list is read again and the pick cleared — the team may no longer be in it (/review 2026-11-30).
      if (!r.ok) { setError(data.error ?? W.failed); setBusy(false); if (r.status === 409) { setTo(null); setReads(n => n + 1); } return; }
      const got = data as GiveRead;
      // When money moves the offer starts on "This practice only" (drawing tab 1); otherwise as a swap starts.
      const money = !!got.bill.one && got.bill.one.state !== 'unbilled';
      setCadence(got.weekly && !money ? 'weekly' : 'one');
      setRead({ ...got, to: to.id });
    } catch { setError(W.failed); }
    setBusy(false);
  }

  async function send() {
    if (!to || !read || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: to.id, cadence, note, days: read.weekly?.days, cents: read.cents[cadence] }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error ?? W.failed); setBusy(false);
        if (data.code === 'changed') { setRead(null); setReads(n => n + 1); }
        return;
      }
      onDone(G.sentNotice(to.name));
    } catch { setError(W.failed); setBusy(false); }
  }

  if (read && to && list && read.to === to.id) {
    const bill = read.bill[cadence];
    const money = !!bill && bill.state !== 'unbilled';
    return (
      <QuestionShell open onClose={onClose} onBack={() => { setRead(null); setError(''); }} backLabel={G.teamTitle}
        ariaLabel={G.offerTitle(to.name)} title={G.offerTitle(to.name)} busy={busy} dirty={!!note.trim()} wide levelKey="give-offer"
        footer={<>
          <QuestionCancel className={styles.btnGhost}>{W.cancel}</QuestionCancel>
          <button type="button" className={styles.btnPrimary} onClick={() => void send()} disabled={busy}>{busy ? W.sending : W.send}</button>
        </>}>
        <div className={`${styles.formBody} ${own.questionBody}`}>
          <dl className={t.facts}>
            <dt>{G.youGive}</dt>
            <dd>{tradeWhen(list.give)}<small>{list.give.place}</small></dd>
          </dl>
          <div className={own.choices} role="radiogroup" aria-label={G.offerTitle(to.name)}>
            <label className={own.choice} data-on={cadence === 'one' || undefined}>
              <input type="radio" name="give-cadence" value="one" checked={cadence === 'one'} onChange={() => setCadence('one')} />
              <span><b>{W.cadence.one}</b><small>{tradeDay(list.give.startsAt)}</small></span>
            </label>
            {read.weekly && (
              <label className={own.choice} data-on={cadence === 'weekly' || undefined}>
                <input type="radio" name="give-cadence" value="weekly" checked={cadence === 'weekly'} onChange={() => setCadence('weekly')} />
                <span>
                  <b>{W.cadence.weekly}</b>
                  <small>{G.weeklyHint({ give: list.give.startsAt, days: read.weekly.days })}</small>
                  {W.leftOutLines(read.weekly.leftOut).map(line => <small key={line} className={t.cardHint}>{line}</small>)}
                </span>
              </label>
            )}
          </div>
          {/* Your own bill, never theirs (drawing tab 2, note 3): it changes with the choice above it. */}
          {bill && <BillFacts bill={bill} />}
          <div className={`${styles.field} ${t.noteField}`}>
            <label className={styles.label} htmlFor="give-note">{W.noteLabel(to.name)}</label>
            <textarea id="give-note" className={styles.textarea} maxLength={200} rows={3} value={note} onChange={e => setNote(e.target.value)} />
            <p className={t.noteHint}>{W.noteHint}</p>
          </div>
          <p className={t.lead}>{G.offerLead(to.name, money, read.familiesTold)}</p>
          <QuestionReason className={styles.errorText}>{error}</QuestionReason>
        </div>
      </QuestionShell>
    );
  }

  return (
    <QuestionShell open onClose={onClose} ariaLabel={G.teamTitle} title={G.teamTitle} eyebrow={list?.teamName || undefined} busy={busy} wide
      dirty={!!note.trim()} levelKey="give-teams"
      footer={list ? (
        <>
          <QuestionCancel className={styles.btnGhost}>{W.cancel}</QuestionCancel>
          {list.teams.length > 0 && <button type="button" className={styles.btnSecondary} onClick={() => void next()} disabled={busy || !to}>{W.next}</button>}
        </>
      ) : undefined}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        {!list && !error && <LoadingState inline label={G.loadingTeams} />}
        {list && (
          <>
            <dl className={`${t.facts} ${t.pickFacts}`}>
              <dt>{W.yourPractice}</dt>
              <dd>{tradeWhen(list.give)}<span className={t.factPlace}>{list.give.place}</span></dd>
              <dt>{W.schedule}</dt>
              <dd>{list.scheduleName}</dd>
            </dl>
            {list.teams.length ? (
              <div className={own.choices} role="radiogroup" aria-label={G.teamTitle}>
                {list.teams.map(team => (
                  <label key={team.id} className={own.choice} data-on={to?.id === team.id || undefined}>
                    <input type="radio" name="give-team" value={team.id} checked={to?.id === team.id} onChange={() => pick(team)} />
                    <span><b>{team.name}</b></span>
                  </label>
                ))}
              </div>
            ) : <p className={own.what}>{G.teamNone}</p>}
            <p className={t.caption}>{G.teamCaption(list.cant)}</p>
          </>
        )}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}

/** The taker's offer (drawing tab 4, "The offer"), then Take or Decline asked once more. `onDone` says the sentence after
 *  and has the page read the schedule again; `onClose(true)` too after a refusal (the offer may be gone). */
export function PracticeOfferWindow({ orgSlug, teamId, tradeId, onClose, onDone }: {
  orgSlug: string; teamId: string; tradeId: string; onClose: (refused: boolean) => void; onDone: (text: string) => void;
}) {
  const url = offerUrl(orgSlug, teamId, tradeId);
  const [view, setView] = useState<PracticeOfferView | null>(null);
  const [ask, setAsk] = useState<'accept' | 'decline' | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) { setError(data.error ?? G.gone); setRefused(true); return; }
      setView(data as PracticeOfferView);
    }).catch(() => { if (live) setError(W.failed); });
    return () => { live = false; };
  }, [url]);

  async function answer(kind: 'accept' | 'decline') {
    if (busy || !view) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: kind }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setError(data.error ?? W.failed); setRefused(r.status === 409 && data.code !== 'changed'); setBusy(false); return; }
      onDone(kind === 'accept' ? G.takenNotice(view.fromTeam, view.weekly) : G.declinedNotice(view.fromTeam));
    } catch { setError(W.failed); setBusy(false); }
  }

  const when = view ? (view.weekly ? `${tradeWeekdays(view.first.startsAt)}, ${tradeRange(view.first)}` : tradeWhen(view.first)) : '';
  const billShown = view?.bill && view.bill.state !== 'unbilled' ? view.bill : null;

  if (ask && view) {
    const accept = ask === 'accept';
    const title = accept ? G.takeTitle : G.declineTitle(view.fromTeam);
    return (
      <QuestionShell kind="question" open onClose={() => { if (refused) onClose(true); else { setAsk(null); setError(''); } }} ariaLabel={title} title={title} busy={busy}
        footer={<>
          <QuestionCancel className={styles.btnGhost}>{accept ? W.notYet : W.declineKeep}</QuestionCancel>
          <button type="button" className={accept ? styles.btnPrimary : styles.btnSecondary} onClick={() => void answer(ask)} disabled={busy || refused}>
            {busy ? (accept ? G.taking : W.declining) : (accept ? G.take : W.decline)}
          </button>
        </>}>
        <div className={own.questionBody}>
          {accept ? (
            <>
              <dl className={t.facts}>
                <dt>{G.takeYours}</dt>
                <dd>{G.takeLine(when)}<small>{view.weekly ? `${view.first.place}, ${G.weeks(view.days)}` : view.first.place}</small></dd>
              </dl>
              {/* Repeated because this is the press that bills the team (drawing tab 4, "Asked once more"). */}
              {billShown && <BillFacts bill={billShown} />}
              <p className={own.what}>{G.takeLead(view.fromTeam, view.familiesTold)}</p>
            </>
          ) : <p className={own.what}>{G.declineWhat(view.fromTeam)}</p>}
          <QuestionReason className={styles.errorText}>{error}</QuestionReason>
        </div>
      </QuestionShell>
    );
  }

  const title = view ? G.pageTitle(view.fromTeam) : G.offerPill;
  return (
    <QuestionShell open onClose={() => onClose(refused)} ariaLabel={title} title={title} busy={busy} wide levelKey="practice-offer"
      footer={<QuestionCancel className={styles.btnGhost}>{W.cancel}</QuestionCancel>}>
      <div className={`${styles.formBody} ${own.questionBody}`}>
        {!view && !error && <LoadingState inline label={G.loading} />}
        {view && (
          <>
            <p className={t.offerWhen}><TradePill side="asked" give /> <span>{when}</span></p>
            {/* The offer callout trades already use (tab 4): no plan or attendance doors — it isn't theirs yet. */}
            <div className={t.callout} role="note">
              <p className={t.calloutLine}><b>{G.callout(view.fromTeam, view.weekly)}</b></p>
              {view.note && <p className={t.quote}>{view.note}</p>}
              {billShown && <BillFacts bill={billShown} />}
              <p className={t.calloutSub}>{G.calloutSub(view)}</p>
              <div className={t.calloutActions}>
                <button type="button" className={styles.btnSecondary} onClick={() => setAsk('decline')}>{W.decline}</button>
                <button type="button" className={styles.btnPrimary} onClick={() => setAsk('accept')}>{G.take}</button>
              </div>
            </div>
            <dl className={t.facts}>
              <dt>{W.colField}</dt>
              <dd>{view.first.place}{view.weekly && <small>{G.weeks(view.days)}</small>}</dd>
              <dt>{W.schedule}</dt>
              <dd>{view.scheduleName}</dd>
            </dl>
          </>
        )}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}
