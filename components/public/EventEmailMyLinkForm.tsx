'use client';

import { useState } from 'react';
import kit from './ClubKit.module.css';
import form from './ClubForm.module.css';
import css from './ClubEventSignup.module.css';
import { EVENT_LINK_WORDS as LW } from '@/lib/club-event-move-words';

/**
 * "EMAIL ME MY LINK" on a club event (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B ruling 6; drawing tab 5). The family
 * types the email it signed up with; if it has a sign-up for this event, its link goes to THAT inbox — never to the screen. The
 * screen says the same thing either way ("Check your inbox", naming the address typed). Two places: the dead-link page (`dead`,
 * open at once under the page's own title and line) and under the event's sign-up box (`box`: "Already signed up? Email me my
 * link", opening in place). House league's form (`EmailMyLinkForm`) is the pattern; the event's words are EVENT_LINK_WORDS.
 */
export default function EventEmailMyLinkForm({ apiUrl, eventName, clubName, variant }: {
  apiUrl: string; eventName: string; clubName: string; variant: 'dead' | 'box';
}) {
  const [open, setOpen] = useState(variant === 'dead');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const id = `event-email-my-link-${variant}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const to = email.trim();
    if (!to) { setError(LW.errEmail); setState('error'); return; }
    setState('sending'); setError('');
    try {
      const res = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: to }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: unknown };
        setError(typeof data.error === 'string' ? data.error : LW.errGeneric);
        setState('error');
        return;
      }
      setSentTo(to);
      setState('sent');
    } catch {
      setError(LW.errGeneric);
      setState('error');
    }
  }

  if (!open) {
    return (
      <p className={css.small}>
        {LW.already}{' '}
        <button type="button" className={css.linkDoor} onClick={() => setOpen(true)}>{LW.door}</button>
      </p>
    );
  }

  if (state === 'sent') {
    const body = LW.sentBody(eventName);
    return (
      <div className={`${kit.card} ${css.person}`} role="status">
        <p className={css.askTitle}>{LW.sentTitle}</p>
        <p className={css.small}>{body.before}<strong>{sentTo}</strong>{body.after}</p>
        <p className={css.small}>{LW.sentNote(clubName)}</p>
        <button type="button" className={css.linkDoor} onClick={() => { setState('idle'); setEmail(''); }}>{LW.tryAgain}</button>
      </div>
    );
  }

  return (
    <div className={`${kit.card} ${css.person}`}>
      <form onSubmit={submit} noValidate>
        <label className={form.label} htmlFor={id}>{LW.emailLabel}</label>
        <input id={id} type="email" inputMode="email" autoComplete="email" required className={form.input} value={email}
          placeholder={LW.emailPlaceholder} onChange={e => setEmail(e.target.value)}
          aria-describedby={state === 'error' ? `${id}-error` : undefined} />
        {state === 'error' && <p id={`${id}-error`} role="alert" className={form.errorMsg}>{error}</p>}
        <div className={css.doors}>
          <button type="submit" disabled={state === 'sending'} className={`${kit.btn} ${kit.btnPrimary} ${kit.btnPhoneFull}`}>
            {state === 'sending' ? LW.sending : LW.door}
          </button>
        </div>
      </form>
    </div>
  );
}
