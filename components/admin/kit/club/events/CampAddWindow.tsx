'use client';
/**
 * "+ ADD A SIGN-UP" (Board Ready Stage 7 Session 3, second half; C5: "the club can add one by hand"; not drawn). The guardian
 * (name, email, the phone optional), each child (name, year of birth, sessions). No born-years check, no guardian tick, closed
 * sign-ups allowed; nothing is emailed unless "Email the family their sign-up link" is ticked. The server proves it again and
 * names the boxes it refuses.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { repKit } from '../RepKit';
import { FormError } from '../money/MoneyKit';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import PhoneInput from '@/components/shared/PhoneInput';
import { CAMP_CHILDREN_MAX_CLUB, CAMP_SIGNUP_WORDS as W, type CampAdminCamp, type CampSignupErrors } from '@/lib/club-camp-signup';
import { sendCampAdd } from './campApi';
import CampTellTick from './CampTellTick';
import css from './CampSignups.module.css';
import ev from './Events.module.css';

type Child = { firstName: string; lastName: string; birthYear: string; sessions: string[] };
const BLANK_CHILD: Child = { firstName: '', lastName: '', birthYear: '', sessions: [] };

export default function CampAddWindow({ slug, camps, camp: chosen, onClose, onAdded }: {
  slug: string; camps: readonly CampAdminCamp[]; camp: CampAdminCamp | null; onClose: () => void; onAdded: (said: string, notSent?: boolean) => void;
}) {
  const A = W.add;
  const F = W.form;
  const [campId, setCampId] = useState(chosen?.id ?? '');
  const camp = camps.find(c => c.id === campId) ?? null;
  const [contact, setContact] = useState({ name: '', email: '', phone: '' });
  const [children, setChildren] = useState<Child[]>([{ ...BLANK_CHILD }]);
  const [sendLink, setSendLink] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<CampSignupErrors>({});
  const typed = !!(contact.name || contact.email || contact.phone || children.some(c => c.firstName || c.lastName || c.birthYear));
  const open = (camp?.sessions ?? []).filter(s => !s.cancelled);
  const setChild = (i: number, patch: Partial<Child>) => setChildren(list => list.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const field = (id: string, label: string, value: string, onChange: (v: string) => void, opts: { required?: boolean; type?: string; hint?: string; err?: string } = {}) => (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}{opts.required && <span className={repKit.req} aria-hidden>*</span>}</span>
      {opts.type === 'tel'
        ? <PhoneInput id={id} className={ck.input} value={value} onChange={onChange} aria-invalid={opts.err ? true : undefined} />
        : <input id={id} className={ck.input} type={opts.type ?? 'text'} value={value} onChange={e => onChange(e.target.value)}
            aria-invalid={opts.err ? true : undefined} inputMode={opts.type === 'year' ? 'numeric' : undefined} />}
      {opts.hint && <span className={ck.hint}>{opts.hint}</span>}
      {opts.err && <span className={ev.fieldError} role="alert">{opts.err}</span>}
    </label>
  );

  async function go() {
    if (busy) return;
    if (!camp) { setError(A.pickCamp); return; }
    setBusy(true); setError(''); setErrors({});
    const r = await sendCampAdd(slug, camp.id, {
      contact: { name: contact.name.trim(), email: contact.email.trim(), phone: contact.phone.trim() },
      children: children.map(c => ({ firstName: c.firstName.trim(), lastName: c.lastName.trim(), birthYear: c.birthYear.trim(), sessions: c.sessions })),
      sendLink,
    });
    if (!r.ok) {
      setBusy(false);
      setErrors(r.errors);
      setError(Object.keys(r.errors).length ? A.missing : r.error);
      return;
    }
    onAdded(r.sent === true ? A.doneSent : r.sent === false ? A.doneNotSent : A.done(children.length), r.sent === false);
  }

  return (
    <KitDialog kind="form" size="medium" title={A.title} eyebrow={camp?.name} onClose={onClose} busy={busy} dirty={typed}
      footer={(
        <>
          <DialogCancel>{W.confirm.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{busy ? A.busy : A.go}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {!chosen && (
        <div className={ck.field}>
          <span className={ck.label} id="camp-add-camp">{A.camp}<span className={repKit.req} aria-hidden>*</span></span>
          <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="camp-add-camp" label={A.camp} placeholder={A.pickCamp}
            options={camps.map(c => ({ id: c.id, label: c.name }))} value={campId}
            onChange={id => { setCampId(id); setChildren(list => list.map(c => ({ ...c, sessions: [] }))); }} />
        </div>
      )}
      <h3 className={css.formSection}>{A.guardian}</h3>
      <div className={repKit.fieldGrid}>
        {field('camp-add-name', A.name, contact.name, v => setContact(c => ({ ...c, name: v })), { required: true, err: errors['contact.name'] })}
        {field('camp-add-email', A.email, contact.email, v => setContact(c => ({ ...c, email: v })), { required: true, type: 'email', err: errors['contact.email'] })}
        {field('camp-add-phone', A.phone, contact.phone, v => setContact(c => ({ ...c, phone: v })), { type: 'tel', hint: A.phoneHint, err: errors['contact.phone'] })}
      </div>
      {children.map((c, i) => (
        <div key={i} className={css.child}>
          <div className={css.childHead}>
            <b>{F.child(i + 1)}</b>
            {children.length > 1 && (
              <button type="button" className="btn btn-outline" onClick={() => setChildren(list => list.filter((_, j) => j !== i))}>{A.removeChild(i + 1)}</button>
            )}
          </div>
          <div className={repKit.fieldGrid}>
            {field(`camp-add-${i}-first`, F.firstName, c.firstName, v => setChild(i, { firstName: v }), { required: true, err: errors[`child.${i}.firstName`] })}
            {field(`camp-add-${i}-last`, F.lastName, c.lastName, v => setChild(i, { lastName: v }), { required: true, err: errors[`child.${i}.lastName`] })}
            {field(`camp-add-${i}-year`, F.yearOfBirth, c.birthYear, v => setChild(i, { birthYear: v.replace(/[^\d]/g, '').slice(0, 4) }), { required: true, type: 'year', hint: A.yearHint, err: errors[`child.${i}.birthYear`] })}
          </div>
          <fieldset className={css.ticks}>
            <legend className={ck.label}>{A.sessions}<span className={repKit.req} aria-hidden>*</span></legend>
            {open.map(s => (
              <label key={s.id} className={css.tick}>
                <input type="checkbox" checked={c.sessions.includes(s.id)}
                  onChange={() => setChild(i, { sessions: c.sessions.includes(s.id) ? c.sessions.filter(x => x !== s.id) : [...c.sessions, s.id] })} />
                <span>{s.name}<span className={css.tickSub}>{s.when}</span></span>
              </label>
            ))}
            {errors[`child.${i}.sessions`] && <span className={ev.fieldError} role="alert">{errors[`child.${i}.sessions`]}</span>}
          </fieldset>
        </div>
      ))}
      {children.length < CAMP_CHILDREN_MAX_CLUB
        ? <button type="button" className="btn btn-outline" onClick={() => setChildren(list => [...list, { ...BLANK_CHILD }])}>{A.addChild}</button>
        : <p className={ck.hint}>{W.check.tooManyClub}</p>}
      <CampTellTick label={A.sendLink} on={sendLink} onChange={setSendLink} />
      <p className={ck.hint}>{A.hint}</p>
    </KitDialog>
  );
}
