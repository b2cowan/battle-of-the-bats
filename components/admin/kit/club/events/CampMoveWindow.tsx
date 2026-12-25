'use client';
/**
 * MOVE TO ANOTHER SESSION (Board Ready Stage 7 Session 3, second half; the Sign-ups row's ⋯). The child leaves this session and
 * joins the one picked by the sign-up's rules: the back of its line when it is full or anyone waits (mig 666
 * `club_camp_move_child`), at the new session's price. A spot freed here goes to the next child. "Email the family" is ticked to start
 * (owner 2026-12-25). Not drawn: the shipped Move window's pattern.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { RepChip } from '../RepKit';
import { FormError } from '../money/MoneyKit';
import { CAMP_SIGNUP_WORDS as W, type CampAdminCamp, type CampAdminRow } from '@/lib/club-camp-signup';
import { sendCampMove } from './campApi';
import css from './CampSignups.module.css';
import CampTellTick from './CampTellTick';

export default function CampMoveWindow({ slug, row, camp, taken, onClose, onMoved, onRefused }: {
  slug: string; row: CampAdminRow; camp: CampAdminCamp; taken: ReadonlySet<string>; onClose: () => void; onMoved: (said: string) => void;
  /** The press was refused: read the sessions again behind the window, so what it offers is what can still be picked. */
  onRefused: () => void;
}) {
  const M = W.move;
  // Not the sessions the child is already in (this one among them).
  const others = camp.sessions.filter(s => s.id !== row.sessionId && !taken.has(s.id) && !s.cancelled && !s.started);
  const now = camp.sessions.find(s => s.id === row.sessionId);
  const [picked, setPicked] = useState(others[0]?.id ?? '');
  const to = others.some(s => s.id === picked) ? picked : '';
  const [tell, setTell] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    if (busy || !to) return;
    setBusy(true); setError('');
    const r = await sendCampMove(slug, row.eventId, row.id, to, tell);
    if (!r.ok) { setError(r.error); setBusy(false); onRefused(); return; }
    onMoved(r.told === false ? W.list.savedNotTold : W.list.saved);
  }

  return (
    <KitDialog kind="form" size="medium" title={M.title(row.child.firstName)} onClose={onClose} busy={busy}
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
          {others.map(s => {
            const full = s.waiting > 0 || s.held >= s.spots;
            return (
              <label key={s.id} className={css.tick}>
                <input type="radio" name="camp-move-to" checked={to === s.id} onChange={() => setPicked(s.id)} />
                <span>
                  {s.name} {full && <RepChip tone="warn">{M.full}</RepChip>}
                  <span className={css.tickSub}>{s.when}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      {others.length > 0 && (
        <>
          <p className={ck.hint}>{M.hint}</p>
          <CampTellTick on={tell} onChange={setTell} />
        </>
      )}
    </KitDialog>
  );
}
