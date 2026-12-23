'use client';
/**
 * A CAMP INSTRUCTOR ACCEPTS THEIR INVITE (Board Ready Stage 7 Session 5; drawing tab 8, C12b, C23 as ruled 2026-12-21). The
 * house-league coach's accept page, state for state: signed in as the invited address (tick and accept), signed in as someone
 * else (sign out and continue), an account that exists (sign in), none yet (set a password). Every accept carries "I am 18 or
 * older." — the club confirmed it, the person confirms it again. It says up front that health openings are recorded. No club
 * membership is made; it opens the instructor's phone page. The drawing showed it in the club's colours; it ships in the coach
 * accept page's own frame (the consumer sign-in shell), as every invite page does.
 *
 * `?invite={id}` in place of `?token=` is the card on Home and Today (owner 2026-12-22): the same page and the same tick, for the
 * signed-in person the invite is addressed to. Signed out since, it asks for a sign-in that comes back here.
 */
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import LoadingState from '@/components/shared/LoadingState';
import TermsTickRow, { useTermsTick } from '@/components/legal/TermsTickRow';
import { AccountFields, StartColumn, StartFoot, StartHead, accountForm, type AccountValues } from '@/components/auth/AccountForm';
import { accountExistsSignInHref } from '@/lib/auth-errors';
import { STAFF_WORDS } from '@/lib/club-camp-staff-words';
import { formatEventDateRange } from '@/lib/timezone';
import css from './AcceptCampInstructor.module.css';

const A = STAFF_WORDS.accept;

interface InviteInfo {
  status: 'pending' | 'accepted' | 'removed';
  expired: boolean;
  invitedEmail: string;
  firstName: string;
  lastName: string;
  campName: string;
  orgName: string;
  sessions: string;
  firstDay: string | null;
  lastDay: string | null;
  lastSession: string;
  path: string | null;
}

function AgeTick({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={css.tick}>
      <input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} />
      <span>{A.ageTick}</span>
    </label>
  );
}

function AcceptForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  // From the card: the line's id. The token wins when both are given (the emailed link is the stronger proof).
  const staffId = token ? '' : (params.get('invite') ?? '');
  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);
  const [fatal, setFatal] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [aged, setAged] = useState(false);
  const terms = useTermsTick();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Not an error: the account waits on its email link (a hint, never the red line).
  const [notice, setNotice] = useState('');
  // From the card and signed out since: sign in, then come back here.
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const query = token ? `token=${encodeURIComponent(token)}` : `invite=${encodeURIComponent(staffId)}`;
  const self = `/auth/accept-camp-instructor?${query}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token && !staffId) { setFatal(A.missing); setLoading(false); return; }
      try {
        const res = await fetch(`/api/auth/accept-camp-instructor?${query}`, { cache: 'no-store' });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.status === 401 && staffId) { setNeedsSignIn(true); return; }
        if (!res.ok) { setFatal(json.error ?? (token ? A.bad : A.badCard)); return; }
        setInvite(json.invite);
        setFirstName(json.invite?.firstName ?? '');
        setLastName(json.invite?.lastName ?? '');
        setSignedIn(!!json.signedIn);
        setSignedInEmail(json.signedInEmail ?? null);
        setAccountExists(!!json.accountExists);
      } catch {
        if (!cancelled) setFatal(A.bad);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [token, staffId, query]);

  async function acceptForSignedInUser() {
    if (!aged) { setError(A.noAge); return; }
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/auth/accept-camp-instructor', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(token ? { token, ageTicked: true } : { invite: staffId, ageTicked: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setError(json.error ?? A.failed); setBusy(false); return; }
      router.push(json.path);
      router.refresh();
    } catch {
      setError(A.failed); setBusy(false);
    }
  }

  async function createAccountAndAccept(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) { setError(STAFF_WORDS.say.noName); return; }
    if (!aged) { setError(A.noAge); return; }
    if (terms.missing) { setError(terms.missing); return; }
    setBusy(true); setError('');
    const email = invite?.invitedEmail ?? '';
    const signup = await fetch('/api/auth/coach-signup', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email, password, firstName: firstName.trim(), lastName: lastName.trim(), inviteToken: token,
        ...(terms.on ? { ...terms.fields, termsDoor: 'camp_instructor_invite' } : {}),
      }),
    });
    const signupData = await signup.clone().json().catch(() => ({}));
    const termsLine = terms.refusal(signupData);
    if (termsLine) { setError(termsLine); setBusy(false); return; }
    if (signup.status === 409) { router.push(accountExistsSignInHref(self, email)); return; }
    if (!signup.ok) {
      const j = await signup.json().catch(() => ({}));
      setError(j.error ?? A.failed); setBusy(false); return;
    }
    const created = await signup.json().catch(() => ({})) as { requiresEmailVerification?: boolean };
    if (created.requiresEmailVerification) {
      setNotice(A.verify(email));
      setBusy(false);
      return;
    }
    const { signIn } = await import('@/lib/auth');
    const { error: signInErr, handedOff } = await signIn(email, password);
    if (handedOff) return; // two-step is on: the code step finishes the sign-in and returns here
    if (signInErr) { setError(A.signInFailed); setBusy(false); return; }
    await acceptForSignedInUser();
  }

  async function switchAccount() {
    const { signOut } = await import('@/lib/auth');
    await signOut();
    window.location.reload();
  }

  if (loading) return <StartColumn><LoadingState label={A.loading} /></StartColumn>;
  if (needsSignIn) {
    return (
      <StartColumn>
        <StartHead title={A.signInTitle} />
        <Link href={`/auth/login?next=${encodeURIComponent(self)}`} className={accountForm.primary}>{A.signInToAccept}</Link>
      </StartColumn>
    );
  }
  if (fatal || !invite) return <StartColumn><StartHead title={A.badTitle} sub={fatal || A.bad} /></StartColumn>;
  if (invite.status === 'accepted') {
    return (
      <StartColumn>
        <StartHead title={A.usedTitle} sub={A.used} />
        <Link href={invite.path ?? '/auth/login'} className={accountForm.primary}>{A.openSessions}</Link>
        <p className={accountForm.hint}>{A.keepIt}</p>
      </StartColumn>
    );
  }
  if (invite.expired || invite.status !== 'pending') return <StartColumn><StartHead title={A.goneTitle} sub={A.gone(invite.orgName || 'the club')} /></StartColumn>;

  const club = invite.orgName || 'The club';
  const when = formatEventDateRange(invite.firstDay, invite.lastDay, false) ?? '';
  const title = A.title(invite.campName);
  const line = A.line(club, invite.sessions, when);
  const ends = A.ends(invite.lastSession || invite.sessions, club);
  const setField: Record<keyof AccountValues, (value: string) => void> = {
    firstName: setFirstName, lastName: setLastName, email: () => {}, password: setPassword,
  };
  const loginHref = `/auth/login?next=${encodeURIComponent(self)}&email=${encodeURIComponent(invite.invitedEmail)}`;
  const mismatch = signedIn && !!signedInEmail && signedInEmail.trim().toLowerCase() !== invite.invitedEmail;

  if (mismatch) {
    return (
      <StartColumn>
        <StartHead title={A.otherTitle} sub={A.other(invite.invitedEmail, signedInEmail!)} />
        <button type="button" className={accountForm.primary} onClick={switchAccount}>{A.switchTo(invite.invitedEmail)}</button>
      </StartColumn>
    );
  }
  if (signedIn) {
    return (
      <StartColumn>
        <StartHead title={title} sub={line} />
        <div className={accountForm.form}>
          <div className={css.box}>
            <span className={css.boxLabel}>{A.signedInAs(signedInEmail ?? invite.invitedEmail)}</span>
            <AgeTick on={aged} onChange={v => { setAged(v); setError(''); }} />
          </div>
          {error && <p className={accountForm.error} role="alert">{error}</p>}
          <button type="button" className={accountForm.primary} disabled={busy} onClick={acceptForSignedInUser}>
            {busy ? A.opening : A.accept}
          </button>
          <p className={accountForm.hint}>{ends}</p>
        </div>
      </StartColumn>
    );
  }
  if (accountExists) {
    return (
      <StartColumn>
        <StartHead title={title} sub={<>{line} {A.welcomeBack(invite.invitedEmail)}</>} />
        <Link href={loginHref} className={accountForm.primary}>{A.signInToAccept}</Link>
        <StartFoot>
          <p>Can&apos;t remember your password?{' '}<Link href="/auth/forgot-password" className={accountForm.footLink}>Reset it</Link></p>
        </StartFoot>
      </StartColumn>
    );
  }
  return (
    <StartColumn>
      <StartHead title={title} sub={`${line} ${A.setPassword}`} />
      <form onSubmit={createAccountAndAccept} className={accountForm.form}>
        <AccountFields
          idPrefix="ci"
          values={{ firstName, lastName, email: invite.invitedEmail, password }}
          onChange={(field, value) => setField[field](value)}
          email={false}
        />
        <AgeTick on={aged} onChange={v => { setAged(v); setError(''); }} />
        <TermsTickRow tick={terms} id="ci-terms" />
        {error && <p className={accountForm.error} role="alert">{error}</p>}
        {notice && <p className={accountForm.hint} role="status">{notice}</p>}
        <button type="submit" className={accountForm.primary} disabled={busy || terms.blocked}>
          {busy ? A.opening : A.createAndAccept}
        </button>
        <p className={accountForm.hint}>{ends}</p>
      </form>
      <StartFoot legal>
        <p>Already have an account?{' '}<Link href={loginHref} className={accountForm.footLink}>Sign in</Link></p>
      </StartFoot>
    </StartColumn>
  );
}

export default function AcceptCampInstructor() {
  return (
    <Suspense fallback={<StartColumn><LoadingState label={A.loading} /></StartColumn>}>
      <AcceptForm />
    </Suspense>
  );
}
