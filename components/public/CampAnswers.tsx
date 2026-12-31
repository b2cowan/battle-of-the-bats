'use client';

import { useState } from 'react';
import kit from './ClubKit.module.css';
import formKit from './ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import PhoneInput from '@/components/shared/PhoneInput';
import { AnswerRow, sendAnswers, type SaveAnswers } from '@/components/league/YourSignupForm';
import { onceQuestions, perChildQuestions, type SignupQuestion } from '@/lib/club-form-signup';
import { YOUR_SIGNUP_FORM_WORDS as Y } from '@/lib/club-form-family-words';
import { CAMP_SIGNUP_WORDS as W, campQuestionNotes, campShutWords, type CampAnswersState } from '@/lib/club-camp-signup';
import { displayPhone } from '@/lib/phone-format';

/**
 * A CAMP FAMILY'S ANSWERS AND PHONE, ON YOUR SIGN-UP (Board Ready Stage 7, camps answers Session 2; owner 2026-12-30, answer 1). House
 * league's folded rows (`AnswerRow`): one a child, one for the sign-up's own questions, and the guardian's phone last. Each saves by itself
 * and sends only what the family changed, because the club reads "Changed {date}" on it. Until the camp's last day ends; then the rows
 * show and don't change. A health answer reads "answered", never its words.
 */
export default function CampAnswers({ state: first, club, apiUrl }: { state: CampAnswersState; club: string; apiUrl: string }) {
  // What a save here answered with, until the page around it reads again (a child taken off, an offer kept) and brings its own.
  const [read, setRead] = useState(first);
  const [state, setState] = useState(first);
  if (read !== first) { setRead(first); setState(first); }

  const patch = (body: Record<string, unknown>) => sendAnswers(apiUrl, { method: 'PATCH', body: JSON.stringify(body) }, data => {
    if (data.state) setState(data.state as CampAnswersState);
  });
  const save: SaveAnswers = (child, answers, clear) => patch({ child, answers, clear });
  const notes = (q: SignupQuestion) => campQuestionNotes(q, club);
  const per = perChildQuestions(state), once = onceQuestions(state);
  const rows = [
    ...(per.length ? state.children.map(c => ({ key: c.child, child: c.child as string | null, title: Y.childAnswers(c.firstName), who: c.firstName, open: c.open, questions: per, answers: c.answers })) : []),
    ...(once.length ? [{ key: 'once', child: null, title: Y.onceAnswers, who: state.children.length === 1 ? state.children[0].firstName : 'your children', open: state.open, questions: once, answers: state.once }] : []),
  ];
  const foot = state.open ? W.mine.answersUntil(state.lastDay) : campShutWords(state.shut, club);
  return (
    <section>
      <h2 style={{ margin: '0 0 0.5rem', font: 'inherit', fontWeight: 600, color: 'var(--club-text)' }}>{W.mine.answers}</h2>
      <ul className={kit.list} style={{ listStyle: 'none', margin: 0, padding: 0 }} aria-label={W.mine.answers}>
        {rows.map(({ key, ...r }, i) => (
          <AnswerRow key={key} first={i === 0} {...r} filesUrl={`${apiUrl}/files`} club={club} save={save} onlyChanged notes={notes} />
        ))}
        <PhoneRow first={rows.length === 0} phone={state.phone} open={state.open} save={phone => patch({ phone })} />
      </ul>
      <p className={reg.fitDim}>{foot}{state.open && state.questions.some(q => q.health) ? ` ${W.mine.healthTold(club)}` : ''}</p>
    </section>
  );
}

/** The guardian's phone: changed, never emptied (it is how the camp's staff reach them). */
function PhoneRow({ first, phone, open, save }: { first: boolean; phone: string | null; open: boolean; save: (phone: string) => ReturnType<SaveAnswers> }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const go = async () => {
    if (draft === null) return;
    if (draft.trim() === (phone ?? '')) { setDraft(null); return; }
    setSaving(true); setError(null);
    const r = await save(draft);
    setSaving(false);
    if (r) { setError('errors' in r ? r.errors.phone ?? Y.saveFailed : r.failed); return; }
    setDraft(null); setSaved(true);
  };
  return (
    <li style={{ padding: '12px 16px', borderTop: first ? 0 : '1px solid var(--club-line)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', minHeight: '32px' }}>
        <div>
          <strong style={{ color: 'var(--club-text)' }}>{W.mine.phoneRow}</strong>
          <p className={reg.fitDim} style={{ marginTop: 0 }}>{displayPhone(phone) ?? Y.notAnsweredYet}</p>
        </div>
        {open && draft === null && <button type="button" className={reg.linkButton} onClick={() => { setDraft(phone ?? ''); setError(null); setSaved(false); }}>{Y.change}</button>}
      </div>
      {saved && draft === null && <p className={reg.fitDim} role="status">{Y.saved}</p>}
      {draft !== null && (
        <div className={reg.clubBlock}>
          <div className={formKit.field}>
            <label className={formKit.label} htmlFor="ys-phone">{W.form.phone} <span className={formKit.required}>*</span></label>
            <PhoneInput id="ys-phone" className={`${formKit.input}${error ? ` ${formKit.inputError}` : ''}`} autoComplete="tel" maxLength={30} value={draft}
              aria-invalid={!!error} aria-describedby={error ? 'ys-phone-err' : 'ys-phone-help'} onChange={v => { setDraft(v); setError(null); }} />
            <p id="ys-phone-help" className={formKit.hint}>{W.form.phoneHint}</p>
            {error && <p id="ys-phone-err" className={formKit.errorMsg} role="alert">{error}</p>}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={saving} onClick={() => void go()}>{saving ? Y.saving : Y.save}</button>
            <button type="button" className={reg.linkButton} onClick={() => setDraft(null)}>{Y.cancel}</button>
          </div>
        </div>
      )}
    </li>
  );
}
