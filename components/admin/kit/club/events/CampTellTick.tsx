'use client';
/** A tick about the family over a camp window's buttons: the add window's link, and "Email the family" on Move to another session and
 *  Put on the waitlist (owner 2026-12-25). */
import { CAMP_SIGNUP_WORDS as W } from '@/lib/club-camp-signup';
import css from './CampSignups.module.css';

export default function CampTellTick({ on, onChange, label = W.confirm.tellFamily, hint }: { on: boolean; onChange: (on: boolean) => void; label?: string; hint?: string }) {
  return (
    <label className={`${css.tick} ${css.sendLink}`}>
      <input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} />
      <span>{label}{hint && <span className={css.tickSub}>{hint}</span>}</span>
    </label>
  );
}
