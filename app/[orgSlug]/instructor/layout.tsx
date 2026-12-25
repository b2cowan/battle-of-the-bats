import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { campsOpen } from '@/lib/camps-open';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { getOrganizationBySlug } from '@/lib/db';
import { GuestKitRoot } from '@/components/admin/AdminKitProvider';
import TermsAcceptGate from '@/components/legal/TermsAcceptGate';
import BrandLockup from '@/components/shared/BrandLockup';
import TodaySheetRow from '@/components/shared/TodaySheetRow';
import FeedbackRequestIdProvider from '@/components/feedback/FeedbackRequestIdProvider';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import { STAFF_WORDS } from '@/lib/club-camp-staff-words';
import { getUserDisplayName } from '@/lib/user-display';
import DayOfTabBar from '@/components/volunteer/DayOfBottomBars';
import DayOfPageBar from '@/components/volunteer/DayOfPageBar';
import ShellSignOutButton from '@/components/volunteer/ShellSignOutButton';
import shell from '@/components/volunteer/DayOfShell.module.css';
import css from '@/components/camp-instructor/InstructorPhone.module.css';

/**
 * A CAMP INSTRUCTOR'S SHELL (Board Ready Stage 7 Session 5; drawing tab 8). A staff tool in the warm kit, wearing the
 * scorekeeper's and the gate's own frame (Staff on a phone S1-A and S1-B; owner 2026-12-22 and 2026-12-24): at 900 and under the shared top bar, with
 * the arrow back to Today when the person came from Today, and the bottom bar, My sessions and Account, whose sheet holds Sign out.
 * Above 900 the inert wordmark, the club's name, Today and Sign out. No club membership is asked (an instructor has
 * none): the page's own read is the gate, the person's accepted instructor lines, read again on every call. Signed out, it sends to
 * sign-in and back. Never indexed.
 */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  return { title: org?.name ? `${org.name} My sessions` : 'My sessions', robots: { index: false, follow: false }, manifest: '/manifest.json' };
}

export default async function InstructorLayout({ params, children }: { params: Promise<{ orgSlug: string }>; children: React.ReactNode }) {
  if (!campsOpen()) notFound();
  const { orgSlug } = await params;
  const user = await getAuthenticatedUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(`/${orgSlug}/instructor`)}`);
  const org = await getOrganizationBySlug(orgSlug);
  return (
    <GuestKitRoot>
      <TermsAcceptGate user={user} fixedWarm>
        <div className={`${shell.shell} ${shell.noBuckets}`} style={{ minHeight: '100vh' }}>
          <header className={shell.header} data-tap-top="">
            <div className={shell.identity}>
              <BrandLockup href={null} tone="warm" size={16} className={shell.wordmark} />
              <div className={shell.orgName}>{org?.name ?? ''}</div>
            </div>
            {/* At 900 and under the stacked mark-over-club stands down (DayOfShell.module.css, One app C1-C) and the one bar names the
                screen with the club under it. A span, not a heading: the camp's name is the page's one <h1>. */}
            <DayOfPageBar name={STAFF_WORDS.phone.title} nameAs="span" orgName={org?.name ?? ''} />
            <div className={shell.doors}>
              <TodaySheetRow className={`${shell.hop} ${shell.deskOnly}`} iconSize={15} />
              <span className={shell.deskOnly}><ShellSignOutButton /></span>
            </div>
          </header>
          <main className={css.main}>{children}</main>
          <FeedbackRequestIdProvider />
          <InstallAppPrompt appName="FieldLogicHQ" subtitle="Your camp sessions — one tap away." />
          {/* Only an instructor signs in (a helper is a name on the session), so the line says Instructor. */}
          <DayOfTabBar
            orgSlug={orgSlug}
            current="sessions"
            tabs={['sessions']}
            displayName={getUserDisplayName(user)}
            email={user.email ?? ''}
            duties={[STAFF_WORDS.part.role.instructor]}
            orgName={org?.name ?? ''}
          />
        </div>
      </TermsAcceptGate>
    </GuestKitRoot>
  );
}
