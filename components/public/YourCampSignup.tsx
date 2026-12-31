'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import { CAMP_LIVE, CAMP_SIGNUP_WORDS as W, type CampAnswersState, type MyCampChild, type MyCampSession, type MyCampSignup } from '@/lib/club-camp-signup';
import type { CampFamilyMoney } from '@/lib/club-camp-money';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { leaveForStripe } from '@/lib/leave-for-stripe';
import { CampAskCard, CampChildMoney, CampPayBlock } from './CampMoneyParts';
import CampAnswers from './CampAnswers';
import YourSignupPhotos from '@/components/league/YourSignupPhotos';
import type { YourSignupPhotos as PhotosView } from '@/lib/club-photo-answers';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import cc from './ClubCampSignup.module.css';

type Ask = { kind: 'give_up' | 'off'; row: string } | { kind: 'withdraw'; child: string } | null;

/**
 * A FAMILY'S OWN CAMP SIGN-UP (Board Ready Stage 7 Session 3; drawing tab 5; C9, C11, C16, C22). Each child, each session with
 * its state ("Received", "Accepted", "Waitlist · 2nd", "Spot offered until Sun, Jun 6"), and the doors that act at once:
 * Keep the spot · Give up {child}'s spot in {session} · Take {child} off {session} · Join the waitlist again · Take {child}
 * off every session. Session 4: To pay now, each child's money and receipt, and Ask to withdraw once money was received for a child
 * (tab 6; the club answers). Every door but Keep asks once, in place (the drawn inline card). First names only; no year. Then their
 * answers and phone, which they change until the camp's last day (CampAnswers), and the photo answer, for as long as the link works
 * (owner 2026-12-30). A health answer says only that one is held.
 */
export default function YourCampSignup(p: {
  clubName: string; campName: string; mine: MyCampSignup; campHref: string; signUpHref: string | null; apiUrl: string;
  /** Sign-ups are still open (on, and before they close): Join the waitlist again follows the same rule. */
  takesSignups: boolean;
  /** Session 4: null for a camp that was free when they signed up. */
  money: CampFamilyMoney | null;
  /** Back from the payment page: its line, or `left` when they came back without paying. */
  back: { line: string } | 'left' | null;
  /** Null once every child's answers are removed. */
  answers: CampAnswersState | null;
  /** Null when the club doesn't ask the photo question. */
  photos: PhotosView | null;
}) {
  const router = useRouter();
  const [ask, setAsk] = useState<Ask>(null);
  // Ask to withdraw is the whole sign-up's, not a child's: its own open/closed, beside the foot link that opens it.
  const [asking, setAsking] = useState(false);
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
      if (res.ok) { setSaid(done); setAsk(null); setAsking(false); router.refresh(); return; }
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
  // A session's own way off, when it has one: give up an offer, or take the child off. It sits in the card's one row of doors.
  const offDoor = (s: MyCampSession): 'give_up' | 'off' | null => {
    if (s.cancelled || s.started) return null;
    const own = m?.rows[s.row];
    // Money was received for it: the club answers (Ask to withdraw), so no door here ends it at once.
    if (s.state === 'offered') return 'give_up';
    return (s.state === 'review' || s.state === 'accepted' || s.state === 'waitlist') && !(own && own.heldCents > 0) ? 'off' : null;
  };

  const canAsk = !!m && p.mine.children.some(c => c.sessions.some(s => m.rows[s.row]?.canAsk && !m.asked?.includes(s.row)));

  const sessionRow = (c: MyCampChild, s: MyCampSession) => {
    const shut = s.cancelled || s.started;
    const own = m?.rows[s.row];
    const keepByPaying = m?.how.kind === 'online' && m.choices.length > 0 && !!own && own.state !== 'free';
    const words = s.state !== 'accepted' || !own ? s.stateWords
      : own.state === 'paid' ? MW.state.paid : own.state === 'clearing' ? MW.state.clearing : own.state === 'part' ? MW.state.part(own.paidCents) : s.stateWords;
    const keep = s.state === 'offered' && !shut && !keepByPaying;
    const rejoin = s.state === 'lapsed' && !shut && p.takesSignups;
    return (
      <div key={s.row} className={cc.sessionState}>
        <span>{s.name}<span className={cc.stateLine} style={{ display: 'block' }}>{s.when}</span></span>
        <span className={cc.stateWords}>{words}</span>
        {s.cancelled && <p className={cc.stateLine}>{W.mine.cancelledLine(s.name)}</p>}
        {s.state === 'declined' && <p className={cc.stateLine}>{(s.takenOff ? W.mine.takenOffLine : W.mine.declinedLine)(p.clubName, c.firstName, s.name)}</p>}
        {s.state === 'offered' && !shut && own && own.state !== 'free' && <p className={cc.stateLine}>{keepByPaying ? MW.pay.keepByPaying : W.mine.keepSpotHint(p.clubName)}</p>}
        {rejoin && <p className={cc.stateLine}>{W.mine.rejoinHint}</p>}
        {/* The session's own step forward stays on its row; every way off is in the card's row of doors below. */}
        {(keep || rejoin) && (
          <div className={cc.doors}>
            {keep && (
              <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy}
                onClick={() => void act({ action: 'keep', row: s.row }, W.mine.done.keep)}>{W.mine.keepSpot}</button>
            )}
            {rejoin && (
              <button type="button" className={reg.linkButton} disabled={busy}
                onClick={() => void act({ action: 'rejoin', row: s.row }, W.mine.done.rejoin)}>{W.mine.rejoin}</button>
            )}
          </div>
        )}
      </div>
    );
  };

  /**
   * The card's one row of doors (owner 2026-12-21): each session's way off, then "Take {child} off every session" only while
   * the child has two or more sessions to come off (with one, it would do exactly what that session's own door does). The open
   * question card sits under the row. Ask to withdraw (money was received; the club answers) is not here: it is ONE link for the
   * whole sign-up at the page's foot (owner 2026-12-21), because the club's answer covers whoever the family ticks.
   */
  const childDoors = (c: MyCampChild) => {
    const holds = c.sessions.some(s => (m?.rows[s.row]?.heldCents ?? 0) > 0);
    const leavable = c.withdrawn || holds ? [] : c.sessions.filter(s => !s.started && !s.cancelled && (CAMP_LIVE.includes(s.state) || s.state === 'lapsed'));
    const own = c.withdrawn ? [] : c.sessions.filter(s => offDoor(s));
    // Two or more to come off: the whole-camp door. One with no door of its own (an ended offer): that one, by name.
    const lone = leavable.length === 1 && !offDoor(leavable[0]) ? leavable[0] : null;
    const showWhole = leavable.length >= 2 || !!lone;
    if (!own.length && !showWhole) return null;
    const underWay = c.sessions.some(s => s.started && s.state === 'accepted');
    const open = ask && ('row' in ask ? own.find(s => s.row === ask.row) : ask.child === c.id ? c : null);
    return (
      <>
        <div className={cc.cardDoors}>
          {own.map(s => (
            <button key={s.row} type="button" className={reg.linkButton} disabled={busy} onClick={() => setAsk({ kind: offDoor(s)!, row: s.row })}>
              {offDoor(s) === 'give_up' ? W.mine.giveUpDoor(c.firstName, s.name) : W.mine.takeOffDoor(c.firstName, s.name)}
            </button>
          ))}
          {showWhole && (
            <button type="button" className={reg.linkButton} disabled={busy} onClick={() => setAsk({ kind: 'withdraw', child: c.id })}>
              {lone ? W.mine.takeOffDoor(c.firstName, lone.name) : W.mine.withdrawDoor(c.firstName)}
            </button>
          )}
        </div>
        {open && ask?.kind === 'give_up' && 'row' in ask && (() => { const s = own.find(x => x.row === ask.row)!; return askCard(
          W.mine.giveUpTitle(c.firstName, s.name), withLast(W.mine.giveUpBody(c.firstName, s.name, otherSessions(c, s)), c, s),
          W.mine.keepSpot, W.mine.giveUp, () => void act({ action: 'give_up', row: s.row }, W.mine.done.giveUp)); })()}
        {open && ask?.kind === 'off' && 'row' in ask && (() => { const s = own.find(x => x.row === ask.row)!; return askCard(
          W.mine.takeOffTitle(c.firstName, s.name), withLast(W.mine.takeOffBody(c.firstName, p.clubName), c, s),
          W.mine.keepSignup, W.mine.takeOff, () => void act({ action: 'off', row: s.row }, W.mine.done.off)); })()}
        {open && ask?.kind === 'withdraw' && askCard(
          lone ? W.mine.takeOffTitle(c.firstName, lone.name) : W.mine.withdrawTitle(c.firstName),
          lone ? W.mine.onlyBody(c.firstName, lone.name) : (underWay ? W.mine.withdrawStartedBody : W.mine.withdrawBody)(c.firstName),
          W.mine.keepSignup, lone ? W.mine.takeOff : W.mine.withdraw, () => void act({ action: 'withdraw', child: c.id }, W.mine.done.withdraw))}
      </>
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
      {/* Who is in which session first, then what is owed for it (the drawing's order, owner 2026-12-21). */}
      <div className={css.people}>
        {p.mine.children.map(c => (
          <div key={c.id} className={`${kit.card} ${cc.childCard}`}>
            <p className={cc.childName}>{c.firstName}</p>
            {c.withdrawn
              ? <p className={cc.stateLine}>{W.mine.withdrawnAll(c.firstName)}</p>
              : c.sessions.map(s => sessionRow(c, s))}
            {m && <CampChildMoney child={c} m={m} clubName={p.clubName} receiptUrl={`${p.apiUrl}/receipt`} />}
            {childDoors(c)}
          </div>
        ))}
      </div>
      {m && <CampPayBlock m={m} mine={p.mine} clubName={p.clubName} busy={busy} onPay={(what, rail, cents) => void pay(what, rail, cents)} />}
      {p.answers && <CampAnswers state={p.answers} club={p.clubName} apiUrl={p.apiUrl} />}
      {p.photos && <YourSignupPhotos photos={p.photos} club={p.clubName} send={{ url: p.apiUrl, body: { action: 'photo' } }} />}
      {/* Another child or session is a separate sign-up: a quiet door, never this page's next step (owner 2026-12-21). */}
      {p.signUpHref && (
        <div>
          <Link href={p.signUpHref} className={css.linkDoor}>{W.mine.another}</Link>
          <p className={css.small}>{W.mine.anotherHint}</p>
        </div>
      )}
      {/* Money was received and the club answers: ONE link for the whole sign-up, then who and what (owner 2026-12-21). */}
      {canAsk && (
        <div>
          <button type="button" className={css.linkDoor} disabled={busy} onClick={() => { setAsk(null); setAsking(a => !a); }}>{MW.ask.door}</button>
          {asking && m && (
            <CampAskCard m={m} mine={p.mine} clubName={p.clubName} busy={busy} onKeep={() => setAsking(false)}
              onAsk={rows => void act({ action: 'ask', rows }, MW.ask.asked)} />
          )}
        </div>
      )}
      <p className={formKit.hint}>{W.mine.linkLine}</p>
    </>
  );
}
