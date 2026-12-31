'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import LoadingState from '@/components/shared/LoadingState';
import ChoicePair from '@/components/shared/ChoicePair';
import TermsTickRow, { useTermsTick } from '@/components/legal/TermsTickRow';
import SublinedChoice from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import { AccountFields, EmailField, StartColumn, StartFoot, StartHead, accountForm, type AccountValues } from '@/components/auth/AccountForm';
import {
  COACHES_TOURNAMENTS_PATH,
  normalizeCoachPortalNext,
} from '@/lib/coaches-portal-routes';
import { alreadyRegisteredLine, differentTeamSentence, isChoosableTeam, whoRegistersSentence, type RegistrableTeam } from '@/lib/registrable-teams';
import { accountExistsSignInHref } from '@/lib/auth-errors';
import joinStyles from './join.module.css';
import VerifyEmailSent from '@/components/auth/VerifyEmailSent';
import ResendLink from '@/components/auth/ResendLink';

/** The pair on Choose a team profile: an existing Coaches Portal team, or a new team profile. */
const LINK_MODE_OPTIONS = [
  { value: 'existing', label: 'Existing team' },
  { value: 'new', label: 'New team' },
] as const satisfies readonly { value: 'new' | 'existing'; label: string }[];

type PendingRegistration = {
  id: string;
  name: string;
  coach: string | null;
};

/**
 * Best-effort split of a single contact name into first / last for account-creation
 * prefill ONLY. The public register form keeps one flexible "Coach / Contact Name"
 * field (teams.coach) — this never writes back to it; it just seeds the name fields a
 * coach can edit. First token → first name, remainder → last name.
 */
function splitFullName(full: string): [string, string] {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return ['', ''];
  if (parts.length === 1) return [parts[0], ''];
  return [parts[0], parts.slice(1).join(' ')];
}

function JoinForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  // No address rides in this page's link (Signed-in family accounts Stage 2, Part 3): a signed-in coach is known by their
  // session, and a signed-out one is asked for the email they registered with (the "Open your team" step).
  const nextParam  = normalizeCoachPortalNext(searchParams.get('next'), COACHES_TOURNAMENTS_PATH);
  const fromReg    = searchParams.get('registered') === '1';
  const registrationId = searchParams.get('registrationId') ?? '';
  // Back from the verification link (verify every sign-up, 2026-10-16).
  const verifiedParam = searchParams.get('verified') === '1';
  const [firstNameInit, lastNameInit] = splitFullName(searchParams.get('coach') ?? '');

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  // The Terms box (step 6.3, §20 (1)): nothing while the legal pages are off.
  const terms = useTermsTick();
  const [firstName, setFirstName] = useState(firstNameInit);
  const [lastName, setLastName]   = useState(lastNameInit);
  // Back from "Use a different email": the form opens with the cursor in the email field.
  const [changingEmail, setChangingEmail] = useState(false);
  // "Create a new account" from "You're already set up": the form opens with the cursor in the first name.
  const [startingFresh, setStartingFresh] = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  // Verify every sign-up (owner 2026-10-16): the address the link went to, while the card says "check your email".
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  // The one auto-link request a return from the verification link may send (see the session effect).
  const autoLinkRef = useRef<Promise<Response> | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  // The same team list the registration form shows (D1, owner 2026-10-13; `lib/registrable-teams.ts`):
  // a Premium team under its portal's name, tagged, first — offered to its staff by the Register for
  // tournaments permission, not by membership of the free team underneath. Locked ones (staff without
  // the switch) are not choosable here either; the line under the list says who can.
  // null = the list could not be loaded — never read as "no teams", which would leave only New Team (F4).
  const [registrableTeams, setRegistrableTeams] = useState<RegistrableTeam[] | null>([]);
  // A team already in this entry's tournament is not choosable either (one team, one entry at the claim — owner
  // 2026-10-16): it gets its own line under the list, as a locked one does, naming where it already is.
  const basicCoachTeams = (registrableTeams ?? []).filter(isChoosableTeam);
  const lockedTeams = (registrableTeams ?? []).filter(t => t.locked && !t.alreadyIn);
  const alreadyInTeams = (registrableTeams ?? []).filter(t => t.alreadyIn);
  // Every Coaches Portal team, choosable or not: while one exists, New Team (or Continue, when nothing can be
  // chosen) files this entry under a free team that portal never shows — the line says so (E3, owner 2026-10-19).
  const portalTeams = (registrableTeams ?? []).filter(t => t.isPortalTeam);
  const [pendingRegistration, setPendingRegistration] = useState<PendingRegistration | null>(null);
  const [linkMode, setLinkMode] = useState<'new' | 'existing'>('new');
  const [selectedBasicTeamId, setSelectedBasicTeamId] = useState('');
  const [checkingSession, setCheckingSession] = useState(Boolean(registrationId));
  const [redirecting, setRedirecting] = useState(false);
  // Signed-out + an existing account for this registration's email → offer sign-in, not a
  // redundant second "create account" form (the merged register+account flow already made it).
  // `waiting`: the account exists but its email was never confirmed (the registration email was lost or unopened), so
  // "sign in" would fail with "Confirm your email first" — this page offers the link again instead.
  const [existingAccount, setExistingAccount] = useState<{ teamName: string; waiting: boolean } | null>(null);
  // Signed-out with a registration: the address the visitor typed is the one this registration was made with (checked by
  // the server). Until then the page asks for it; after it, Sign in (an account exists) or Create account (none yet).
  const [addressConfirmed, setAddressConfirmed] = useState(false);
  const [checkingAddress, setCheckingAddress] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSignedInCoach() {
      if (!registrationId) return;
      setCheckingSession(true);
      try {
        const { getUser } = await import('@/lib/auth');
        const user = await getUser();
        if (!user?.email) {
          // No session: the page asks which email this registration was made with (handleCheckAddress) before it says
          // anything about an account, so the answer is scoped to the registration's own email, not an enumeration oracle.
          if (!cancelled) setCheckingSession(false);
          return;
        }

        const res = await fetch(`/api/coaches/basic-teams?registrationId=${encodeURIComponent(registrationId)}`, { cache: 'no-store' });
        if (!res.ok) {
          if (!cancelled) setCheckingSession(false);
          return;
        }

        const data = await res.json() as {
          user?: { email?: string };
          registrableTeams?: RegistrableTeam[] | null;
          pendingRegistration?: PendingRegistration | null;
          alreadyLinked?: boolean;
        };

        if (cancelled) return;
        // Already linked to this account → skip the "choose team" interstitial and go straight
        // to the team record (the email footer / acceptance button drive returning coaches here).
        // A Premium team's entry — including one a staff member registered — is forwarded by that
        // record to the portal's own (B6, 2026-10-13).
        if (data.alreadyLinked) {
          setRedirecting(true);
          router.replace(nextParam);
          return;
        }
        const teams = data.registrableTeams === undefined ? [] : data.registrableTeams;
        // Back from the verification link with no team to choose: link it as a new team profile and open it — the
        // same result today's Create Account reached in one step (owner drawings, screen 4). Only on a list that
        // LOADED (null = could not load, never "no teams"), and one request per visit: a re-run of this effect
        // awaits the request already sent rather than making a second team profile.
        if (verifiedParam && teams !== null && !teams.some(isChoosableTeam)) {
          autoLinkRef.current ??= fetch('/api/coaches/basic-teams', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ registrationId, basicCoachTeamId: null }),
          });
          const linked = await autoLinkRef.current;
          if (linked.ok && !cancelled) {
            setRedirecting(true);
            router.replace(nextParam);
            return;
          }
        }
        setSignedInEmail(data.user?.email ?? user.email);
        setEmail(data.user?.email ?? user.email);
        setRegistrableTeams(teams);
        setPendingRegistration(data.pendingRegistration ?? null);
        if ((teams ?? []).some(isChoosableTeam)) setLinkMode('existing');
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    }

    loadSignedInCoach();
    return () => {
      cancelled = true;
    };
  }, [registrationId, router, nextParam, verifiedParam]);

  /** Signed out, with a registration: is the typed address the one it was made with, and does that coach have an account? */
  async function handleCheckAddress(e: React.FormEvent) {
    e.preventDefault();
    if (checkingAddress) return;
    setError('');
    const typed = email.trim().toLowerCase();
    if (!typed) {
      setError('Enter the email you registered with.');
      return;
    }
    setCheckingAddress(true);
    try {
      const res = await fetch(
        `/api/coaches/registration-account-status?registrationId=${encodeURIComponent(registrationId)}&email=${encodeURIComponent(typed)}`,
        { cache: 'no-store' },
      );
      const status = await res.json().catch(() => ({})) as { matches?: boolean; accountExists?: boolean; accountWaiting?: boolean; teamName?: string; error?: string };
      if (!res.ok) {
        setError(status.error ?? 'We couldn’t check that just now. Please try again.');
        return;
      }
      if (!status.matches) {
        setError('That isn’t the email this registration was made with. Use the address you registered with.');
        return;
      }
      setEmail(typed);
      if (status.accountExists) setExistingAccount({ teamName: status.teamName ?? '', waiting: !!status.accountWaiting });
      setAddressConfirmed(true);
    } catch {
      setError('We couldn’t check that just now. Please try again.');
    } finally {
      setCheckingAddress(false);
    }
  }

  async function linkRegistrationToTeam(basicCoachTeamId?: string | null) {
    if (!registrationId) return;

    const res = await fetch('/api/coaches/basic-teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationId, basicCoachTeamId: basicCoachTeamId ?? null }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({})) as { error?: string };
      throw new Error(data.error ?? 'Could not link this registration to your Coaches Portal.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!firstName.trim() || !lastName.trim()) {
      setError('Enter your first and last name.');
      return;
    }
    // The button is off until the tick (terms.blocked); this is the backstop — without the tick nothing is sent.
    if (terms.missing) {
      setError(terms.missing);
      return;
    }

    setLoading(true);

    const res = await fetch('/api/auth/coach-signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        // Where the verification link returns: this page, signed in, which links the registration.
        next: verifyReturnPath(),
        ...terms.fields,
      }),
    });
    const data = await res.json().catch(() => ({})) as { error?: string; requiresEmailVerification?: boolean };

    // The Terms refusal first: its "the terms changed" twin is a 409 too, and is not "this email has an account".
    const termsLine = terms.refusal(data);
    if (termsLine) {
      setError(termsLine);
      setLoading(false);
      return;
    }
    if (res.status === 409) {
      const nextAfterLogin = registrationId
        ? `/coaches/join?registered=1&registrationId=${encodeURIComponent(registrationId)}&next=${encodeURIComponent(nextParam)}`
        : nextParam;
      router.push(accountExistsSignInHref(nextAfterLogin, email.trim()));
      return;
    }

    if (!res.ok) {
      setError(data.error ?? 'Account could not be created. Please try again.');
      setLoading(false);
      return;
    }
    if (data.requiresEmailVerification) {
      setPassword('');
      setVerifyEmail(email.trim().toLowerCase());
      setLoading(false);
      return;
    }

    const { signIn } = await import('@/lib/auth');
    const { error: signInErr, handedOff } = await signIn(email.trim().toLowerCase(), password);
    if (handedOff) return; // two-step is on: the code step finishes the sign-in and returns here
    if (signInErr) {
      setError('Account created but sign-in failed. Try signing in from the login page.');
      setLoading(false);
      return;
    }

    if (registrationId) {
      try {
        await linkRegistrationToTeam(null);
      } catch (linkErr) {
        setError(linkErr instanceof Error ? linkErr.message : 'Account created, but team linking failed.');
        setLoading(false);
        return;
      }
    }

    router.push(nextParam);
    router.refresh();
  }

  /** Back from the verification link: this page, signed in, for this registration (or the portal when there is none). */
  function verifyReturnPath(): string {
    return registrationId
      ? `/coaches/join?registered=1&registrationId=${encodeURIComponent(registrationId)}&next=${encodeURIComponent(nextParam)}&verified=1`
      : nextParam;
  }

  async function handleLinkSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (linkMode === 'existing' && basicCoachTeams.length > 0 && !selectedBasicTeamId) {
        throw new Error('Select a team, or create a new team profile.');
      }
      await linkRegistrationToTeam(linkMode === 'existing' ? selectedBasicTeamId : null);
      router.push(nextParam);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not finish linking this registration.');
      setLoading(false);
    }
  }

  async function handleSwitchAccount() {
    const { signOut } = await import('@/lib/auth');
    await signOut();
    // Reload the same invite URL, now signed-out: the signed-out flow re-runs and asks which email
    // this registration was made with, then offers sign-in / create-account, instead of dead-ending.
    window.location.reload();
  }

  const setField: Record<keyof AccountValues, (value: string) => void> = {
    firstName: setFirstName, lastName: setLastName, email: setEmail, password: setPassword,
  };

  // The address in the sign-in hand-off is the one this visitor typed on this page (a pre-fill for the next screen, never a
  // link we send): the page's own link carries none.
  const typedAddress = addressConfirmed || verifyEmail ? email.trim().toLowerCase() : '';
  const loginNext = registrationId
    ? `/coaches/join?registered=1&registrationId=${encodeURIComponent(registrationId)}&next=${encodeURIComponent(nextParam)}`
    : nextParam;
  const loginHref = `/auth/login?next=${encodeURIComponent(loginNext)}${typedAddress ? `&email=${encodeURIComponent(typedAddress)}` : ''}`;

  if (checkingSession || redirecting) {
    return (
      <StartColumn>
        <LoadingState label={redirecting ? 'Loading your team…' : 'Loading your account…'} />
      </StartColumn>
    );
  }

  // Signed-out, but this registration's coach already has an account (merged register+account
  // flow, or a returning coach on a new device). Offer SIGN IN — don't re-collect name/password.
  // Sign-in lands straight on the team record (nextParam = /coaches/tournaments/{id}).
  // A waiting account cannot sign in yet (it says "Confirm your email first"), so "your account is ready" would be false:
  // one screen with the resend, which opens this page signed in and files the registration.
  if (existingAccount?.waiting && registrationId) {
    const waitingLoginHref = `/auth/login?next=${encodeURIComponent(loginNext)}${typedAddress ? `&email=${encodeURIComponent(typedAddress)}` : ''}`;
    return (
      <StartColumn>
        <StartHead
          title="Confirm your email"
          sub={existingAccount.teamName
            ? <>Your account for <strong>{existingAccount.teamName}</strong> is waiting for you to confirm your email. Send yourself the link, then open it.</>
            : <>Your account is waiting for you to confirm your email. Send yourself the link, then open it.</>}
        />
        <div className={accountForm.waitBlock}>
          <p className={accountForm.callout} role="status">For <strong>{email}</strong>.</p>
          <ResendLink
            email={email}
            next={verifyReturnPath()}
            classes={{ button: accountForm.secondary, sent: accountForm.sentAgain, error: accountForm.errorText }}
          />
          <StartFoot legal>
            <p>Already confirmed? <Link href={waitingLoginHref} className={accountForm.footLink}>Sign in</Link></p>
          </StartFoot>
        </div>
      </StartColumn>
    );
  }

  if (existingAccount && registrationId) {
    // Back to THIS page after sign-in (loginNext), not straight to the portal: this page is what files the registration
    // under the coach's team. Going straight on left it unfiled, so the portal's Tournaments list read "none yet"
    // (dev walk 2026-11-03). Already filed, this page forwards to `next` at once.
    const existingLoginHref = `/auth/login?next=${encodeURIComponent(loginNext)}${typedAddress ? `&email=${encodeURIComponent(typedAddress)}` : ''}`;
    return (
      <StartColumn>
        <StartHead
          title="You're already set up"
          sub={existingAccount.teamName
            ? <>Your Coaches Portal account is ready. Sign in to see <strong>{existingAccount.teamName}</strong> and track its status.</>
            : <>Your Coaches Portal account is ready. Sign in to see your team and track its status.</>}
        />
        <Link href={existingLoginHref} className={accountForm.primary}>Sign in to your Coaches Portal</Link>
        <StartFoot legal>
          <p>
            Not you, or need a different account?{' '}
            <button type="button" className={accountForm.footLink} onClick={() => { setExistingAccount(null); setStartingFresh(true); }}>
              Create a new account
            </button>
          </p>
        </StartFoot>
      </StartColumn>
    );
  }

  // Signed in, but this session can't reach the invited registration (no pending registration
  // resolved) — the classic "already signed in as a DIFFERENT coach than the invite is addressed
  // to". The link POST would 403 with a cryptic "not linked to your signed-in email" and the
  // interstitial's subtitle silently degrades to the generic "This registration". Detect it and
  // offer to switch accounts instead of showing a doomed "Choose a team profile" form. It never names the
  // address the registration was made with: the link does not carry it, and a forwarded link must not reveal it.
  const signedInMismatch =
    Boolean(signedInEmail) &&
    Boolean(registrationId) &&
    !pendingRegistration;

  if (signedInMismatch) {
    return (
      <StartColumn>
        <StartHead
          title="You're signed in as a different account"
          sub={<>You&apos;re signed in as <strong>{signedInEmail}</strong>, which isn&apos;t linked to this registration.</>}
        />
        <button type="button" className={accountForm.primary} onClick={handleSwitchAccount}>
          Sign out &amp; use a different account
        </button>
        <StartFoot legal>
          <p>
            <Link href={nextParam} className={accountForm.footLink}>Stay signed in as {signedInEmail}</Link>
          </p>
        </StartFoot>
      </StartColumn>
    );
  }

  if (signedInEmail && registrationId) {
    return (
      <StartColumn>
        <StartHead
          title="Choose a team profile"
          sub={<>{pendingRegistration?.name ?? 'This registration'} will appear in your Coaches Portal.</>}
        />

        <form onSubmit={handleLinkSubmit} className={accountForm.form}>
          {basicCoachTeams.length > 0 && (
            <div className={accountForm.field}>
              <span className={accountForm.label} id="join-team-choice">Coaches Portal team</span>
              <ChoicePair
                labelledBy="join-team-choice"
                describedBy={portalTeams.length > 0 ? 'join-new-team-consequence' : undefined}
                value={linkMode}
                options={LINK_MODE_OPTIONS}
                onChange={mode => {
                  setLinkMode(mode);
                  if (mode === 'new') setSelectedBasicTeamId('');
                }}
                disabled={loading}
              />
              {/* What New team makes (E3, owner H1–H3 2026-10-19): under the pair and OUTSIDE the Existing team
                  branch, so it shows before any tap and stays put when New team is tapped. The form's own
                  sentence, from its one home; the pair is the old form's F4 shape, which made the original case. */}
              {portalTeams.length > 0 && (
                <p className={joinStyles.consequence} id="join-new-team-consequence">
                  <strong>New team</strong> — {differentTeamSentence(portalTeams)}
                </p>
              )}
              {linkMode === 'existing' && (
                // The field draws its own chevron. No team picked is refused in words when the form is sent.
                <SublinedChoice
                  id="join-existing-team"
                  label="Existing team"
                  variant="toolbar"
                  triggerClassName={`${accountForm.select} ${shared.convChoiceToolbarField}`}
                  caret={false}
                  placeholder="Select a team"
                  value={selectedBasicTeamId || null}
                  onChange={setSelectedBasicTeamId}
                  disabled={loading}
                  options={basicCoachTeams.map(team => ({ value: team.basicCoachTeamId, name: team.name, sub: team.isPortalTeam ? 'Coaches Portal' : '' }))}
                />
              )}
            </div>
          )}

          {/* A Premium team this person is on the staff of without the Register for tournaments
              switch: named, with who can file it, so its absence from the list never reads as
              "make a new team" (F5). A select cannot carry a greyed row, so it is a line here. */}
          {lockedTeams.map(team => (
            <p key={team.basicCoachTeamId} className={accountForm.hint}>
              <strong>{team.name}</strong> · Coaches Portal — {whoRegistersSentence(team)}
            </p>
          ))}
          {alreadyInTeams.map(team => (
            <p key={team.basicCoachTeamId} className={accountForm.hint}>
              <strong>{team.name}</strong> — {alreadyRegisteredLine(team.name, team.alreadyIn!)}
            </p>
          ))}
          {/* The second route (E3, H3): nothing to choose, but a Coaches Portal team exists — locked for this
              person, or already in this tournament — so Continue alone files the entry under a new free team.
              The same sentence, directly above the button it describes. Warn, never block (E3). */}
          {basicCoachTeams.length === 0 && portalTeams.length > 0 && (
            <p className={joinStyles.consequence}>
              <strong>Continue</strong> — {differentTeamSentence(portalTeams)}
            </p>
          )}

          {registrableTeams === null && (
            <p className={accountForm.error} role="alert">We couldn’t load your teams just now, so we won’t guess. Reload the page to choose one.</p>
          )}
          {error && <p className={accountForm.error} role="alert">{error}</p>}

          <button type="submit" className={accountForm.primary} disabled={loading || registrableTeams === null}>
            {loading ? 'Linking…' : 'Continue'}
          </button>
        </form>
      </StartColumn>
    );
  }

  // Signed out, with a registration: ask which email it was made with before anything else (Signed-in family accounts
  // Stage 2, Part 3, ask 2 = A; the drawing's "Open your team"). The link carries no address, so this box is how the page
  // knows whether to offer Sign in or Create account. A coach already signed in on this device never sees it.
  if (registrationId && !addressConfirmed) {
    return (
      <StartColumn>
        <StartHead
          title="Open your team"
          sub="Enter the email you registered with. We’ll take you to sign in, or set up your account if you don’t have one yet."
        />
        <form onSubmit={handleCheckAddress} className={accountForm.form}>
          <EmailField id="join-registered-email" value={email} onChange={setEmail} disabled={checkingAddress} autoFocus />
          {error && <p className={accountForm.error} role="alert">{error}</p>}
          <button type="submit" className={accountForm.primary} disabled={checkingAddress}>
            {checkingAddress ? 'Checking…' : 'Continue'}
          </button>
        </form>
      </StartColumn>
    );
  }

  // Signed out: the one account step (The first look, Ask 5a, 2026-10-19), in the app's frame. "Registration
  // submitted" keeps its job in the sub line: the organizer's entry went through, and the account follows it.
  return (
    <StartColumn>
      <StartHead
        title="Create your account"
        sub={fromReg
          ? 'Your registration is in. Your account shows its status, schedule and results.'
          : 'Your account shows your team’s registrations, schedule and results.'}
      />

      {verifyEmail ? (
        <VerifyEmailSent
          tone="start"
          email={verifyEmail}
          lead={<>Your account is almost ready. Open the link we sent to confirm your email. It brings you straight to your team&apos;s registration.</>}
          after={<>Open it on any phone or computer.</>}
          resendNext={verifyReturnPath()}
          onChangeEmail={() => { setVerifyEmail(null); setChangingEmail(true); }}
          signInHref={loginHref}
        />
      ) : (
        <>
          <form onSubmit={handleSubmit} className={accountForm.form}>
            <AccountFields
              idPrefix="join"
              values={{ firstName, lastName, email, password }}
              onChange={(field, value) => setField[field](value)}
              autoFocus={changingEmail ? 'email' : startingFresh ? 'firstName' : undefined}
            />
            <TermsTickRow tick={terms} id="join-terms" />

            {error && <p className={accountForm.error} role="alert">{error}</p>}

            <button type="submit" className={accountForm.primary} disabled={loading || terms.blocked}>
              {loading ? 'Creating…' : 'Create account'}
            </button>
          </form>

          <StartFoot legal>
            <p>
              Already have an account?{' '}
              <Link href={loginHref} className={accountForm.footLink}>Sign in</Link>
            </p>
          </StartFoot>
        </>
      )}
    </StartColumn>
  );
}

export default function CoachesJoinPage() {
  return (
    <Suspense fallback={<StartColumn><LoadingState label="Loading your account…" /></StartColumn>}>
      <JoinForm />
    </Suspense>
  );
}
