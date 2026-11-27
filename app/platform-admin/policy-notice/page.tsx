import { requirePlatformAreaView } from '@/lib/platform-auth';
import { policyNoticeStatus } from '@/lib/policy-notice';
import PolicyNoticeClient from './PolicyNoticeClient';

// The count is read on every visit: it changes with every send and every new account.
export const dynamic = 'force-dynamic';

/**
 * Records › Policy notice (Club Website Stage 3, Session 3A2; Privacy §13). The email that tells every account holder a new
 * version of our policies takes effect on a date: what it names, who it reaches, the last day it can go, and the one button.
 */
export default async function PolicyNoticePage() {
  const auth = await requirePlatformAreaView('policy_notice');
  const status = await policyNoticeStatus().catch(err => {
    console.error('[policy notice] status read failed:', err);
    return 'failed' as const;
  });
  return <PolicyNoticeClient status={status} currentUserEmail={auth.user.email ?? ''} />;
}
