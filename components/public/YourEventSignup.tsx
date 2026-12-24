'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import kit from './ClubKit.module.css';
import ClubEventSignupForm, { type PersonDraft } from './ClubEventSignupForm';
import TryoutQuestionsLine from './TryoutQuestionsLine';
import { COPY_CLUB_EMAIL } from './ClubContactCard';
import { ClubPrivacyLink, type AnswerDraft } from '@/components/league/SignupFormFields';
import { EVENT_SIGNUP_WORDS as SW, answerDisplay, answerKey } from '@/lib/club-event-signup';
import { joinWithAnd } from '@/lib/utils';
import { PUBLIC_EVENT_WORDS } from '@/lib/club-event-public';
import { YOUR_SIGNUP_FORM_WORDS as YS } from '@/lib/club-form-family-words';
import { onceQuestions, perChildQuestions, type SignupQuestion } from '@/lib/club-form-signup';
import type { MySignup } from '@/lib/club-event-signup-server';
import css from './ClubEventSignup.module.css';
import { PAID_WORDS as PW, keptFixedRefundLine, linePromisesMoveRefund } from '@/lib/club-event-paid-words';
import { MOVE_WORDS as MV } from '@/lib/club-event-move-words';
import { REFUND_WORDS as RW, WITHDRAW_WORDS as WD, questionsOnPage } from '@/lib/club-event-refund-words';
import reg from '@/components/league/register.module.css';
import {
  askedNames, everyoneTicked, partLines, tickedNames, toggleEveryone, toggleOne, withdrawDoorShows, withdrawTicks,
} from '@/lib/club-event-withdraw-family';
import { heldUntilDay, holdDay } from '@/lib/club-event-price';
import { formatRecordDay, formatShortWeekdayDate, orgDayKey } from '@/lib/timezone';

/**
 * YOUR SIGN-UP (Board Ready Stage 5 Part 3 Session 3; ruling 5; drawing tab 6). First names only, ever. Each person's card with
 * Coming or Not coming and their answers; Change your answers while the sign-up is open; Can't come anymore until the event
 * starts, which asks once in place and ends the whole sign-up at once. A cancelled event and an event that has started read as
 * they are, without the doors. The club taking it off the list leaves only that sentence and the club's contact.
 * Part 4 Session 4A (drawing tab 5; /legal MUST 8): a payment the bank or card company took back reads "Payment taken back" and
 * the sign-up stays as it is; a sign-up whose money went back reads "Refunded" (or where the refund is) and never invites a new
 * payment, a receipt or a card's last four.
 * Part 4 Session 4B (drawing tab 2; /legal 4B M2.1, M3, S2; /accounting SHOULD 8): a paid sign-up gets Ask to withdraw in place of
 * "contact the club" (one open request at a time; no box to write in), the receipt link, the part refunds and what stands, the
 * club's no with the contact, and after the event starts the contact alone.
 */
export default function YourEventSignup(p: {
  clubName: string; eventName: string; whenShort: string; contactEmail: string | null;
  mine: MySignup; questions: SignupQuestion[]; stamp: string;
  /** Change your answers is offered (the sign-up is open). */
  canChange: boolean;
  /** Can't come anymore is offered (before the event starts, or through an all-day event's first day; never once cancelled). */
  canEnd: boolean;
  cancelled: boolean;
  /** The sign-up page, while it takes sign-ups (Sign up again); null otherwise. */
  signUpHref: string | null;
  eventHref: string;
  apiUrl: string;
  /** 3B question 5 (ruled A): the club's privacy policy, at the page's foot when the club has one (the form's own line). */
  privacyHref: string | null;
  /** Session 4B: paid events are open (Ask to withdraw, the receipt link and what goes with them show only then). */
  withdrawOpen: boolean;
  /** The sign-up's refund policy and its fixed line, as the payment record froze them (null for a free or unpaid sign-up). */
  refundPolicy: string | null;
  refundFixedLine: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'view' | 'change' | 'ask' | 'withdraw'>('view');
  const [ticked, setTicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const m = p.mine;
  const perPerson = perChildQuestions(p);
  const once = onceQuestions(p);
  // An answer naming a choice the club has since removed still reads, marked (walk §599's call, ruled A).
  const answerShown = (q: SignupQuestion, key: string) => m.removedChoices[key]?.words ?? answerDisplay(q, m.answers[key]);
  const back = <Link href={p.eventHref} className={css.back}>← {SW.form.back(p.eventName)}</Link>;
  // Session 4B Session 2 (tab 2; /legal 4B S9): a paid sign-up's page says the event moved, and that its end time changed.
  const moveShown = p.withdrawOpen && !!m.money;
  const head = (
    <>
      {back}
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{SW.mine.title}</h1>
        <p className={css.meta}>{p.eventName}<br />{p.whenShort}
          {moveShown && m.movedFrom && <> <strong>{MV.mine.movedFrom(formatShortWeekdayDate(m.movedFrom))}</strong></>}
          {moveShown && m.endTimeChanged && <><br />{MV.mine.endTimeChanged}</>}
        </p>
      </div>
    </>
  );

  if (m.state === 'taken_off') {
    return (
      <>
        {head}
        <p className={`${kit.list} ${css.state}`} role="status">{SW.mine.takenOff(p.clubName)}</p>
        <TryoutQuestionsLine email={p.contactEmail} lead="Questions? Email the club at" copyLabel={COPY_CLUB_EMAIL} />
      </>
    );
  }

  const coming = m.state === 'coming';
  const names = joinWithAnd(m.people.filter(x => x.coming && !x.withdrawn).map(x => x.firstName));
  // Part 4 (drawing tab 5, ruling 6): a paid sign-up changes answers only, and doesn't end here (Ask to withdraw is Session 4).
  // Session 3: a debit still clearing is money on its way — answers only, and no Can't come anymore, as paid.
  const paid = m.money?.state === 'paid' || m.money?.state === 'clearing';
  const canEnd = p.canEnd && !paid;
  const heldDay = m.money ? formatShortWeekdayDate(heldUntilDay(m.money.heldUntil)) : '';
  // A hold the club releases by hand has no day (mig 644).
  const heldDayOrNull = m.money && holdDay(m.money.heldUntil) === null ? null : heldDay;
  const online = m.money?.rail ?? null;
  // Session 4A: a payment taken back (and not paid again), and the club's refund of the whole payment, as the family reads them.
  const takenBack = coming && m.money?.state === 'paid' && !!m.money.reversedAt && !m.money.receivedAgainAt;
  const refund = m.money?.refund && m.money.refund.whole && m.money.refund.status !== 'waiting' ? m.money.refund : null;
  const paidOnline = !!online && !m.money?.receivedAgainAt;
  // Session 4B: Ask to withdraw. The latest request, who it named, what stands after each part refund, and whether the door shows.
  const request = m.money?.request ?? null;
  const requestOpen = request?.state === 'open';
  const ticks = withdrawTicks(m.people);
  const doorShows = withdrawDoorShows({
    open: p.withdrawOpen, coming, canEnd: p.canEnd && !p.cancelled, moneyState: m.money?.state, takenBack, requestOpen, tickable: ticks.length,
  });
  const lines = m.money ? partLines(m.money.parts, m.money.chargeCents, m.money.leftCents) : [];
  const paidCardShown = coming && !refund && m.money?.state === 'paid';
  // Session 2 (/legal 4B M2): the club moved the event since this was paid, so a no from before is behind it. Mig 648 ("A move is the
  // club's choice"): the club refunds only when a move promised it (ticked, or this payment read the old "cancels or moves" line).
  const movedAt = m.money?.movedAt ?? m.money?.movePromisedAt ?? null;
  const promised = !!m.money?.movePromisedAt;
  const saidNo = request?.state === 'declined' && request.answeredAt && !(movedAt && request.answeredAt < movedAt)
    ? WD.mine.saidNo(p.clubName, formatShortWeekdayDate(orgDayKey(request.answeredAt)), p.contactEmail) : null; /* tz-default: Stage 4, the club's request card shows this same day */
  // After the event starts the door is gone, and the money card says whom to write to (/legal S2).
  const afterStart = p.withdrawOpen && paidCardShown && !takenBack && !p.canEnd && !p.cancelled;
  const partCard = lines.map((l, i) => (
    <p key={i} className={css.small}>{l.kind === 'refunded'
      ? WD.mine.refunded(l.amountCents, formatRecordDay(l.day), l.standsCents) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */
      : l.kind === 'pending' ? WD.mine.refundOnItsWay(l.amountCents) : WD.mine.refundByHand(l.amountCents, p.clubName)}</p>
  ));

  const end = async () => {
    setBusy(true); setError('');
    try {
      const res = await fetch(p.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'cant_come' }) });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setError(data.error ?? SW.form.failed); return; }
      setMode('view');
      router.refresh();
    } catch {
      setError(SW.form.failed);
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    if (!ticked.length) { setError(WD.mine.pick); return; }
    setBusy(true); setError('');
    try {
      const res = await fetch(p.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'withdraw', people: ticked }) });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setError(data.error ?? SW.form.failed); return; }
      setMode('view'); setTicked([]);
      router.refresh();
    } catch {
      setError(SW.form.failed);
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'change' && coming) {
    const initialPeople: PersonDraft[] = m.people.filter(x => x.coming).map(x => ({
      key: x.position, position: x.position, firstName: x.firstName, lastName: '', child: x.child, coming: true,
    }));
    const initialAnswers: Record<string, AnswerDraft> = {};
    // A hidden health answer starts blank: it is kept unless the family types a new one or clears it.
    for (const [k, a] of Object.entries(m.answers)) if (!a.hidden) initialAnswers[k] = { ...a };
    return (
      <>
        {head}
        <ClubEventSignupForm mode="change" clubName={p.clubName} questions={p.questions} stamp={p.stamp}
          postUrl={p.apiUrl} privacyHref={null} spotsLeft={null} initialPeople={initialPeople} initialAnswers={initialAnswers}
          keptKeys={Object.keys(m.answers).filter(k => m.answers[k].hidden)}
          removedChoices={m.removedChoices} peopleFixed={paid}
          onDone={() => { setMode('view'); setNote(SW.mine.saved); router.refresh(); }} />
        <button type="button" className={`${kit.btn} ${kit.btnSecondary}`} onClick={() => setMode('view')}>{YS.cancel}</button>
      </>
    );
  }

  return (
    <>
      {head}
      {p.cancelled && <p className={`${kit.list} ${kit.edge} ${css.state}`} role="status">{PUBLIC_EVENT_WORDS.cancelled(p.clubName)}</p>}
      {m.state === 'released'
        ? <p className={`${kit.list} ${css.state}`} role="status">{online === 'bank_debit'
          ? PW.online.mine.failed(p.clubName, formatRecordDay(m.money?.releasedAt ?? m.money?.heldUntil ?? new Date().toISOString()) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */)
          : PW.mine.released(p.clubName, heldDay)}</p>
        : !coming && m.state !== 'ended' && <p className={`${kit.list} ${css.state}`} role="status">{SW.mine.ended(p.clubName)}</p>}
      {coming && m.money?.state === 'held' && !online && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{PW.mine.heldUntil(heldDayOrNull, m.money.totalCents)}</p>
          <p className={css.small}>{m.money.howToPay}</p>
        </div>
      )}
      {coming && m.money?.state === 'clearing' && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{PW.online.mine.clearingHeld}</p>
          <p className={css.small}>{PW.online.mine.clearing(m.money.chargeCents, formatRecordDay(m.money.startedAt) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */)}</p>
        </div>
      )}
      {refund && m.money && (
        <div className={`${kit.card} ${css.person}`}>
          {refund.status !== 'by_hand' && <p className={css.personName}>{refund.status === 'succeeded' ? RW.mine.refundedTitle
            : refund.waitsForDispute ? RW.club.pills.waitsForDispute : RW.club.pills.onItsWay}</p>}
          <p className={refund.status === 'by_hand' ? css.personName : css.small}>{refund.status === 'succeeded' ? RW.mine.refunded(refund.amountCents, refund.rail, p.clubName)
            : refund.status === 'pending' && refund.waitsForDispute ? RW.mine.waitsForDispute(refund.amountCents, refund.rail ?? 'card', p.clubName)
            : refund.status === 'pending' ? RW.mine.onItsWay(refund.amountCents, refund.rail ?? 'card')
              : RW.mine.byHand(refund.amountCents, p.clubName)}</p>
        </div>
      )}
      {coming && !refund && m.money?.state === 'paid' && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{takenBack ? RW.mine.takenBackTitle(online ?? 'card') : PW.mine.paid}</p>
          {takenBack && online
            ? <p className={css.small}>{RW.mine.takenBack(m.money.chargeCents, formatRecordDay(m.money.reversedAt!) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */, p.clubName, online)}</p>
            : m.money.paidOn && <p className={css.small}>{paidOnline
              ? PW.online.mine.paid(m.money.chargeCents, online!, formatRecordDay(m.money.paidOn) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */)
              : PW.mine.paidOn(m.money.totalCents, formatRecordDay(m.money.paidOn) /* tz-default: 2D2, a money day the receipt and emails also state (moves with Stage 3) */)}</p>}
          {partCard}
          {saidNo && <p className={css.small}>{saidNo}</p>}
          {afterStart && !saidNo && p.contactEmail && <p className={css.small}>{questionsOnPage(p.contactEmail)}</p>}
          {p.withdrawOpen && m.money.paidOn && <a className={css.linkDoor} href={`${p.apiUrl}/receipt`}>{WD.mine.receipt}</a>}
        </div>
      )}
      {!paidCardShown && partCard.length > 0 && <div className={`${kit.card} ${css.person}`}>{partCard}</div>}
      {requestOpen && request && (
        <div className={`${kit.card} ${css.person} ${css.asked}`} role="status">
          <p className={css.personName}>{WD.mine.askedTitle(askedNames(m.people, request.people), request.everyone)}</p>
          <p className={css.small}>{(request.kind === 'moved' && promised ? WD.mine.askedMoved : WD.mine.asked)(formatShortWeekdayDate(orgDayKey(request.askedAt)) /* tz-default: Stage 4, the club's request card shows this same day */, p.clubName)}</p>
        </div>
      )}
      <p className={css.small}>{SW.mine.reference(m.ref)}</p>
      {note && <p className={css.small} role="status">{note}</p>}
      <div className={css.people}>
        {m.people.map(x => (
          <div key={x.position} className={`${kit.card} ${css.person}`}>
            <div className={css.personHead}>
              <p className={css.personName}>{x.firstName}</p>
              {(() => {
                const asked = requestOpen && !!request && request.people.includes(x.id) && x.coming && coming && !x.withdrawn;
                return (
                  <span className={`${kit.chip} ${asked ? kit.chipWarn : x.coming && coming && !x.withdrawn ? kit.chipOk : kit.chipNeutral}`}>
                    {x.withdrawn ? WD.mine.withdrawn : asked ? WD.mine.askedChip : x.coming && coming ? SW.mine.coming : SW.mine.notComing}
                  </span>
                );
              })()}
            </div>
            {x.coming && coming && !x.withdrawn && (
              <dl className={css.facts}>
                <dt>{SW.form.adultOrChild}</dt><dd>{x.child ? SW.form.child : SW.form.adult}</dd>
                {perPerson.map(q => {
                  const shown = answerShown(q, answerKey(x.position, q.id));
                  return shown ? <Fragment key={q.id}><dt>{q.label}</dt><dd>{shown}</dd></Fragment> : null;
                })}
              </dl>
            )}
          </div>
        ))}
        {coming && once.some(q => answerShown(q, answerKey(null, q.id))) && (
          <div className={`${kit.card} ${css.person}`}>
            <p className={css.personName}>{SW.mine.onceTitle}</p>
            <dl className={css.facts}>
              {once.map(q => {
                const shown = answerShown(q, answerKey(null, q.id));
                return shown ? <Fragment key={q.id}><dt>{q.label}</dt><dd>{shown}</dd></Fragment> : null;
              })}
            </dl>
          </div>
        )}
      </div>

      {mode === 'ask' ? (
        <div className={`${kit.card} ${css.ask}`} role="group" aria-labelledby="cant-come-ask">
          <p id="cant-come-ask" className={css.askTitle}>{SW.mine.askTitle(names)}</p>
          <p className={css.small}>{SW.mine.askBody(p.clubName)}</p>
          {error && <p className={css.boxLine} role="alert">{error}</p>}
          <div className={css.doors}>
            <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnPhoneFull}`} disabled={busy} onClick={() => setMode('view')}>{SW.mine.keep}</button>
            <button type="button" className={`${kit.btn} ${kit.btnPrimary} ${kit.btnPhoneFull}`} disabled={busy} onClick={() => void end()}>{SW.mine.takeOff}</button>
          </div>
        </div>
      ) : mode === 'withdraw' && doorShows ? (
        <div className={`${kit.card} ${css.ask}`} role="group" aria-labelledby="withdraw-ask">
          <p id="withdraw-ask" className={css.askTitle}>{WD.mine.who}</p>
          <label className={reg.choiceRow}>
            <input type="checkbox" checked={everyoneTicked(ticks, ticked)} disabled={busy} onChange={() => setTicked(toggleEveryone(ticks, ticked))} />
            {WD.mine.everyone}
          </label>
          {ticks.map(x => (
            <label key={x.id} className={reg.choiceRow}>
              <input type="checkbox" checked={ticked.includes(x.id)} disabled={busy} onChange={() => setTicked(toggleOne(ticks, ticked, x.id))} />
              {x.firstName}
            </label>
          ))}
          {/* After a move that promised a refund (/legal 4B M2.1, mig 648) the club refunds, said once under the buttons. The old
              "cancels or moves" line this payer kept stands in for the policy; today's line ("…decides under the refund policy above")
              would contradict it with no policy above, so a ticked move on today's line shows no line here. After an unticked move
              the box is the policy's, as before any move (/legal M3). */}
          {promised ? (linePromisesMoveRefund(p.refundFixedLine)
            && <p className={css.policyText}>{keptFixedRefundLine(p.refundFixedLine, p.clubName)}</p>
          ) : p.refundPolicy != null && (
            <div>
              <p className={css.personName}>{WD.mine.policy}</p>
              <p className={css.policyText}>{p.refundPolicy}</p>
              {p.refundFixedLine && <p className={css.policyText}>{p.refundFixedLine}</p>}
            </div>
          )}
          <p className={css.small}>{promised ? WD.mine.moved(p.clubName, p.eventName) : WD.mine.decides(p.clubName, tickedNames(ticks, ticked), p.eventName)}</p>
          {error && <p className={css.boxLine} role="alert">{error}</p>}
          <div className={css.doors}>
            <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnPhoneFull}`} disabled={busy} onClick={() => { setMode('view'); setTicked([]); setError(''); }}>{WD.mine.keep}</button>
            <button type="button" className={`${kit.btn} ${kit.btnPrimary} ${kit.btnPhoneFull}`} disabled={busy} onClick={() => void withdraw()}>
              {ticked.length ? WD.mine.go(tickedNames(ticks, ticked), everyoneTicked(ticks, ticked)) : WD.mine.door}
            </button>
          </div>
        </div>
      ) : coming && !p.cancelled && (p.canChange || canEnd || doorShows) ? (
        <div className={css.doors}>
          {p.canChange && <button type="button" className={css.linkDoor} onClick={() => setMode('change')}>{SW.mine.change}</button>}
          {canEnd && <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnPhoneFull}`} onClick={() => setMode('ask')}>{SW.mine.cantCome}</button>}
          {doorShows && <button type="button" className={`${kit.btn} ${kit.btnOutline} ${kit.btnPhoneFull}`} onClick={() => { setError(''); setMode('withdraw'); }}>{WD.mine.door}</button>}
        </div>
      ) : null}
      {/* The shipped "contact the club" stays only where no door is offered: a bank debit still clearing, a payment taken back, no one left to tick. */}
      {coming && paid && p.canEnd && !p.cancelled && !doorShows && !requestOpen && <p className={css.small}>{PW.mine.paidCantEnd}</p>}
      {/* A released sign-up is never invited to sign up again (/legal MUST-FIX 1). */}
      {!coming && m.state !== 'released' && m.state !== 'ended' && p.signUpHref && <Link href={p.signUpHref} className={css.linkDoor}>{SW.mine.again}</Link>}
      <p className={css.small}>{SW.mine.linkLine}</p>
      <ClubPrivacyLink club={p.clubName} privacyUrl={p.privacyHref} />
    </>
  );
}
