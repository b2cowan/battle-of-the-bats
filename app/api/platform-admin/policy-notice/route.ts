import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { requireFreshSignIn } from '@/lib/platform-sign-in-again';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { canonicalAppOrigin } from '@/lib/app-origin';
import { sendPolicyNotice, type PolicyNoticeRefusal } from '@/lib/policy-notice';
import { POLICY_NOTICE_MIN_DAYS } from '@/lib/policy-notice-words';

/**
 * "Send the notice" (Club Website Stage 3, Session 3A2; Privacy §13). POST only, on the owner's press — nothing calls it on a
 * schedule. Super admin's `run_jobs`, then a fresh sign-in (it emails every account holder). Each call sends what fits in one
 * request's budget; the page calls again until nobody is left, and a second press sends nobody twice (`lib/policy-notice.ts`).
 * The email's links are built on our canonical address, never the request's host.
 */
const REFUSALS: Record<PolicyNoticeRefusal, string> = {
  no_notice: 'No new policy version is waiting, so there is no notice to send.',
  too_late: `Fewer than ${POLICY_NOTICE_MIN_DAYS} days remain before the new versions take effect. Move them to a later date first.`,
  no_words: 'No approved words cover these new versions yet, so nothing was sent.',
  no_mail_key: 'Email is not set up here, so nothing was sent.',
};

export const POST = withObservability(async () => {
  const auth = await requirePlatformPower('run_jobs');
  if (auth.response) return auth.response;
  const fresh = await requireFreshSignIn(auth.user);
  if (fresh.response) return fresh.response;

  const result = await sendPolicyNotice({ askedBy: auth.user.id, origin: canonicalAppOrigin().replace(/\/+$/, '') });
  if (!result.ok) return NextResponse.json({ error: REFUSALS[result.reason], reason: result.reason }, { status: 409 });
  await writePlatformAuditLog(auth.user.email ?? 'platform-admin', null, 'policy_notice_send', 'notice', null, {
    notice: result.status.notice?.key, sent_now: result.sentNow, failed_now: result.failedNow,
    sent: result.status.sent, total: result.status.total,
  });
  return NextResponse.json({ ok: true, sentNow: result.sentNow, failedNow: result.failedNow, status: result.status });
}, { route: '/api/platform-admin/policy-notice' });
