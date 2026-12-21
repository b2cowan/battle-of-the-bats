'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import { CAMP_LIVE, CAMP_SIGNUP_WORDS as W, type MyCampChild, type MyCampSession, type MyCampSignup } from '@/lib/club-camp-signup';
import type { CampFamilyMoney } from '@/lib/club-camp-money';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { leaveForStripe } from '@/lib/leave-for-stripe';
import { CampAskCard, CampChildMoney, CampPayBlock } from './CampMoneyParts';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import cc from './ClubCampSignup.module.css';

type Ask = { kind: 'give_up' | 'off'; row: string } | { kind: 'withdraw' | 'ask'; child: string } | null;

/**
 * A FAMILY'S OWN CAMP SIGN-UP (Board Ready Stage 7 Session 3; drawing tab 5; C9, C11, C16, C22). Each child, each session with
 * its state ("Received", "Accepted", "Waitlist · 2nd", "Spot offered until Sun, Jun 6"), and the doors that act at once:
 * Keep the spot · Give up {child}'s spot in {session} · Take {child} off {session} · Join the waitlist again · Withdraw {child}
 * from the camp. Session 4: To pay now, each child's money and receipt, and Ask to withdraw once money was received for a child
 * (tab 6; the club answers). Every door but Keep asks once, in place (the drawn inline card). First names only; no year, no answer.
 */
export default function YourCampSignup(p: {
  clubName: string; campName: string; mine: MyCampSignup; campHref: string; signUpHref: string | null; apiUrl: string;
  /** Session 4: null for a camp that was free when they signed up. */
  money: CampFamilyMoney | null;
  /** Back from the payment page: its line, or `left` when they came back without paying. */
  back: { line: string } | 'left' | null;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<Ask>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [top, setTop] = useState('');
  const m = p.money;

  // Back from the payment page unpaid: it is closed once, and only then does the page say nothing was charged.
  const left = useRef(false);
  useEffect(() => {
    if (p.back !== 'left' || left.current) return;
    left.current = true;
    void fetch(p.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'left' }) })
      .then(r => r.json()).then((d: { left?: boolean }) => { if (d.left) setSaid(MW.back.left); router.refresh(); }).catch(() => null);
  }, [p.back, p.apiUrl, router]);

  const pay = async (what: 'deposits' | 'all', rail: 'card' | 'bank_debit', cents: number) => {
    if (busy) return;
    setBusy(true); setTop(''); setSaid('');
    let leaving = false;
    try {
      const res = await fetch(p.apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'pay', what, rail, cents }) });
      const data = await res.json().catch(() => ({})) as { pay?: string; error?: string };
      if (res.ok && data.pay) {
        leaving = true;
        // In the store app the payment page opens in the phone's secure tab; closing it comes back here to ask what happened.
        void leaveForStripe(data.pay, { onBack: () => window.location.assign(`${window.location.pathname}?left=1`) });
        return;
      }
      setTop(data.error ?? W.form.failed);
      if (res.status === 409) router.refresh();
    } catch {
      setTop(W.form.failed);
    } finally {
      if (!leaving) setBusy(false);
    }
  };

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

  const askedRows = p.mine.children.flatMap(c => c.sessions.filter(s => m?.asked?.includes(s.row)).map(s => ({ child: c.firstName, session: s.name })));

  const sessionRow = (c: MyCampChild, s: MyCampSession) => {
    const shut = s.cancelled || s.started;
    const own = m?.rows[s.row];
    // Money was received for it: the club answers (Ask to withdraw), so no door here ends it at once.
    const live = (s.state === 'review' || s.state === 'accepted' || s.state === 'waitlist') && !(own && own.heldCents > 0);
    const keepByPaying = m?.how.kind === 'online' && m.choices.length > 0 && !!own && own.state !== 'free';
    const words = s.state !== 'accepted' || !own ? s.stateWords
      : own.state === 'paid' ? MW.state.paid : own.state === 'clearing' ? MW.state.clearing : own.state === 'part' ? MW.state.part(own.paidCents) : s.stateWords;
    return (
      <div key={s.row} className={cc.sessionState}>
        <span>{s.name}<span className={cc.stateLine} style={{ display: 'block' }}>{s.when}</span></span>
        <span className={cc.stateWords}>{words}</span>
        {s.cancelled && <p className={cc.stateLine}>{W.mine.cancelledLine(s.name)}</p>}
        {s.state === 'declined' && <p className={cc.stateLine}>{W.mine.declinedLine(p.clubName, c.firstName, s.name)}</p>}
        {s.state === 'offered' && !shut && own && own.state !== 'free' && <p className={cc.stateLine}>{keepByPaying ? MW.pay.keepByPaying : W.mine.keepSpotHint(p.clubName)}</p>}
        {s.state === 'lapsed' && !shut && <p className={cc.stateLine}>{W.mine.rejoinHint}</p>}
        {!shut && (
          <div className={cc.doors}>
            {s.state === 'offered' && (
              <>
                {!keepByPaying && (
                  <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy}
                    onClick={() => void act({ action: 'keep', row: s.row }, W.mine.done.keep)}>{W.mine.keepSpot}</button>
                )}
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
      {!said && p.back && p.back !== 'left' && <p className={css.state} role="status">{p.back.line}</p>}
      {m?.asked && <p className={css.state}>{MW.ask.open(p.clubName, askedRows)}{' '}
        <button type="button" className={reg.linkButton} disabled={busy} onClick={() => void act({ action: 'drop' }, MW.ask.dropped)}>{MW.ask.drop}</button></p>}
      {m?.declined && !m.asked && <p className={css.state}>{MW.ask.declined(p.clubName, m.declined.note)}</p>}
      {m && <CampPayBlock m={m} clubName={p.clubName} reference={p.mine.ref} busy={busy} onPay={(what, rail, cents) => void pay(what, rail, cents)} />}
      <div className={css.people}>
        {p.mine.children.map(c => {
          const holds = c.sessions.some(s => (m?.rows[s.row]?.heldCents ?? 0) > 0);
          const canAsk = c.sessions.some(s => m?.rows[s.row]?.canAsk && !m.asked?.includes(s.row));
          const canWithdraw = !c.withdrawn && !holds && c.sessions.some(s => !s.started && !s.cancelled && (CAMP_LIVE.includes(s.state) || s.state === 'lapsed'));
          const underWay = c.sessions.some(s => s.started && s.state === 'accepted');
          return (
            <div key={c.id} className={`${kit.card} ${cc.childCard}`}>
              <p className={cc.childName}>{c.firstName}</p>
              {c.withdrawn
                ? <p className={cc.stateLine}>{W.mine.withdrawnAll(c.firstName)}</p>
                : c.sessions.map(s => sessionRow(c, s))}
              {m && <CampChildMoney child={c} m={m} clubName={p.clubName} receiptUrl={`${p.apiUrl}/receipt`} />}
              {m && canAsk && (
                <div className={cc.withdrawDoor}>
                  <button type="button" className={reg.linkButton} disabled={busy} onClick={() => setAsk({ kind: 'ask', child: c.id })}>{MW.ask.door(c.firstName)}</button>
                  {ask?.kind === 'ask' && ask.child === c.id && (
                    <CampAskCard m={m} mine={p.mine} clubName={p.clubName} first={c.id} busy={busy} onKeep={() => setAsk(null)}
                      onAsk={rows => void act({ action: 'ask', rows }, MW.ask.asked)} />
                  )}
                </div>
              )}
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
