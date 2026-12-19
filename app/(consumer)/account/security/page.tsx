import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionTwoStep } from '@/lib/api-auth';
import { twoStepRequirementsFor, type TwoStepReason } from '@/lib/two-step-requirements';
import { backupCodesLeft } from '@/lib/two-step-codes';
import { isReplacingAuthenticator } from '@/lib/two-step-session';
import { formatStoredDate } from '@/lib/timezone';
import { roleLabel } from '@/lib/member-access';
import { accountHasPassword } from '@/lib/account-password';
import SecurityClient, { type SecurityView } from './SecurityClient';
import accountStyles from '../account.module.css';

// The signed-in person's own facts, never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign-in & security',
  robots: { index: false, follow: false },
};

/** "Required for your role as Treasurer at Milton Minor Ball" — the first reason that covers the person (tab 5). */
function reasonSentence(reasons: TwoStepReason[]): string | null {
  const staff = reasons.find(r => r.kind === 'staff');
  if (staff) return 'Required for FieldLogicHQ staff';
  const club = reasons.find(r => r.kind === 'club');
  if (club && club.kind === 'club') return `Required for your role as ${roleLabel(club.role)} at ${club.orgName}`;
  return null;
}

/**
 * ACCOUNT › SIGN-IN & SECURITY (Board Ready · two-step sign-in, Part 2; drawings tab 5). One page for every portal: the
 * Account page every account menu already opens gains this section (a rail row on desktop, a row on the phone list that
 * opens this page). Platform staff reach it from their own menu's new row.
 *
 * The two-step card, in the four drawn states — on and required (no Turn off, the reason), on and not required (Turn
 * off), off and offered, off and required inside the 14 days (the club's deadline) — then "Signed in on other devices"
 * (one button, no device list, ask 5) and Password (ask 7). Every action that asks for a code is answered by the one
 * window (components/shared/CodeAgainProvider.tsx).
 */
export default async function AccountSecurityPage() {
  const state = await getSessionTwoStep();

  // Signed out (or the code not typed yet): straight to sign-in, which handles both and comes back here. The rail
  // hides this pane from a signed-out person, so a heading over a lone Sign in bar had no job (owner 2026-12-16).
  if (!state?.passed) redirect('/auth/login?next=%2Faccount%2Fsecurity');

  const { user } = state;
  const [requirements, left, hasPassword] = await Promise.all([
    twoStepRequirementsFor(user),
    state.hasFactor ? backupCodesLeft(user.id).catch(() => 0) : Promise.resolve(0),
    // The real answer (mig 650; Close my account §9.2), not "has an email": an invited person who left before the password
    // step has none. A failed read answers yes, as before.
    user.email ? accountHasPassword(user.id) : Promise.resolve(false),
  ]);

  const verified = (user.factors ?? []).filter(f => f.status === 'verified');
  const onSince = verified.length > 0
    ? verified.map(f => f.created_at).sort()[0] ?? null
    : null;
  const grace = requirements.reasons.find(r => r.kind === 'club' && r.requirement.kind === 'grace');

  const view: SecurityView = {
    on: state.hasFactor,
    replacing: isReplacingAuthenticator(user),
    onSince: onSince ? formatStoredDate(onSince, { withYear: true }) : null,
    covered: requirements.reasons.length > 0,
    reason: reasonSentence(requirements.reasons),
    graceNotice: !state.hasFactor && grace && grace.kind === 'club' && grace.requirement.kind === 'grace'
      ? {
        lead: `${grace.orgName} requires two-step sign-in for your role as ${roleLabel(grace.role)}.`,
        by: formatStoredDate(grace.requirement.until.toISOString(), { withYear: false }),
      }
      : null,
    requiredNow: requirements.requiredNow,
    backupCodesLeft: left,
    hasPassword,
  };

  return (
    <div className={accountStyles.sectionPane}>
      <h2 className={accountStyles.paneHeading} data-bar-named="">Sign-in &amp; security</h2>
      <SecurityClient view={view} />
    </div>
  );
}
