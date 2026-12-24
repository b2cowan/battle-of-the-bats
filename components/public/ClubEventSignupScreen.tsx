'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CircleCheck } from 'lucide-react';
import kit from './ClubKit.module.css';
import ClubEventSignupForm from './ClubEventSignupForm';
import { EVENT_SIGNUP_WORDS as SW } from '@/lib/club-event-signup';
import { joinWithAnd } from '@/lib/utils';
import type { SignupQuestion } from '@/lib/club-form-signup';
import type { PublicPrice } from '@/lib/club-event-signup';
import type { HeldView } from '@/lib/club-event-signup-server';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import { formatShortWeekdayDate } from '@/lib/timezone';
import css from './ClubEventSignup.module.css';

/**
 * THE SIGN-UP PAGE'S BODY (drawing tab 5): the form, then — once it went through — "You're signed up" in its place: the
 * reference, who is on the list (first names), where the link went, and Open your sign-up. The email carries the same link.
 */
export default function ClubEventSignupScreen(p: {
  clubName: string; sellerAddress?: string | null; eventName: string; whenLine: string; whenShort: string; spotsLeft: number | null;
  questions: SignupQuestion[]; stamp: string; postUrl: string; privacyHref: string | null;
  eventHref: string;
  /** Your sign-up's path inside the club's site, ending in "/": the token is added. */
  mineBase: string;
  /** Part 4: a priced event's price (the form checks the sign-up before anything is held). */
  price?: PublicPrice | null;
}) {
  // The club moved the event while this page was open: the header follows the new day the check step reported.
  const [movedTo, setMovedTo] = useState<string | null>(null);
  const [done, setDone] = useState<{ ref: string; firstNames: string[]; email: string; token: string | null; emailSent: boolean; held: HeldView | null } | null>(null);
  const back = <Link href={p.eventHref} className={css.back}>← {SW.form.back(p.eventName)}</Link>;

  // Part 4 (drawing tab 3's last screen): spots held, what is owed, how to pay the club, and when they go back.
  if (done?.held) {
    const h = done.held;
    const day = h.heldUntilDay === null ? null : formatShortWeekdayDate(h.heldUntilDay);
    return (
      <>
        <div className={`${kit.card} ${css.done}`} role="status">
          <CircleCheck className={css.doneMark} aria-hidden="true" />
          <p className={css.doneEvent}>{p.eventName}</p>
          <h1 className={css.doneTitle}>{PW.held.title}</h1>
          {done.ref && <p className={css.ref}>{SW.done.reference} <strong>{done.ref}</strong></p>}
          <p className={css.doneLine}>{PW.held.summary(h.people, day, h.totalCents)}</p>
          <p className={css.doneEvent}>{PW.held.howTitle(p.clubName)}</p>
          <p className={css.doneLine}>{h.howToPay}</p>
          <p className={css.doneLine}>
            {done.emailSent ? PW.held.ifNot(p.clubName, day, done.email) : PW.held.ifNotNoEmail(p.clubName, day)}
          </p>
          {done.token && <Link href={`${p.mineBase}${done.token}`} className={`${kit.btn} ${kit.btnSecondary}`}>{SW.done.open}</Link>}
        </div>
        {back}
      </>
    );
  }

  if (done) {
    return (
      <>
        <div className={`${kit.card} ${css.done}`} role="status">
          <CircleCheck className={css.doneMark} aria-hidden="true" />
          <p className={css.doneEvent}>{p.eventName}</p>
          <h1 className={css.doneTitle}>{SW.done.title}</h1>
          {done.ref && <p className={css.ref}>{SW.done.reference} <strong>{done.ref}</strong></p>}
          {done.firstNames.length > 0 && <p className={css.doneLine}>{SW.done.onList(joinWithAnd(done.firstNames), p.whenShort)}</p>}
          {done.email && (
            <p className={css.doneLine}>
              {done.emailSent ? SW.done.sent(done.email) : done.token ? SW.done.notSent(done.email) : SW.done.notSentNoLink(done.email, p.clubName)}
            </p>
          )}
          {done.token && <Link href={`${p.mineBase}${done.token}`} className={`${kit.btn} ${kit.btnSecondary}`}>{SW.done.open}</Link>}
        </div>
        {back}
      </>
    );
  }

  return (
    <>
      {back}
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{SW.form.title(p.eventName)}</h1>
        <p className={css.meta}>
          {movedTo ?? p.whenLine}
          {p.spotsLeft != null && <><br />{SW.box.spotsLeft(p.spotsLeft)}</>}
        </p>
      </div>
      <ClubEventSignupForm mode="create" clubName={p.clubName} sellerAddress={p.sellerAddress ?? null} questions={p.questions} stamp={p.stamp}
        postUrl={p.postUrl} privacyHref={p.privacyHref} spotsLeft={p.spotsLeft} price={p.price ?? null} onWhen={setMovedTo}
        onDone={r => {
          setDone({
            ref: typeof r.ref === 'string' ? r.ref : '', email: typeof r.email === 'string' ? r.email : '',
            firstNames: Array.isArray(r.firstNames) ? r.firstNames.filter((n): n is string => typeof n === 'string') : [],
            token: typeof r.token === 'string' ? r.token : null, emailSent: r.emailSent === true,
            held: r.held && typeof r.held === 'object' ? r.held as HeldView : null,
          });
          window.scrollTo({ top: 0 });
        }} />
    </>
  );
}
