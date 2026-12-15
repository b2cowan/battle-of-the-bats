'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { StartColumn, StartFoot, StartHead, accountForm } from '@/components/auth/AccountForm';
import LoadingState from '@/components/shared/LoadingState';
import { authActionLink } from '@/lib/auth-action-link';
import { SIGN_IN_REASON } from '@/lib/auth-errors';
import { CLOSE_REQUEST_PATH } from '@/lib/account-close-link';
import { CLOSE_LINK_WORDS as W, CLOSE_REQUEST_WORDS as R } from '@/lib/account-close-words';

const LOADING = <StartColumn><LoadingState label={W.loading} /></StartColumn>;

/**
 * THE CLOSE LINK'S TAP PAGE (Close my account, Stage 5; the reset's /auth/reset-confirm again). The request email's button
 * lands here with the sign-in service's own one-time link. Opening this page spends nothing: the link is followed only on a
 * press, so a mail scanner that opens links cannot use it up. The press signs the person in (the sign-in callback) and lands
 * on the confirm page, which still acts only on a press. A broken link goes back to the request page with the notice.
 */
function OpenInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const link = authActionLink(searchParams.get('link'));

  useEffect(() => {
    if (!link) router.replace(`${CLOSE_REQUEST_PATH}?reason=${SIGN_IN_REASON.expiredLink}`);
  }, [link, router]);

  if (!link) return LOADING;

  return (
    <StartColumn>
      <StartHead title={W.openTitle} sub={W.openSub} />
      <div className={accountForm.form}>
        {/* onClick-only navigation — no href — so an email scanner cannot pre-consume the one-time link */}
        <button type="button" className={accountForm.primary} onClick={() => { window.location.href = link; }}>
          {W.openButton}
        </button>
      </div>
      <StartFoot legal>
        <p><Link href="/" className={accountForm.footLink}>{R.home}</Link></p>
      </StartFoot>
    </StartColumn>
  );
}

export default function CloseAccountOpenPage() {
  return (
    <Suspense fallback={LOADING}>
      <OpenInner />
    </Suspense>
  );
}
