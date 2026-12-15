'use client';
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { RESET_RETURN_KEY, registrationReturnPath, signInHrefFor, stampResetReturn } from '@/lib/consumer-routes';
import { expiredResetLinkHref } from '@/lib/auth-errors';
import { authActionLink } from '@/lib/auth-action-link';
import { StartColumn, StartFoot, StartHead, accountForm } from '@/components/auth/AccountForm';
import LoadingState from '@/components/shared/LoadingState';

/** The one loading line while the URL is read, and while a broken link is on its way to the forgot screen. */
const LOADING = <StartColumn><LoadingState label="Loading password reset…" /></StartColumn>;

/** THE RESET TAP PAGE (The first look 2c, U4 screen 4): the Continue page again, for the reset email. */
function ResetConfirmInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const link = authActionLink(searchParams.get('link'));
  // A reset started from a registration form returns there (Register Your Existing Team, Stage 1).
  const returnTo = registrationReturnPath(searchParams.get('next'));

  // U4: a broken link has no screen of its own — the forgot screen with the expired-link notice, keeping the registration.
  useEffect(() => {
    if (!link) router.replace(expiredResetLinkHref(returnTo));
  }, [link, returnTo, router]);

  if (!link) return LOADING;

  return (
    <StartColumn>
      <StartHead title="Reset your password" sub="One tap and you can choose a new password." />
      <div className={accountForm.form}>
        {/* onClick-only navigation — no href — prevents email scanners from pre-consuming the one-time Supabase token */}
        <button
          type="button"
          className={accountForm.primary}
          onClick={() => {
            // Noted in THIS tab before the hop: the auth provider sends the browser back to the
            // set-a-new-password page in the same tab, which reads it after the reset.
            try {
              if (returnTo) sessionStorage.setItem(RESET_RETURN_KEY, stampResetReturn(returnTo));
              else sessionStorage.removeItem(RESET_RETURN_KEY);
            } catch { /* storage blocked — the reset still works, it lands as it always has */ }
            window.location.href = link;
          }}
        >
          Reset my password
        </button>
      </div>
      <StartFoot legal>
        <p>
          <Link href={signInHrefFor(returnTo ?? '')} className={accountForm.footLink}>Back to sign in</Link>
        </p>
      </StartFoot>
    </StartColumn>
  );
}

export default function ResetConfirmPage() {
  return (
    <Suspense fallback={LOADING}>
      <ResetConfirmInner />
    </Suspense>
  );
}
