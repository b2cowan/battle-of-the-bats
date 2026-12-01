'use client';
/**
 * COACH TRADES ON A COACH'S SCHEDULE (Club schedules Stage 4, Session 4C; drawing SCHEDULE_COACH_TRADES_DRAWINGS.html,
 * https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4, tabs 2–4 and 6). Built from Hand back's shipped parts (ClubSlotParts:
 * the rare door, the choices, the facts, QuestionShell's form and question kinds).
 *
 *   TradeOfferCallout  — the asked team's practice, under the when line: what is offered, the note (read live from the
 *                        offer — /legal), when it ends, Decline · Accept the trade.
 *   TradeWaiting       — the offering team's practice: the pill and the waiting sentence, over Withdraw the offer (at a
 *                        desk the head of the practice's end; on a phone the end of the body).
 *   TradedLine         — after a trade, the quiet line under the place: "Traded with 13U AA on Nov 28; it was …".
 *   TradeWindow        — "Trade for which time?" (ClubTradePickList; a long list a week at a time, with a Team filter),
 *                        then "Offer {team} this trade?" (this practice only / every week, the note, Send the offer).
 *   TradeAnswerQuestion — Accept · Decline · Withdraw, the portal's question window (a small centred card on a phone). A
 *                        refusal is the window's reason line; the page says the sentence after.
 */
import { useEffect, useState } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from './QuestionShell';
import LoadingState from '@/components/shared/LoadingState';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './ClubSlot.module.css';
import t from './ClubTrade.module.css';
import { PickBar, PickFacts, PickRows } from './ClubTradePickList';
import { TradePill } from './ClubTradePill';
import {
  BILL_WORDS, GIVE_WORDS as G, TRADE_WORDS as W, tradeWhen, unevenCaption, unevenOfferLead,
  type TradeBillLine, type TradeChoiceRow, type TradeMark, type TradeOpenMark, type TradePickView, type TradeWeeklyChoice,
} from '@/lib/club-schedule-trade-words';
import { pickPage, pickTeams, startingCadence } from '@/lib/club-schedule-trade-pick';
import type { TradeCadence } from '@/lib/club-schedule-trade-rules';
import { keepDatesTogether } from '@/lib/utils';

const tradeUrl = (orgSlug: string, teamId: string, eventId: string) => `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/trade`;

/** "Your bill" (Stage 5, drawing tab 3): what an offer does to the reader's own bill — only ever passed for someone with the
 *  team's money access. One row of a facts list the window already has. */
export function BillRow({ bill }: { bill: TradeBillLine }) {
  const detail = BILL_WORDS.detail(bill);
  return (
    <>
      <dt>{BILL_WORDS.label}</dt>
      <dd>{BILL_WORDS.head(bill)}{detail && <small>{detail}</small>}</dd>
    </>
  );
}

/** The same row as a list of its own, where no other facts sit with it. */
export function BillFacts({ bill }: { bill: TradeBillLine }) {
  return <dl className={t.facts}><BillRow bill={bill} /></dl>;
}

/** "This practice only" or "Every week", with the weeks the weekly choice leaves out — the trade's offer and the give's. */
export function CadenceChoices({ name, label, cadence, onPick, oneHint, weekly, give }: {
  name: string; label: string; cadence: TradeCadence; onPick: (c: TradeCadence) => void; oneHint: string;
  /** The give's window: its left-out weeks are said in give words. */
  give?: boolean;
  /** Null: this practice only can go. */
  weekly: { hint: string; leftOut: TradeWeeklyChoice['leftOut'] } | null;
}) {
  return (
    <div className={own.choices} role="radiogroup" aria-label={label}>
      <label className={own.choice} data-on={cadence === 'one' || undefined}>
        <input type="radio" name={name} value="one" checked={cadence === 'one'} onChange={() => onPick('one')} />
        <span><b>{W.cadence.one}</b><small>{oneHint}</small></span>
      </label>
      {weekly && (
        <label className={own.choice} data-on={cadence === 'weekly' || undefined}>
          <input type="radio" name={name} value="weekly" checked={cadence === 'weekly'} onChange={() => onPick('weekly')} />
          <span>
            <b>{W.cadence.weekly}</b>
            <small>{weekly.hint}</small>
            {W.leftOutLines(weekly.leftOut, give).map(line => <small key={line} className={t.cardHint}>{line}</small>)}
          </span>
        </label>
      )}
    </div>
  );
}

/** The offering coach's note to the other team's coaches. */
export function OfferNote({ id, teamName, value, onChange }: { id: string; teamName: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className={`${styles.field} ${t.noteField}`}>
      <label className={styles.label} htmlFor={id}>{W.noteLabel(teamName)}</label>
      <textarea id={id} className={styles.textarea} maxLength={200} rows={3} value={value} onChange={e => onChange(e.target.value)} />
      <p className={t.noteHint}>{W.noteHint}</p>
    </div>
  );
}

export function TradeOfferCallout({ open, onAccept, onDecline }: { open: TradeOpenMark; onAccept: () => void; onDecline: () => void }) {
  return (
    <div className={t.callout} role="note">
      <p className={t.calloutLine}><b>{W.offerCallout(open)}</b></p>
      {open.note && <p className={t.quote}>{open.note}</p>}
      {open.bill && open.bill.state !== 'unbilled' && <BillFacts bill={open.bill} />}
      <p className={t.calloutSub}>{W.calloutSub(open)}</p>
      <div className={t.calloutActions}>
        <button type="button" className={styles.btnSecondary} onClick={onDecline}>{W.decline}</button>
        <button type="button" className={styles.btnPrimary} onClick={onAccept}>{W.accept}</button>
      </div>
    </div>
  );
}

/** Where a waiting hand-back ask says itself, in its shapes (ClubSlot.module.css): at a desk the head of the practice's
 *  end, under its one hairline; on a phone (`inBody`) the end of the sheet's body, over the pinned foot. */
export function TradeWaiting({ open, inBody = false }: { open: TradeOpenMark; inBody?: boolean }) {
  return (
    <div className={`${own.asked}${inBody ? ` ${own.askedInBody}` : ''}`}>
      <TradePill side="offered" give={open.kind === 'give'} />
      <p className={own.askedLine}>{keepDatesTogether(open.kind === 'give'
        ? G.waitingSentence({ ...open, weekly: open.cadence === 'weekly' && open.myDays.length > 1 })
        : W.waitingSentence(open))}</p>
    </div>
  );
}

/** After: "Traded with …", and Stage 5's "Given to 13U AAA on Jan 5." / "From 15U AAA on Jan 5; it was theirs." */
export function TradedLine({ traded }: { traded: NonNullable<TradeMark['traded']> }) {
  const line = traded.kind === 'given' ? G.givenLine(traded.otherTeam, traded.at)
    : traded.kind === 'taken' ? G.takenLine(traded.otherTeam, traded.at)
    : W.tradedLine(traded);
  return <p className={t.traded}>{line}</p>;
}

/** "Trade for which time?", then "Offer {team} this trade?" — one window, its second view behind a back arrow. */
export function TradeWindow({ orgSlug, teamId, eventId, onClose, onDone }: {
  orgSlug: string; teamId: string; eventId: string;
  /** `refused`: something was refused while it was open, so the page reads the practice again. */
  onClose: (refused: boolean) => void;
  /** Sent: the sentence the page says once. */
  onDone: (text: string) => void;
}) {
  const url = tradeUrl(orgSlug, teamId, eventId);
  const [view, setView] = useState<TradePickView | null>(null);
  /** The chosen time, as it was when picked: its team stays known if a later read of the list no longer has it. */
  const [picked, setPicked] = useState<TradeChoiceRow | null>(null);
  /** The second view, once the chosen time's two choices are read. It shows only while that time is the chosen one. */
  const [offer, setOffer] = useState<{ eventId: string; weekly: TradeWeeklyChoice | null; kind: 'like' | 'uneven'; billed: boolean;
    /** Stage 5: this team's own bill for each choice (null: nothing moves), and the amount each moves (sent with the offer). */
    bill: Record<TradeCadence, TradeBillLine | null>; cents: Record<TradeCadence, number> } | null>(null);
  const [cadence, setCadence] = useState<TradeCadence>('one');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  /** A long list's week (its Monday; null: the week of the coach's practice) and its team ('' = all). Held here so the
   *  offer's back arrow returns to them. */
  const [week, setWeek] = useState<string | null>(null);
  const [team, setTeam] = useState('');
  /** Counted up to read the list again: after a refusal, what it shows may no longer hold. */
  const [reads, setReads] = useState(0);
  const readAgain = () => setReads(n => n + 1);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(url).then(async r => {
      const data = await r.json().catch(() => ({}));
      if (!live) return;
      if (!r.ok) {
        setError(data.error ?? W.failed);
        if (r.status === 409) setRefused(true);
        // Refused (not a failure on the way): the list on screen is no longer on offer.
        if (r.status < 500) setView(null);
        return;
      }
      setView(data as TradePickView);
    }).catch(() => { if (live) setError(W.failed); });
    return () => { live = false; };
  }, [url, reads]);

  const choice = view?.rows.find(r => r.eventId === picked?.eventId) ?? null;

  /** Not while the chosen time's choices are being read (the second view would pair one time with another's weeks). A
   *  note was written to the team picked before it, and its coaches see it: another team's time starts it empty. */
  function pick(eventId: string) {
    const row = view?.rows.find(r => r.eventId === eventId);
    if (busy || !row) return;
    if (picked && picked.teamName !== row.teamName) setNote('');
    setPicked(row);
  }

  async function next() {
    if (!choice || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(`${url}?take=${encodeURIComponent(choice.eventId)}`);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error ?? W.failed); setBusy(false);
        if (r.status === 409) { setRefused(true); readAgain(); }
        return;
      }
      const read = data as { weekly: TradeWeeklyChoice | null; kind: 'like' | 'uneven'; billed: boolean; bill: Record<TradeCadence, TradeBillLine | null>; cents: Record<TradeCadence, number> };
      // A swap starts on "Every week", as it ships; an offer that moves money on "This practice only".
      const cents = read.cents ?? { one: 0, weekly: 0 };
      setCadence(startingCadence(!!read.weekly, cents));
      setOffer({ eventId: choice.eventId, weekly: read.weekly, kind: read.kind ?? 'like', billed: !!read.billed,
        bill: read.bill ?? { one: null, weekly: null }, cents });
    } catch { setError(W.failed); }
    setBusy(false);
  }

  async function send() {
    if (!choice || busy) return;
    setBusy(true); setError('');
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ take: choice.eventId, cadence, note, days: offer?.weekly?.days, cents: offer?.cents[cadence] }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error ?? W.failed); setBusy(false);
        if (r.status === 409) setRefused(true);
        // The weeks shown no longer hold: back to the times, read again, so Next reads the weeks again too.
        if (data.code === 'changed') { setOffer(null); readAgain(); }
        return;
      }
      onDone(W.sentNotice(choice.teamName));
    } catch {
      setError(W.failed);
      setBusy(false);
    }
  }

  if (offer && choice && view && offer.eventId === choice.eventId) {
    const { weekly } = offer;
    const bill = offer.bill[cadence];
    const money = offer.cents[cadence] !== 0;
    const differs = choice.differs && choice.differs !== BILL_WORDS.same ? choice.differs : null;
    return (
      // Back from a refused offer reads the times again, as the refusal may be about one of them.
      <QuestionShell open onClose={() => onClose(refused)} onBack={() => { setOffer(null); setError(''); if (error) readAgain(); }} backLabel={W.pickTitle}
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
            <dd>{tradeWhen(choice)}<small>{differs ? `${choice.place}, ${differs.charAt(0).toLowerCase()}${differs.slice(1)}` : choice.place}</small></dd>
          </dl>
          <CadenceChoices name="trade-cadence" label={W.offerTitle(choice.teamName)} cadence={cadence} onPick={setCadence}
            oneHint={W.oneHint(view.give.startsAt, choice.startsAt)}
            weekly={weekly && { hint: W.weeklyHint({ give: view.give.startsAt, take: choice.startsAt, teamName: choice.teamName, days: weekly.days }), leftOut: weekly.leftOut }} />
          {/* Stage 5 (tab 6): this team's own bill, changing with the choice above it. Never the other team's. */}
          {bill && bill.state !== 'unbilled' && <BillFacts bill={bill} />}
          <OfferNote id="trade-note" teamName={choice.teamName} value={note} onChange={setNote} />
          <p className={t.lead}>{offer.kind === 'uneven' ? unevenOfferLead(choice.teamName, money, offer.billed, cadence === 'weekly' && !!weekly) : W.offerLead(choice.teamName)}</p>
          <QuestionReason className={styles.errorText}>{error}</QuestionReason>
        </div>
      </QuestionShell>
    );
  }

  const page = view ? pickPage(view.rows, view.give.startsAt, week, team) : null;
  // The foot names the chosen time only while its row isn't listed: otherwise the lit row already says it.
  const unseen = choice && page && !page.rows.some(r => r.eventId === choice.eventId) ? choice : null;

  return (
    <QuestionShell open onClose={() => onClose(refused)} ariaLabel={W.pickTitle} title={W.pickTitle} eyebrow={view?.teamName || undefined} busy={busy} wide
      // A note typed on the offer is still held here: closing asks first.
      dirty={!!note.trim()}
      // A new week or team is a new level of the window, so its list starts at the top.
      levelKey={`pick:${week ?? ''}:${team}`}
      // A long list holds one height, so the window never resizes as weeks and teams change.
      steady={!!page?.long}
      pinned={view && page?.long ? (
        <>
          <PickFacts view={view} />
          {/* The bar sits outside the body, so it clears a refusal itself: the reason was about the list before. */}
          <PickBar page={page} teams={pickTeams(view.rows)} team={team}
            onWeek={w => { setWeek(w); setError(''); }} onTeam={name => { setTeam(name); setError(''); }} />
        </>
      ) : undefined}
      footerStart={unseen ? <span>{W.chosen}: <b>{unseen.teamName}</b> {W.chosenWhen(tradeWhen(unseen))}</span> : undefined}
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
        {view && page && (
          <>
            {!page.long && <PickFacts view={view} />}
            {view.rows.length
              ? <PickRows page={page} picked={picked?.eventId ?? null} onPick={pick} column={view.column ?? null} />
              : <p className={own.what}>{W.pickNone}</p>}
            <p className={t.caption}>{view.uneven ? unevenCaption(view.teamName, view.column, view.others, view.billed) : W.pickCaption(view.teamName, view.billed, view.others)}</p>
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
            {/* Stage 5 (tab 6, "asked once more"): repeated here because this is the press that bills the team. */}
            {open.bill && open.bill.state !== 'unbilled' && <BillFacts bill={open.bill} />}
            <p className={own.what}>{W.acceptLead(open, familiesTold)}</p>
          </>
        ) : <p className={own.what}>{kind === 'decline' ? W.declineWhat(open.otherTeam) : W.withdrawWhat(open.otherTeam)}</p>}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
  );
}
