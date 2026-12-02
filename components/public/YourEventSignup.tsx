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
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import { REFUND_WORDS as RW } from '@/lib/club-event-refund-words';
import { heldUntilDay } from '@/lib/club-event-price';
import { formatShortWeekdayDate, orgDayKey } from '@/lib/timezone';

/**
 * YOUR SIGN-UP (Board Ready Stage 5 Part 3 Session 3; ruling 5; drawing tab 6). First names only, ever. Each person's card with
 * Coming or Not coming and their answers; Change your answers while the sign-up is open; Can't come anymore until the event
 * starts, which asks once in place and ends the whole sign-up at once. A cancelled event and an event that has started read as
 * they are, without the doors. The club taking it off the list leaves only that sentence and the club's contact.
 * Part 4 Session 4A (drawing tab 5; /legal MUST 8): a payment the bank or card company took back reads "Payment taken back" and
 * the sign-up stays as it is; a sign-up whose money went back reads "Refunded" (or where the refund is) and never invites a new
 * payment, a receipt or a card's last four.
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
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'view' | 'change' | 'ask'>('view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const m = p.mine;
  const perPerson = perChildQuestions(p);
  const once = onceQuestions(p);
  // An answer naming a choice the club has since removed still reads, marked (walk §599's call, ruled A).
  const answerShown = (q: SignupQuestion, key: string) => m.removedChoices[key]?.words ?? answerDisplay(q, m.answers[key]);
  const back = <Link href={p.eventHref} className={css.back}>← {SW.form.back(p.eventName)}</Link>;
  const head = (
    <>
      {back}
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{SW.mine.title}</h1>
        <p className={css.meta}>{p.eventName}<br />{p.whenShort}</p>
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
  const names = joinWithAnd(m.people.filter(x => x.coming).map(x => x.firstName));
  // Part 4 (drawing tab 5, ruling 6): a paid sign-up changes answers only, and doesn't end here (Ask to withdraw is Session 4).
  // Session 3: a debit still clearing is money on its way — answers only, and no Can't come anymore, as paid.
  const paid = m.money?.state === 'paid' || m.money?.state === 'clearing';
  const canEnd = p.canEnd && !paid;
  const heldDay = m.money ? formatShortWeekdayDate(heldUntilDay(m.money.heldUntil)) : '';
  const online = m.money?.rail ?? null;
  // Session 4A: a payment taken back (and not paid again), and the club's refund of the whole payment, as the family reads them.
  const takenBack = coming && m.money?.state === 'paid' && !!m.money.reversedAt && !m.money.receivedAgainAt;
  const refund = m.money?.refund && m.money.refund.whole && m.money.refund.status !== 'waiting' ? m.money.refund : null;
  const paidOnline = !!online && !m.money?.receivedAgainAt;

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
          ? PW.online.mine.failed(p.clubName, formatShortWeekdayDate(orgDayKey(m.money?.releasedAt ?? m.money?.heldUntil ?? new Date().toISOString())))
          : PW.mine.released(p.clubName, heldDay)}</p>
        : !coming && m.state !== 'ended' && <p className={`${kit.list} ${css.state}`} role="status">{SW.mine.ended(p.clubName)}</p>}
      {coming && m.money?.state === 'held' && !online && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{PW.mine.heldUntil(heldDay, m.money.totalCents)}</p>
          <p className={css.small}>{m.money.howToPay}</p>
        </div>
      )}
      {coming && m.money?.state === 'clearing' && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{PW.online.mine.clearingHeld}</p>
          <p className={css.small}>{PW.online.mine.clearing(m.money.chargeCents, formatShortWeekdayDate(orgDayKey(m.money.startedAt)))}</p>
        </div>
      )}
      {refund && m.money && (
        <div className={`${kit.card} ${css.person}`}>
          {refund.status !== 'by_hand' && <p className={css.personName}>{refund.status === 'succeeded' ? RW.mine.refundedTitle : RW.club.pills.onItsWay}</p>}
          <p className={refund.status === 'by_hand' ? css.personName : css.small}>{refund.status === 'succeeded' ? RW.mine.refunded(refund.amountCents, refund.rail, p.clubName)
            : refund.status === 'pending' ? RW.mine.onItsWay(refund.amountCents, refund.rail ?? 'card')
              : RW.mine.byHand(refund.amountCents, p.clubName)}</p>
        </div>
      )}
      {coming && !refund && m.money?.state === 'paid' && (
        <div className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{takenBack ? RW.mine.takenBackTitle : PW.mine.paid}</p>
          {takenBack && online
            ? <p className={css.small}>{RW.mine.takenBack(m.money.chargeCents, formatShortWeekdayDate(orgDayKey(m.money.reversedAt!)), p.clubName, online)}</p>
            : m.money.paidOn && <p className={css.small}>{paidOnline
              ? PW.online.mine.paid(m.money.chargeCents, online!, formatShortWeekdayDate(m.money.paidOn))
              : PW.mine.paidOn(m.money.totalCents, formatShortWeekdayDate(m.money.paidOn))}</p>}
        </div>
      )}
      <p className={css.small}>{SW.mine.reference(m.ref)}</p>
      {note && <p className={css.small} role="status">{note}</p>}
      <div className={css.people}>
        {m.people.map(x => (
          <div key={x.position} className={`${kit.card} ${css.person}`}>
            <div className={css.personHead}>
              <p className={css.personName}>{x.firstName}</p>
              <span className={`${kit.chip} ${x.coming && coming ? kit.chipOk : kit.chipNeutral}`}>{x.coming && coming ? SW.mine.coming : SW.mine.notComing}</span>
            </div>
            {x.coming && coming && (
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
      ) : coming && !p.cancelled && (p.canChange || canEnd) ? (
        <div className={css.doors}>
          {p.canChange && <button type="button" className={css.linkDoor} onClick={() => setMode('change')}>{SW.mine.change}</button>}
          {canEnd && <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnPhoneFull}`} onClick={() => setMode('ask')}>{SW.mine.cantCome}</button>}
        </div>
      ) : null}
      {coming && paid && p.canEnd && !p.cancelled && <p className={css.small}>{PW.mine.paidCantEnd}</p>}
      {/* A released sign-up is never invited to sign up again (/legal MUST-FIX 1). */}
      {!coming && m.state !== 'released' && m.state !== 'ended' && p.signUpHref && <Link href={p.signUpHref} className={css.linkDoor}>{SW.mine.again}</Link>}
      <p className={css.small}>{SW.mine.linkLine}</p>
      <ClubPrivacyLink club={p.clubName} privacyUrl={p.privacyHref} />
    </>
  );
}
