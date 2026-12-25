import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UserCheck } from 'lucide-react';
import { getAuthContextWithRole } from '@/lib/api-auth';
import ShellSignOutButton from '@/components/volunteer/ShellSignOutButton';
import { ScorekeeperFlipProvider, ScorekeeperFlipPill } from '@/components/volunteer/ScorekeeperFlip';
import { getOrganizationBySlug } from '@/lib/db';
import { canGate as holdsGate, canScore as holdsScoring } from '@/lib/volunteer-jobs';
import { volunteerShut } from '@/lib/invite-only-event';
import { INVITE_REFUSALS } from '@/lib/invite-only-words';
import { SCOREKEEPER_WORDS, VOLUNTEER_DUTY, VOLUNTEER_HOP, VOLUNTEER_WALL } from '@/lib/volunteer-words';
import DayOfPageBar, { DayOfEventProvider } from '@/components/volunteer/DayOfPageBar';
import VolunteerWall from '@/components/volunteer/VolunteerWall';
import { suspendedOrgWall } from '@/components/billing/SubscriptionEndedWall';
import FeedbackRequestIdProvider from '@/components/feedback/FeedbackRequestIdProvider';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import DayOfTabBar from '@/components/volunteer/DayOfBottomBars';
import { getUserDisplayName } from '@/lib/user-display';
import { GuestKitRoot } from '@/components/admin/AdminKitProvider';
import shell from '@/components/volunteer/DayOfShell.module.css';
import BrandLockup from '@/components/shared/BrandLockup';
import TodaySheetRow from '@/components/shared/TodaySheetRow';
import TermsAcceptGate from '@/components/legal/TermsAcceptGate';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  return {
    title: org?.name ? `${org.name} Scorekeeper` : 'Scorekeeper',
    // Unified-app identity (Phase 0): one FieldLogicHQ install; the apple title now
    // matches the unified manifest name (was the old per-org "Scorekeeper" drift).
    manifest: '/manifest.json',
    other: {
      'mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-status-bar-style': 'black-translucent',
      'apple-mobile-web-app-title': 'FieldLogicHQ',
    },
  };
}

export default async function ScorekeeperLayout({
  params,
  children,
}: {
  params: Promise<{ orgSlug: string }>;
  children: React.ReactNode;
}) {
  const { orgSlug } = await params;

  // Admin Design Continuity, slice 5 / ruling R3 — released 2026-09-28: the kit's rules and its warm
  // palette FIXED, in every build — the guest marker, not the admin's (see `guestKitAttr`), through
  // `GuestKitRoot`, which has no off state. The shell's look is `DayOfShell.module.css` (shared with the
  // gate twin, so the two cannot drift); the inline patches file it used to wear retired with Stage 6.

  // `allowSuspendedOrg` so a cancelled org reaches the wall below rather than a 500. The score
  // API is closed by the same rail regardless — this decides only what the volunteer SEES.
  const authCtx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!authCtx) {
    redirect(`/auth/login?next=/${orgSlug}/scorekeeper`);
  }

  if (authCtx.org.slug !== orgSlug) {
    redirect(`/${authCtx.org.slug}/scorekeeper`);
  }

  // Billing rail (owner ruling 2026-08-06). The cancel dialog has always promised "score updates"
  // shut down; this is the surface that kept working, because the scorekeeper PWA lives OUTSIDE
  // the admin shell whose client-side guard was doing the redirecting. The helper enforces the
  // before-the-capability-wall ordering so a cancelled org gets the accurate reason, not
  // "Access Denied".
  const suspendedWall = suspendedOrgWall(authCtx.org, 'scorekeeper');
  if (suspendedWall) return <GuestKitRoot>{suspendedWall}</GuestKitRoot>;

  // No volunteer job on a plan without volunteers (the free tournament tier, R7): Field scores stays for the host,
  // admins and staff (M3); a volunteer reaches the wall.
  if (volunteerShut(authCtx.org.planId, authCtx.role)) {
    return <GuestKitRoot><VolunteerWall message={INVITE_REFUSALS.hidden} hop={null} /></GuestKitRoot>;
  }

  // The volunteer's two jobs (Stage 6, A26) — the same two questions every landing asks.
  const canGate = holdsGate(authCtx.role, authCtx.capabilities);

  if (!holdsScoring(authCtx.role, authCtx.capabilities)) {
    // The wrong-job wall: a gate volunteer who scanned the scorekeeper's code.
    return (
      <GuestKitRoot>
        <VolunteerWall
          message={VOLUNTEER_WALL.scoring}
          hop={canGate ? { href: `/${orgSlug}/check-in`, label: VOLUNTEER_HOP.toGate } : null}
        />
      </GuestKitRoot>
    );
  }

  // Plain-language duty names for the Account sheet — what this person is allowed to do here,
  // which is the question a borrowed phone at a field raises.
  // In the gate twin's order: one sheet, one line.
  const duties = [VOLUNTEER_DUTY.scoring, canGate ? VOLUNTEER_DUTY.gate : null].filter(Boolean) as string[];

  return (
    <GuestKitRoot>
    {/* The sign-in screen (GST/HST Stage 6 step 6.3) replaces the working shell for someone who still needs to agree to the
        Terms — Warm, as this portal is in every theme. The walls above are dead ends with a way out, and stay as they are. */}
    <TermsAcceptGate user={authCtx.user} fixedWarm>
    {/* "The Flip" P3: the provider bridges the page's score fetch (which knows the day's
        tournaments) to the header pill — see components/volunteer/ScorekeeperFlip.tsx. */}
    <ScorekeeperFlipProvider>
    <DayOfEventProvider>
    {/* A staff tool's shell. ⚖ It has the coach and admin navigation unless a stated reason says otherwise (owner 2026-12-22),
        which retired the top-nav audit's "never one mis-tap from the consumer app" (§3): at 900 and under (P3) the shared bar
        (`DayOfPageBar`, One app C1-C, A3) carries the arrow back to Today when the person came from Today, and the Account sheet
        holds Today and Send feedback (owner 2026-12-24, Staff on a phone P1 and P2).
        What stays from the exception: the wordmark is INERT text, never a door, and the flip pill stays in the bar at every
        width. Above 900px there is no bottom bar, so the header below keeps the doors, and Today beside them (owner 2026-12-24).
        `shell` declares the bottom-furniture budget every consumer below composes from — see
        DayOfShell.module.css before adding anything that reaches the bottom of this screen. */}
    <div className={shell.shell} style={{ minHeight: '100vh' }}>
      <header className={shell.header} data-tap-top="">
        <div className={shell.identity}>
          {/* The one name, inert: text, never a door. */}
          <BrandLockup href={null} tone="warm" size={16} className={shell.wordmark} />
          <div className={shell.orgName}>{authCtx.org.name}</div>
        </div>
        {/* At 900 and under the lockup above stands down for this one: the page's name, and the event (else the organization) under it. */}
        <DayOfPageBar name={SCOREKEEPER_WORDS.title} orgName={authCtx.org.name} />
        {/* At 900 and under the gate hop, Today and Sign out live in the bottom bar and its Account sheet instead — they are
            marked `deskOnly`, not deleted. Above 900px there is no bottom bar. */}
        <div className={shell.doors}>
          {/* "The Flip" P3: constant public door — direct for one live event, chooser for 2+.
              Stays at EVERY width: it resolves to a specific event, which the Account sheet's
              plain org door cannot do. */}
          <ScorekeeperFlipPill orgSlug={orgSlug} className={shell.flip} />
          {/* J1-077: one-tap hop to the gate board for volunteers who also check teams in. */}
          {canGate && (
            <Link
              href={`/${orgSlug}/check-in`}
              aria-label="Check-in"
              className={`${shell.hop} ${shell.deskOnly}`}
            >
              {/* The admin nav's own Check-in icon, matching the Gate tab below. */}
              <UserCheck size={15} aria-hidden />
              {/* "Check-in", the product's one spelling (the gate's own title). */}
              <span>{VOLUNTEER_HOP.toGate}</span>
            </Link>
          )}
          {/* No "Send feedback" in this row (owner call 2026-08-07: the most space-starved row in the app).
              At 900 and under it is in the Account sheet (owner 2026-12-24, P2). */}
          {/* A computer's way to Today (owner 2026-12-24, S1-B): this row is the only place it can live there. */}
          <TodaySheetRow className={`${shell.hop} ${shell.deskOnly}`} iconSize={15} />
          <span className={shell.deskOnly}>
            <ShellSignOutButton />{/* J8-001: was a dead <Link href="/auth/logout"> (404) */}
          </span>
        </div>
      </header>

      {/* Bottom clearance is COMPOSED from the shell's budget, never guessed — the bars are fixed
          and a hand-picked number here is how the lineup builder's Undo bar ended up unreachable
          behind the nav on notched phones. Above 900 the term is 0px and this is the plain 1.25rem. */}
      <main style={{ padding: '1.25rem', paddingBottom: 'calc(1.25rem + var(--dayof-bottom-h))' }}>
        {children}
      </main>
      {/* Attaches the last request's id to a report sent from the Account sheet's Send feedback. */}
      <FeedbackRequestIdProvider />
      <InstallAppPrompt
        appName="FieldLogicHQ"
        subtitle="Your teams, schedules and scores — one tap away."
      />
      <DayOfTabBar
        orgSlug={orgSlug}
        current="score"
        tabs={canGate ? ['score', 'gate'] : ['score']}
        displayName={getUserDisplayName(authCtx.user)}
        email={authCtx.user.email ?? ''}
        duties={duties}
        orgName={authCtx.org.name}
      />
    </div>
    </DayOfEventProvider>
    </ScorekeeperFlipProvider>
    </TermsAcceptGate>
    </GuestKitRoot>
  );
}
