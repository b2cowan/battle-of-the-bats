'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import { CAMP_LIVE, CAMP_SIGNUP_WORDS as W, type MyCampChild, type MyCampSession, type MyCampSignup } from '@/lib/club-camp-signup';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import cc from './ClubCampSignup.module.css';

type Ask = { kind: 'give_up' | 'off'; row: string } | { kind: 'withdraw'; child: string } | null;

/**
 * A FAMILY'S OWN CAMP SIGN-UP (Board Ready Stage 7 Session 3; drawing tab 5; C9, C11, C16, C22). Each child, each session with
 * its state ("Received", "Accepted", "Waitlist · 2nd", "Spot offered until Sun, Jun 6"), and the doors that act at once:
 * Keep the spot · Give up {child}'s spot in {session} · Take {child} off {session} · Join the waitlist again · Withdraw {child}
 * from the camp. Every door but Keep asks once, in place (the drawn inline card). First names only; no year, no answer.
 */
export default function YourCampSignup(p: {
  clubName: string; campName: string; mine: MyCampSignup; campHref: string; signUpHref: string | null; apiUrl: string;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<Ask>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [top, setTop] = useState('');

  const act = async (body: Record<string, unknown>, done: string) => {
    if (busy) return;
    setBusy(true); setTop(''); setSaid('');
    try {
      const res = await fetch(p.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (res.ok) { setSaid(done); setAsk(null); router.refresh(); return; }
      setTop(data.error ?? W.form.failed);
      // The sign-up changed under the page (an offer lapsed, the club moved a child): read again, as it is now.
      if (res.status === 409) router.refresh();
    } catch {
      setTop(W.form.failed);
    } finally {
      setBusy(false);
    }
  };

  const otherSessions = (c: MyCampChild, s: MyCampSession) =>
    c.sessions.filter(x => x.row !== s.row && CAMP_LIVE.includes(x.state)).map(x => x.name);

  // Nothing else live or waiting to be rejoined: leaving this session takes the child out of the camp (mig 666 clears them).
  const lastOne = (c: MyCampChild, s: MyCampSession) => !c.sessions.some(x => x.row !== s.row && (CAMP_LIVE.includes(x.state) || x.state === 'lapsed'));
  const withLast = (body: string, c: MyCampChild, s: MyCampSession) => lastOne(c, s) ? `${body} ${W.mine.lastSessionLine(c.firstName)}` : body;

  const askCard = (title: string, body: string, keep: string, go: string, onGo: () => void) => (
    <div className={cc.ask} role="group" aria-label={title}>
      <p className={cc.askTitle}>{title}</p>
      <p className={cc.askBody}>{body}</p>
      <div className={cc.askDoors}>
        <button type="button" className={`${kit.btn} ${kit.btnSecondary}`} disabled={busy} onClick={() => setAsk(null)}>{keep}</button>
        <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy} onClick={onGo}>{go}</button>
      </div>
    </div>
  );

  const sessionRow = (c: MyCampChild, s: MyCampSession) => {
    const shut = s.cancelled || s.started;
    const live = s.state === 'review' || s.state === 'accepted' || s.state === 'waitlist';
    return (
      <div key={s.row} className={cc.sessionState}>
        <span>{s.name}<span className={cc.stateLine} style={{ display: 'block' }}>{s.when}</span></span>
        <span className={cc.stateWords}>{s.stateWords}</span>
        {s.cancelled && <p className={cc.stateLine}>{W.mine.cancelledLine(s.name)}</p>}
        {s.state === 'declined' && <p className={cc.stateLine}>{W.mine.declinedLine(p.clubName, c.firstName, s.name)}</p>}
        {s.state === 'offered' && !shut && <p className={cc.stateLine}>{W.mine.keepSpotHint(p.clubName)}</p>}
        {s.state === 'lapsed' && !shut && <p className={cc.stateLine}>{W.mine.rejoinHint}</p>}
        {!shut && (
          <div className={cc.doors}>
            {s.state === 'offered' && (
              <>
                <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy}
                  onClick={() => void act({ action: 'keep', row: s.row }, W.mine.done.keep)}>{W.mine.keepSpot}</button>
                <button type="button" className={reg.linkButton} disabled={busy}
                  onClick={() => setAsk({ kind: 'give_up', row: s.row })}>{W.mine.giveUpDoor(c.firstName, s.name)}</button>
              </>
            )}
            {live && (
              <button type="button" className={reg.linkButton} disabled={busy}
                onClick={() => setAsk({ kind: 'off', row: s.row })}>{W.mine.takeOffDoor(c.firstName, s.name)}</button>
            )}
            {s.state === 'lapsed' && (
              <button type="button" className={reg.linkButton} disabled={busy}
                onClick={() => void act({ action: 'rejoin', row: s.row }, W.mine.done.rejoin)}>{W.mine.rejoin}</button>
            )}
          </div>
        )}
        {ask?.kind === 'give_up' && ask.row === s.row && askCard(
          W.mine.giveUpTitle(c.firstName, s.name), withLast(W.mine.giveUpBody(c.firstName, s.name, otherSessions(c, s)), c, s),
          W.mine.keepSpot, W.mine.giveUp, () => void act({ action: 'give_up', row: s.row }, W.mine.done.giveUp))}
        {ask?.kind === 'off' && ask.row === s.row && askCard(
          W.mine.takeOffTitle(c.firstName, s.name), withLast(W.mine.takeOffBody(c.firstName, p.clubName), c, s),
          W.mine.keepSignup, W.mine.takeOff, () => void act({ action: 'off', row: s.row }, W.mine.done.off))}
      </div>
    );
  };

  return (
    <>
      <Link href={p.campHref} className={css.back}>← {W.form.back(p.campName)}</Link>
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{W.mine.title}</h1>
        <p className={css.meta}>{W.mine.meta(p.campName, p.mine.ref)}</p>
      </div>
      {top && <p className={formKit.globalError} role="alert">{top}</p>}
      {said && <p className={css.state} role="status">{said}</p>}
      <div className={css.people}>
        {p.mine.children.map(c => {
          const canWithdraw = !c.withdrawn && c.sessions.some(s => !s.started && !s.cancelled && (CAMP_LIVE.includes(s.state) || s.state === 'lapsed'));
          const underWay = c.sessions.some(s => s.started && s.state === 'accepted');
          return (
            <div key={c.id} className={`${kit.card} ${cc.childCard}`}>
              <p className={cc.childName}>{c.firstName}</p>
              {c.withdrawn
                ? <p className={cc.stateLine}>{W.mine.withdrawnAll(c.firstName)}</p>
                : c.sessions.map(s => sessionRow(c, s))}
              {canWithdraw && (
                <div className={cc.withdrawDoor}>
                  <button type="button" className={reg.linkButton} disabled={busy}
                    onClick={() => setAsk({ kind: 'withdraw', child: c.id })}>{W.mine.withdrawDoor(c.firstName)}</button>
                  {ask?.kind === 'withdraw' && ask.child === c.id && askCard(
                    W.mine.withdrawTitle(c.firstName), (underWay ? W.mine.withdrawStartedBody : W.mine.withdrawBody)(c.firstName),
                    W.mine.keepSignup, W.mine.withdraw(c.firstName), () => void act({ action: 'withdraw', child: c.id }, W.mine.done.withdraw))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {p.signUpHref && <Link href={p.signUpHref} className={`${kit.btn} ${kit.btnSecondary}`}>{W.box.signUp}</Link>}
      <p className={formKit.hint}>{W.mine.linkLine}</p>
    </>
  );
}
