'use client';
/**
 * A CAMP PAGE'S SIGN-UPS HALF (Board Ready Stage 7 Session 3, second half; drawing tab 2; C3, C8, C19). Where a banquet has Who's
 * coming, a camp has this: the band (Spots taken · To review · Waitlist), "4 sign-ups to review" with its Review door, the
 * Sessions card with each session's "24 of 24 · 3 on the waitlist" and its Sign-ups door, Cancel this session / Put it back, and
 * the facts line ("You approve each child · offers last 3 days · sign up by Fri, Jun 25"). The list itself is Events › Sign-ups.
 * Read by the page (`useCampSignups`), so the camp's Cancel question counts the same families.
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import MoneySummaryBand from '@/components/coaches/MoneySummaryBand';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowList, ClubSection, RepChip, RowAction, repKit } from '../RepKit';
import { campSpan, sessionPriceAdmin, sessionWhenLine, sortSessions, type CampFacts } from '@/lib/club-event-camp';
import { CAMP_WORDS as CW } from '@/lib/club-event-camp-words';
import { EVENTS_WORDS as EW } from '@/lib/club-events-words';
import { CAMP_LIVE, CAMP_SIGNUP_WORDS as W, campWaitingCount, type CampAdminRow, type CampSignupsRead } from '@/lib/club-camp-signup';
import { useClubBrief } from '../ClubBriefProvider';
import { campCollected, campRemindOpen } from '@/lib/club-camp-money';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { money } from '@/lib/club-event-price';
import { sendCampReminder, sendSessionCancel, useCampReminder } from './campApi';
import ev from './Events.module.css';
import css from './CampSignups.module.css';

/** The families a notice about these sessions would reach: each sign-up with a child still in one. */
export function campFamilies(rows: readonly CampAdminRow[], sessionId?: string): number {
  return new Set(rows.filter(r => CAMP_LIVE.includes(r.state) && (!sessionId || r.sessionId === sessionId)).map(r => r.signup.id)).size;
}

export default function CampSignupsHalf({ slug, eventId, facts, read, questions, cancelled, onChanged, onSaid }: {
  slug: string; eventId: string; facts: CampFacts; read: CampSignupsRead | null; cancelled: boolean;
  /** The camp form's own questions (names only), for the Questions line and its Edit door. */
  questions: readonly { label: string; health: boolean }[];
  onChanged: () => void; onSaid: (tone: 'good' | 'bad', text: string) => void;
}) {
  const P = W.page;
  const [asking, setAsking] = useState<{ id: string; name: string; cancel: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reminding, setReminding] = useState(false);
  const camp = read?.camps.find(c => c.id === eventId) ?? null;
  // C21 (Session 5 second half): from 7 days before the rest-due day, "5 families still owe the rest" and Send a reminder.
  const restDueOn = facts.settings.restDueOn;
  // Asked of the server only inside the window (the same rule it checks), so a camp page outside it makes no extra read.
  const remindWindow = !!camp && !!read && campRemindOpen({ restDueOn, firstDay: campSpan(facts.sessions)?.first ?? null, cancelled }, read.today);
  const reminder = useCampReminder(slug, eventId, remindWindow);
  const rows = (read?.rows ?? []).filter(r => r.eventId === eventId);
  // A press here changes what the sidebar's Events row counts (every camp), so the brief reads again.
  const { reload: reloadBrief } = useClubBrief();
  const waitingHere = read && camp ? campWaitingCount([camp], rows) : null;
  const was = useRef<number | null>(null);
  useEffect(() => {
    if (waitingHere == null) return;
    if (was.current != null && was.current !== waitingHere) reloadBrief();
    was.current = waitingHere;
  }, [waitingHere, reloadBrief]);
  const base = `/${slug}/admin/events/sign-ups?camp=${eventId}`;

  // No read yet (or camps held): the Sessions card as Session 2 drew it.
  if (!camp) {
    return (
      <ClubSection title={CW.sessions}>
        <ClubRowList inset label={CW.sessions}>
          {sortSessions(facts.sessions).map(x => (
            <ClubRow key={x.id} title={x.name}
              caption={<><span className={ev.rowLine}>{sessionWhenLine(x)}</span><span className={ev.rowLine}>{sessionPriceAdmin(x, facts.settings, facts.sessions)}</span></>}
              trail={CW.spots(x.spots)} />
          ))}
        </ClubRowList>
      </ClubSection>
    );
  }

  const live = camp.sessions.filter(s => !s.cancelled);
  const taken = live.reduce((n, s) => n + s.held, 0);
  const spots = live.reduce((n, s) => n + s.spots, 0);
  const full = live.filter(s => s.held >= s.spots);
  const toReview = rows.filter(r => r.state === 'review').length;
  const waiting = live.reduce((n, s) => n + s.waiting, 0);
  const waitingIn = live.filter(s => s.waiting > 0);
  const factOf = new Map(facts.sessions.map(s => [s.id, s]));
  // Session 4 (drawing tab 2): what came in and is kept, and what accepted children still owe. A free camp has no money tile.
  const priced = rows.some(r => r.money) || facts.sessions.some(s => (s.priceCents ?? 0) > 0);
  const got = campCollected(rows);
  const asks = new Set(rows.filter(r => r.money?.asks).map(r => r.signup.id)).size;

  async function remind() {
    if (busy) return;
    setBusy(true); setError(null);
    const r = await sendCampReminder(slug, eventId);
    setBusy(false);
    // A refusal (another person's reminder went today, the window closed) re-reads the line, so the button follows the facts.
    if (!r.ok) { setError(r.error); void reminder.reload(); return; }
    setReminding(false);
    onSaid(r.failed ? 'bad' : 'good', MW.list.remindSent(r.sent, r.failed));
    void reminder.reload();
  }

  async function go() {
    if (!asking || busy) return;
    setBusy(true); setError(null);
    const r = await sendSessionCancel(slug, eventId, asking.id, asking.cancel);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    setAsking(null);
    const sent = r.notices.sent + r.notices.failed > 0 ? ` ${EW.page.sentTo(r.notices.sent, r.notices.failed)}` : '';
    onSaid(r.notices.failed ? 'bad' : 'good', `${W.list.saved}${sent}`);
    onChanged();
  }

  return (
    <>
      <MoneySummaryBand
        ariaLabel={P.signups}
        tiles={[
          { key: 'spots', label: P.spotsTaken, figure: P.spotsTakenValue(taken, spots), caption: full.map(s => P.full(s.name)).join(', ') },
          { key: 'review', label: P.toReview, figure: toReview },
          { key: 'waitlist', label: P.waitlist, figure: waiting, caption: waitingIn.map(s => s.name).join(', ') },
          ...(priced ? [{ key: 'collected', label: MW.list.collected, figure: money(got.collectedCents), caption: got.owedCents > 0 ? MW.list.stillOwed(got.owedCents) : '' }] : []),
        ]}
      />
      {toReview > 0 && (
        <Callout tone="warn" role="status" action={<Link className="btn btn-outline" href={`${base}&view=review`}>{P.review}</Link>}>
          <b>{P.reviewHead(toReview)}</b>
          <span className={repKit.calloutSub}>{P.reviewBody}</span>
        </Callout>
      )}
      {asks > 0 && (
        <Callout tone="warn" role="status" action={<Link className="btn btn-outline" href={`${base}&view=accepted`}>{MW.list.open}</Link>}>
          <b>{MW.list.askHead(asks)}</b>
          <span className={repKit.calloutSub}>{MW.list.askBody}</span>
        </Callout>
      )}
      {restDueOn && remindWindow && reminder.read?.open && reminder.read.families > 0 && (
        <Callout tone="warn" role="status"
          action={reminder.read.lastOn === read!.today ? undefined
            : <button type="button" className="btn btn-outline" onClick={() => { setError(null); setReminding(true); }}>{MW.list.remind}</button>}>
          <b>{MW.list.remindHead(reminder.read.families)}</b>
          <span className={repKit.calloutSub}>
            {MW.list.remindBody(restDueOn, read!.today)}
            {reminder.read.lastOn && ` ${MW.list.remindLast(reminder.read.lastOn, read!.today)}`}
          </span>
        </Callout>
      )}
      <ClubSection title={CW.sessions}>
        <ClubRowList inset label={CW.sessions}>
          {camp.sessions.map(s => {
            const f = factOf.get(s.id);
            return (
              <ClubRow key={s.id} title={s.name}
                caption={(
                  <>
                    <span className={ev.rowLine}>{f ? sessionWhenLine(f) : s.when}</span>
                    {f && <span className={ev.rowLine}>{sessionPriceAdmin(f, facts.settings, facts.sessions)}</span>}
                  </>
                )}
                trail={s.cancelled ? <RepChip tone="bad">{P.cancelledPill}</RepChip> : <RepChip>{P.sessionTaken(s.held, s.spots, s.waiting)}</RepChip>}
                // The worded doors sit beside the row, and on a phone on a line of their own (the row kit's actions), so a
                // session's line never spills at 361 (check:layout, 2026-12-19).
                actions={(
                  <>
                    <Link className="btn btn-outline" href={`${base}&session=${s.id}&view=${s.held || s.waiting ? 'accepted' : 'review'}`}>{P.signups}</Link>
                    {!cancelled && !s.started && (
                      <RowAction quiet onClick={() => { setError(null); setAsking({ id: s.id, name: s.name, cancel: !s.cancelled }); }}>
                        {s.cancelled ? P.putBack : P.cancelSession}
                      </RowAction>
                    )}
                  </>
                )} />
            );
          })}
        </ClubRowList>
        <p className={css.factLine}>
          <b>{P.factSignups}</b>{' '}
          {camp.signupsOn ? P.factLine(camp.autoAccept, camp.offerDays, camp.closesOn) : P.signupsOff}
        </p>
        {/* The door to the camp form's questions page (its questions, file questions and documents): a camp has no event
            Sign-up card, so without this line the camp window's "You add your own questions on the camp’s page" led nowhere. */}
        <p className={css.factLine}>
          <b>{EW.signupCard.questions}</b>{' '}
          {questions.length === 0 ? EW.signupCard.none : questions.map(q => (q.health ? `${q.label} (${EW.signupCard.health})` : q.label)).join(', ')}{' '}
          <Link className={ev.factDoor} href={`/${slug}/admin/events/${eventId}/questions`} aria-label={EW.signupCard.editQuestions}>{EW.signupCard.edit}</Link>
        </p>
      </ClubSection>
      {reminding && reminder.read && (
        <KitDialog kind="question" busy={busy} onClose={() => { setReminding(false); setError(null); }} title={MW.list.remindTitle}
          footer={(
            <>
              <DialogCancel />
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void remind()}>{MW.list.remind}</button>
            </>
          )}>
          <p className={ev.askBody}>{MW.list.remindAsk(reminder.read.families)}</p>
          {error && <p className={ev.fieldError} role="alert">{error}</p>}
        </KitDialog>
      )}
      {asking && (() => {
        const n = campFamilies(rows, asking.id);
        return (
          <KitDialog kind="question" busy={busy} onClose={() => { setAsking(null); setError(null); }}
            title={asking.cancel ? P.cancelTitle(asking.name) : P.putBackTitle(asking.name)}
            footer={(
              <>
                <DialogCancel>{EW.page.keep}</DialogCancel>
                <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{asking.cancel ? P.cancelSession : P.putBack}</button>
              </>
            )}>
            <p className={ev.askBody}>{asking.cancel ? P.cancelBody(n, rows.filter(r => r.sessionId === asking.id).reduce((t, r) => t + (r.money?.heldCents ?? 0), 0)) : P.putBackBody(n)}</p>
            {error && <p className={ev.fieldError} role="alert">{error}</p>}
          </KitDialog>
        );
      })()}
    </>
  );
}
