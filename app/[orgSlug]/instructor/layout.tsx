import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { campsOpen } from '@/lib/camps-open';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { getOrganizationBySlug } from '@/lib/db';
import { GuestKitRoot } from '@/components/admin/AdminKitProvider';
import TermsAcceptGate from '@/components/legal/TermsAcceptGate';
import BrandLockup from '@/components/shared/BrandLockup';
import PageBar from '@/components/shared/PageBar';
import { STAFF_WORDS } from '@/lib/club-camp-staff-words';
import ShellSignOutButton from '@/components/volunteer/ShellSignOutButton';
import shell from '@/components/volunteer/DayOfShell.module.css';
import css from '@/components/camp-instructor/InstructorPhone.module.css';

/**
 * A CAMP INSTRUCTOR'S SHELL (Board Ready Stage 7 Session 5; drawing tab 8). A staff tool in the warm kit, as the scorekeeper's is:
 * the inert wordmark and the club's name, Sign out at every width, nothing else. No club membership is asked (an instructor has
 * none): the page's own read is the gate, the person's accepted instructor lines, read again on every call. Signed out, it sends to
 * sign-in and back. Never indexed.
 */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  return { title: org?.name ? `${org.name} My sessions` : 'My sessions', robots: { index: false, follow: false } };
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
        <div className={css.shell}>
          <header className={shell.header}>
            <div className={shell.identity}>
              <BrandLockup href={null} tone="warm" size={16} className={shell.wordmark} />
              <div className={shell.orgName}>{org?.name ?? ''}</div>
            </div>
            {/* At phone width the stacked mark-over-club stands down (DayOfShell.module.css, One app C1-C) and the one bar names the
                screen with the club under it. A span, not a heading: the camp's name is the page's one <h1>. */}
            <PageBar name={STAFF_WORDS.phone.title} nameAs="span" line={org?.name ?? ''} className={shell.phoneBar} marker="data-instructor-page-bar" />
            <div className={shell.doors}><ShellSignOutButton /></div>
          </header>
          <main className={css.main}>{children}</main>
        </div>
      </TermsAcceptGate>
    </GuestKitRoot>
  );
}
