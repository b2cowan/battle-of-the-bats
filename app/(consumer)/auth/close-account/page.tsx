import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StartColumn } from '@/components/auth/AccountForm';
import LoadingState from '@/components/shared/LoadingState';
import CloseRequestClient from './CloseRequestClient';

export const metadata: Metadata = {
  title: 'Close your account',
};

/**
 * THE PUBLIC "CLOSE MY ACCOUNT" PAGE (Close my account, Stage 5; drawing frames 10 and 11; plan §9.4; S5-3 ruled 2026-12-15:
 * this address, beside the other sign-in pages). Google Play asks for a web page that closes an account without the app; the
 * store listings link here. No sign-in. The answer never says whether an account exists (test 8): see the route,
 * app/api/account/close-request/route.ts.
 */
export default function CloseAccountRequestPage() {
  return (
    <Suspense fallback={<StartColumn><LoadingState label="Loading…" /></StartColumn>}>
      <CloseRequestClient />
    </Suspense>
  );
}
