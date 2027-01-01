'use client';
/**
 * MOVE TO ANOTHER SESSION (Board Ready Stage 7 Session 3, second half; the Sign-ups row's ⋯). The child leaves this session and
 * joins the one picked by the sign-up's rules: the back of its line when it is full or anyone waits (mig 683
 * `club_camp_move_child`), at the new session's price. A spot freed here goes to the next child. "Email the family" is ticked to start
 * (owner 2026-12-25). Each session shows what it would cost this child, and a line says what the pick does to the family's money before
 * the press; a full session can't be picked for a child whose money the club holds (owner 2026-12-30). When the family will owe more,
 * the email isn't a choice, and one that has paid may leave with everything back unless it asked for the move (owner 2026-12-30). Not
 * drawn: the shipped Move window's pattern.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { RepChip } from '../RepKit';
import { FormError } from '../money/MoneyKit';
import { CAMP_SIGNUP_WORDS as W, campFeeWords, campMoveChoice, campMoveLine, campMoveOwes, type CampAdminCamp, type CampAdminRow } from '@/lib/club-camp-signup';
import { sendCampMove } from './campApi';
import css from './CampSignups.module.css';
import CampTellTick from './CampTellTick';

export default function CampMoveWindow({ slug, row, camp, taken, onClose, onMoved, onRefused }: {
  slug: string; row: CampAdminRow; camp: CampAdminCamp; taken: ReadonlySet<string>; onClose: () => void; onMoved: (said: string, notTold?: boolean) => void;
  /** The press was refused: read the sessions again behind the window, so what it offers is what can still be picked. */
  onRefused: () => void;
}) {
  const M = W.move;
  // Not the sessions the child is already in (this one among them).
  const others = camp.sessions.filter(s => s.id !== row.sessionId && !taken.has(s.id) && !s.cancelled && !s.started).map(s => campMoveChoice(row, s, camp));
  const child = row.child.firstName;
  // A camp with no price anywhere says nothing about money.
  const priced = !!row.priceCents || others.some(c => c.cents > 0);
  const now = camp.sessions.find(s => s.id === row.sessionId);
  const [picked, setPicked] = useState(others.find(c => !c.blocked)?.session.id ?? '');
  const choice = others.find(c => c.session.id === picked && !c.blocked);
  const to = choice?.session.id ?? '';
  const line = choice ? campMoveLine(row, choice, child) : null;
  const owes = choice ? campMoveOwes(row, choice) : { more: false, promise: false };
  const [tell, setTell] = useState(true);
  const [asked, setAsked] = useState(false);
  // Their email isn't a choice when they'll owe more, or when "the family asked" ends a full refund they were promised in writing.
  const ends = owes.promise && asked && !!row.money?.fullBack;
  const must = owes.more ? M.mustTell : ends ? M.mustTellEnds : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    if (busy || !to) return;
    setBusy(true); setError('');
    const r = await sendCampMove(slug, row.eventId, row.id, to, tell || !!must, owes.promise && asked);
    if (!r.ok) { setError(r.error); setBusy(false); onRefused(); return; }
    onMoved(r.told === false ? W.list.savedNotTold : W.list.saved, r.told === false);
  }

  return (
    <KitDialog kind="form" size="medium" title={M.title(child)} onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{W.confirm.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !to} onClick={() => void go()}>{busy ? M.busy : M.go}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {now && <p className={ck.hint}>{M.from(now.name)}</p>}
      {others.length === 0 ? <p className={ck.hint}>{M.none}</p> : (
        <fieldset className={css.ticks}>
          <legend className={ck.label}>{M.to}</legend>
          {others.map(({ session: s, cents, early, full, blocked }) => (
            <label key={s.id} className={`${css.tick} ${blocked ? css.tickOff : ''}`}>
              <input type="radio" name="camp-move-to" checked={to === s.id} disabled={blocked} onChange={() => { setPicked(s.id); setAsked(false); }} />
              <span className={css.tickMain}>
                {s.name} {full && <RepChip tone="warn">{blocked ? M.fullOnly : M.full}</RepChip>}
                <span className={css.tickSub}>{s.when}</span>
                {blocked && <span className={css.tickSub}>{M.paidFull(child)}</span>}
              </span>
              {priced && (
                <span className={css.tickPrice}>
                  {campFeeWords(cents)}
                  {early && <span className={css.tickSub}>{W.list.earlyBird}</span>}
                </span>
              )}
            </label>
          ))}
        </fieldset>
      )}
      {others.length > 0 && (
        <>
          <p className={css.moveLine} aria-live="polite">{line}</p>
          {owes.promise && <CampTellTick on={asked} onChange={setAsked} label={M.asked} hint={M.askedHint} />}
          {must ? <p className={`${ck.hint} ${css.mustTell}`}>{must}</p> : <CampTellTick on={tell} onChange={setTell} />}
        </>
      )}
    </KitDialog>
  );
}
