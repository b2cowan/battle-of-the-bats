'use client';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { isValidEmail } from '@/lib/auth-errors';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useDismissable } from '@/lib/overlay-hooks';
import { OPENING_EMAIL_WORDS as W, type OpeningEmailKind } from '@/lib/opening-email';
import kit from './ClubKit.module.css';
import formKit from './ClubForm.module.css';
import styles from './OpeningEmailButton.module.css';

/** Nothing to listen for: the remembered yes only changes here, and `changed` below carries that. */
const noSubscribe = () => () => {};
function readRemembered(key: string) {
  try { return window.localStorage.getItem(key) === '1'; } catch { return false; /* storage refused: show the button */ }
}

/**
 * "EMAIL ME WHEN IT OPENS" ON A CLUB'S PUBLIC PAGE (Club Website Stage 9, Session 9A; drawing tab 4; q10; /legal MUSTs 2–5).
 *
 * The card's one action, solid: on a house league season page whose Form opens is ahead, and on a club team's tryout page
 * with days and sign-ups off. The page renders this only when `openingEmailOffered` says so (both identity facts, the coming
 * state, the policy switch); `consent` is the exact sentence the server keeps with the sign-up.
 *
 * The window asks for ONE thing, an address, under the consent words: no box, nothing pre-ticked, no name, no child, no phone
 * (MUST 3). A sheet on a phone, a window at a desk. After "Email me" the button gives way, on this device, to the done line
 * (remembered in this browser only). Under it, quietly, "Take my address off" (q10) opens the same window to take it off.
 * Every answer from the server is the same `{ ok: true }` (MUST 5), so this window never learns, and never says, whether an
 * address was waiting.
 */
export default function OpeningEmailButton({ kind, orgSlug, slug, targetId, consent }: {
  kind: OpeningEmailKind;
  orgSlug: string;
  /** The season's slug or the team's slug: the route resolves the page from it with the page's own readers. */
  slug: string;
  /** The season's or program year's id: only the key this browser remembers "done" under. */
  targetId: string;
  consent: string;
}) {
  const storeKey = `fl-opening-email:${kind}:${targetId}`;
  // The server can't know whether this browser already signed up, so it draws the button (the answer for nearly every
  // visitor) and the page never waits on JavaScript to show its action. A browser that did sign up swaps to the done line
  // the moment it hydrates. (It used to draw nothing until then, which left a blank gap on a slow load and a pop-in on a
  // fast one — 2026-12-18.)
  const remembered = useSyncExternalStore(noSubscribe, () => readRemembered(storeKey), () => false);
  const [changed, setChanged] = useState<boolean | null>(null);
  const done = changed ?? remembered;
  const [open, setOpen] = useState<null | 'signup' | 'takeOff'>(null);
  const [toast, setToast] = useState<string | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const takeOffOpener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const finished = (mode: 'signup' | 'takeOff') => {
    try {
      if (mode === 'signup') window.localStorage.setItem(storeKey, '1');
      else window.localStorage.removeItem(storeKey);
    } catch { /* storage refused: the line shows for this visit only */ }
    setChanged(mode === 'signup');
    setOpen(null);
    setToast(mode === 'signup' ? W.doneToast[kind] : W.takeOffDone);
    // The window and (after a sign-up) its opener are gone: focus lands on the take-off link, never on the page's body.
    window.requestAnimationFrame(() => takeOffOpener.current?.focus({ preventScroll: true }));
  };
  // A mistyped address has a way back (/review 9A): the button returns and the window opens again.
  const useDifferent = () => {
    try { window.localStorage.removeItem(storeKey); } catch { /* storage refused */ }
    setChanged(false);
    setOpen('signup');
  };

  return (
    <div className={styles.wrap}>
      {done ? (
        <>
          <p className={styles.done}>{W.done[kind]}</p>
          <button type="button" className={styles.quiet} onClick={useDifferent}>{W.differentAddress}</button>
        </>
      ) : (
        <>
          <button ref={opener} type="button" className={`${kit.btn} ${kit.btnPrimary} ${kit.btnPhoneFull}`} onClick={() => setOpen('signup')}>
            {W.button[kind]}
          </button>
          <p className={styles.under}>{W.under[kind]}</p>
        </>
      )}
      <button ref={takeOffOpener} type="button" className={styles.quiet} onClick={() => setOpen('takeOff')}>{W.takeOff}</button>
      {open && (
        <OpeningEmailWindow
          mode={open}
          kind={kind}
          orgSlug={orgSlug}
          slug={slug}
          consent={consent}
          opener={open === 'signup' ? opener : takeOffOpener}
          onClose={() => setOpen(null)}
          onDone={finished}
        />
      )}
      <div className={styles.toastSlot} role="status" aria-live="polite">
        {toast && <div className={styles.toast}>{toast}</div>}
      </div>
    </div>
  );
}

function OpeningEmailWindow({ mode, kind, orgSlug, slug, consent, opener, onClose, onDone }: {
  mode: 'signup' | 'takeOff';
  kind: OpeningEmailKind;
  orgSlug: string;
  slug: string;
  consent: string;
  opener: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onDone: (mode: 'signup' | 'takeOff') => void;
}) {
  const isPhone = useIsPhone();
  const titleId = useId();
  const inputId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [trap, setTrap] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { onClose(); opener.current?.focus({ preventScroll: true }); };

  useEffect(() => { inputRef.current?.focus({ preventScroll: true }); }, []);
  useDismissable(true, panelRef, () => { if (!busy) onClose(); }, () => { if (!busy) close(); });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const typed = email.trim();
    if (!isValidEmail(typed) || typed.length > 254) { setError(W.invalid); inputRef.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/opening-email/${mode === 'signup' ? 'sign-up' : 'take-off'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, orgSlug, slug, email: typed, website: trap }),
      });
      if (!res.ok) throw new Error(String(res.status));
      onDone(mode);
    } catch {
      setError(W.failed);
      setBusy(false);
    }
  };

  const title = mode === 'signup' ? W.button[kind] : W.takeOff;
  return (
    <>
      <div className={styles.dim} aria-hidden="true" />
      <div
        ref={panelRef}
        className={isPhone ? styles.sheet : styles.window}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {isPhone && <div className={styles.grab} aria-hidden />}
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>{title}</h2>
          <button type="button" className={styles.close} aria-label={W.close} onClick={close} disabled={busy}>
            <X size={20} aria-hidden />
          </button>
        </div>
        <form onSubmit={e => void submit(e)} noValidate>
          <div className={formKit.field}>
            <label className={formKit.label} htmlFor={inputId}>{W.label}</label>
            <input
              ref={inputRef}
              id={inputId}
              className={`${formKit.input}${error === W.invalid ? ` ${formKit.inputError}` : ''}`}
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={e => { setEmail(e.target.value); if (error) setError(null); }}
              aria-invalid={error === W.invalid || undefined}
              aria-describedby={`${inputId}-words${error ? ` ${inputId}-err` : ''}`}
            />
            {error && <p id={`${inputId}-err`} className={formKit.errorMsg} role="alert">{error}</p>}
          </div>
          <p id={`${inputId}-words`} className={styles.consent}>{mode === 'signup' ? consent : W.takeOffLead}</p>
          {/* The trap: robots fill every field; people never see this one. */}
          <div className={styles.trap} aria-hidden="true">
            <label htmlFor={`${inputId}-website`}>Website</label>
            <input id={`${inputId}-website`} name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} />
          </div>
          <div className={styles.actions}>
            <button type="button" className={`${kit.btn} ${kit.btnSecondary}`} onClick={close} disabled={busy}>{W.cancel}</button>
            <button type="submit" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy}>
              {busy ? W.sending : mode === 'signup' ? W.submit : W.takeOffSubmit}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
