import type { Metadata } from 'next';
import { tournamentWalled } from '@/lib/tournament-wall';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { readAdminTournamentSeed } from '@/lib/admin-tournament-list';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { getAuthUserCached } from '@/lib/supabase-server';
import { getAuthDestination } from '@/lib/auth-destination';
import { getOrganizationBySlug } from '@/lib/db';
import { volunteerHome } from '@/lib/volunteer-jobs';
import { TournamentProvider } from '@/lib/tournament-context';
import { OrgProvider } from '@/lib/org-context';
import { canOpenModule } from '@/lib/member-access';
import { clubHasPayouts } from '@/lib/online-payouts';
import { readClubShape } from '@/lib/club-shape-read';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { isTournamentTier } from '@/lib/billing-urls';
import { hasPlanFeature } from '@/lib/plan-features';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { canSeePayouts } from '@/lib/online-payment-access';
import { opensEveryTournament } from '@/lib/tournament-sponsor-list-server';
import { hasCapability } from '@/lib/roles';
import { readCoachAssignmentsFor } from '@/lib/coach-assignments-answer';
import { coachAccessFromAnswer, NO_COACH_ACCESS } from '@/lib/coach-access';
import { readWorkspaceDoors } from '@/lib/user-contexts';
import { isOrgBillingSuspended } from '@/lib/org-billing-access';
import InstallAppPrompt from '@/components/InstallAppPrompt';
import HelpDrawerProvider from '@/components/help/HelpDrawerProvider';
import PlanPanelHost from '@/components/billing/PlanPanelHost';
import { AdminKitProvider } from '@/components/admin/AdminKitProvider';
import CoachThemeColor from '@/components/coaches/CoachThemeColor';
import ClubStaffBrowserMark from '@/components/admin/ClubStaffBrowserMark';
import TermsAcceptGate from '@/components/legal/TermsAcceptGate';
import { adminKitAttr } from '@/lib/admin-kit-marker';
import { orgForBrowser } from '@/lib/org-for-browser';
import AdminChrome from './AdminChrome';

const MEMBER_INSTALL = {
  appName: 'FieldLogicHQ',
  subtitle: 'Your teams, schedules and scores — one tap away.',
  // Stage 13b (A4): a person arriving for the first time is shown their home first; the install ask waits for a later visit.
  skipFirstLanding: true,
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}): Promise<Metadata> {
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  return {
    title: { default: 'Admin', template: `%s | ${org?.name ?? 'Admin'}` },
    manifest: '/manifest.json',
    other: {
      'mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-status-bar-style': 'black-translucent',
      'apple-mobile-web-app-title': 'FieldLogicHQ',
    },
  };
}

export default async function AdminLayout({
  params,
  children,
}: {
  params: Promise<{ orgSlug: string }>;
  children: React.ReactNode;
}) {
  const { orgSlug } = await params;

  // ⚠ `allowSuspendedOrg: true` is LOAD-BEARING for the comeback path: the resubscribe page lives
  // at /{orgSlug}/admin/org/billing, INSIDE this layout. If the billing rail threw here, a
  // cancelled org could never reach the one page that lets it pay again. The existing
  // CancellationGuard (AdminChrome) already redirects a cancelled org to that billing page and
  // nowhere else, and every admin API route stays closed by the rail — so opening the shell here
  // grants nothing. Do not "tidy" this flag away.
  const authCtx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!authCtx) {
    // Two very different situations wear the same `null` here, and sending BOTH to the login page
    // is what closes the J8-018 / J10-019 loop from this side:
    //
    //   • nobody is signed in            → login is exactly right;
    //   • somebody IS signed in but has no membership in THIS org → login sees a valid session
    //     with a workspace, honours the `next` we just handed it, and sends them straight back
    //     here. Login ↔ admin, forever.
    //
    // The login page already refuses to walk a session into a destination it can't reach; this is
    // the same rule stated on the other end. A signed-in stranger goes to their OWN workspace.
    // (The loop was reachable by any signed-in visitor typing any org's /admin URL.)
    const signedIn = await getAuthUserCached();
    if (signedIn) {
      redirect(await getAuthDestination());
    }
    redirect(`/auth/login?next=/${orgSlug}/admin`);
  }

  // Authenticated user belongs to a different org — send them to their own admin
  if (authCtx.org.slug !== orgSlug) {
    redirect(`/${authCtx.org.slug}/admin`);
  }

  // J8-019: an `official` (a volunteer) has no admin module capabilities, so the admin hub renders
  // a blank zero-tile dead-end for them. Send them to their job instead of the empty shell — by the
  // same rule as a sign-in (Stage 6, A26), so a gate volunteer lands on the gate. (Org-level
  // role→surface routing for other roles is FP-7's call; this is the shell fix for the one role that
  // can never use the admin hub.)
  const volunteer = volunteerHome(orgSlug, authCtx.role, authCtx.capabilities);
  if (volunteer) redirect(volunteer);

  // Accounting's Payouts tab is a server fact (a row in the club's payment accounts): read ONCE here, on a full load and
  // only for someone who can open Accounting, so the pinned bar names the exact tab row on its first paint (Admin header
  // bar Phase 2). The Payouts page itself still asks the server (`notFound` without it). A failed read is "no Payouts tab",
  // never a broken shell: this layout is every admin page's.
  //
  // The chosen tournament (Navigation Phase 0): a tournament has no address, so on a tournament page's full load the
  // server reads the remembered choice (a cookie per organization) and the address's `?tournamentId`/`?tournamentSlug`
  // (forwarded by the proxy as `x-search`), with the list this person may open, and the provider starts from them — the
  // strip, the phone bar and the sidebar name the event on the first paint instead of the club's name and a swap. Only
  // on tournament pages: everywhere else nothing names the event, and the browser's read stays the only one, as before.
  // This layout is already dynamic per request (it reads the session), so the cookie read costs no caching.
  const requestHeaders = await headers();
  const pathname = requestHeaders.get('x-pathname') ?? '';
  const onTournamentPage = /^\/[^/]+\/admin\/tournaments(?:\/|$)/.test(pathname);
  // The club's home in the site editor's frame draws no rail, bar or strip, so it asks for neither the coach door nor the
  // Workspaces list. Only that preview: it is its own document (a frame), so nothing navigates on from it inside this layout,
  // where an answer skipped here would stay missing (a layout does not re-render on a client navigation; /review 4a).
  const onPreview = pathname.endsWith('/admin/public-site/preview');
  // The club's shape (Navigation Phase 1 Part B): what the club runs orders the sidebar's Programs and decides the foot's
  // Tournaments door, so it is read here and handed down — the sidebar's first paint is its last. A tournament-only
  // organization has no club to order, and a cancelled one gets no brief and no places. The read never throws.
  // A Tournament plan's Settings & access Payouts tab (navigation Phase 2 Part B, E3): the payouts route's own gate, asked
  // here so the place's tab row is right on the first paint. Its one read (an account exists) only when the plan does not
  // offer online payments itself — the wind-down case — and never for a role that may not see payouts.
  const member = { role: authCtx.role, capabilities: authCtx.capabilities };
  const payoutsTabAsked = isTournamentTier(authCtx.org.planId) && onlinePaymentsOn() && canSeePayouts(member, authCtx.org);
  // Whether the person opens every tournament (no tournament ticks): a tournament-only organization's Sponsors row asks it in
  // the browser (Public tournament pages Part 3). Read in a tournament-only organization for someone holding the row's
  // control, and in a club organization for an admin (the Overview's "outside the permit" request is gated on it, Team
  // Structure Stage 2a); never for an owner, who needs no read (the browser treats an owner as true); a failed read is false.
  // The plan is not asked, so an upgrade to Tournament Plus in the plan panel shows the row on the org context's refresh.
  // Asked ONCE here, on a full load (Lighter page loads 4a — a layout does not re-render on a menu click): the person's Coaches
  // Portal door (the assignments route's own reader; the rail, the phone bar, their billing alerts and the hub each fetched it,
  // six identical calls per hub open) and the Workspaces pill's list (`/api/me/role-summary`'s). Never the door for a cancelled
  // club, which the browser never asked either. Per request only: the answer lives in this render and dies with it.
  const [hasPayouts, tournamentPayoutsTab, tournamentSeed, clubShape, everyTournament, coachAccess, workspaces] = await Promise.all([
    canOpenModule(authCtx, authCtx.org, 'module_accounting')
      ? clubHasPayouts(authCtx.org.id).catch(() => false)
      : Promise.resolve(false),
    !payoutsTabAsked ? Promise.resolve(false)
      : hasPlanFeature(authCtx.org.planId, 'online_payments') ? Promise.resolve(true)
      : clubHasPayouts(authCtx.org.id).catch(() => false),
    // Never for someone the tournament wall stops (Club seats Stage 4, legal MUST 9): no event's name reaches the page behind the wall.
    onTournamentPage && !tournamentWalled({ role: authCtx.role, capabilities: authCtx.capabilities }, authCtx.org)
      ? readAdminTournamentSeed(orgSlug, requestHeaders.get('x-search')) : Promise.resolve(undefined),
    isTournamentOnlyWorkspace(authCtx.org) || authCtx.org.subscriptionStatus === 'canceled'
      ? Promise.resolve(undefined)
      : readClubShape(authCtx.org).then(r => r.shape),
    // A tournament-only organization's person holding the Sponsors row's control, and a club organization's admin (the Overview's
    // "outside the permit" count asks it — the route refuses an admin limited by tournament ticks).
    (isTournamentOnlyWorkspace(authCtx.org) ? hasCapability(authCtx.role, authCtx.capabilities, 'manage_branding') : authCtx.role === 'admin')
      ? opensEveryTournament(authCtx).catch(() => false) : Promise.resolve(false),
    onPreview || isOrgBillingSuspended(authCtx.org)
      ? Promise.resolve(NO_COACH_ACCESS)
      : readCoachAssignmentsFor(authCtx.org, authCtx.user.id).then(coachAccessFromAnswer, () => NO_COACH_ACCESS),
    onPreview ? Promise.resolve([]) : readWorkspaceDoors(authCtx.user.id, authCtx.user.email),
  ]);

  const shell = (
    <OrgProvider
      initialOrg={orgForBrowser(authCtx.org, authCtx.role)}
      initialUserRole={authCtx.role}
      initialUserCapabilities={authCtx.capabilities}
      clubHasPayouts={hasPayouts}
      tournamentPayoutsTab={tournamentPayoutsTab}
      limitedToTeamGroups={!!authCtx.repGroupIds}
      repGroupIds={authCtx.repGroupIds}
      runsRepGroups={authCtx.runsRepGroups}
      opensEveryTournament={everyTournament}
    >
      <TournamentProvider orgSlug={orgSlug} seed={tournamentSeed}>
        {/* ⚖ THE HELP PANEL WRAPS THE WHOLE CHROME (navigation Phase 6b, T6·2): the page's "?" is drawn by the strip and the phone
            bar, which `AdminChrome` renders — a "?" outside this provider reaches the no-op default context and opens NOTHING,
            with no error. One provider, so one drawer. */}
        <HelpDrawerProvider>
          <AdminChrome clubShape={clubShape} coachAccess={coachAccess} workspaces={workspaces}>
            {children}
          </AdminChrome>
        </HelpDrawerProvider>
        <InstallAppPrompt {...MEMBER_INSTALL} />
        {/* Every upgrade link opens the plan's panel over the page it is on (owner 2026-10-16). */}
        <PlanPanelHost />
      </TournamentProvider>
    </OrgProvider>
  );

  // Admin Design Continuity — the admin wears the coaches portal's kit in every build (released
  // 2026-09-28; the dev-only switch that decided it is gone — `lib/admin-kit-marker.ts`). The marker
  // sits on a box-less wrapper ABOVE the providers — the coaches layout's placement, for its reason: the
  // shell's modals, drawers and install prompt render as SIBLINGS of the shell, and custom properties
  // reach them only through a common ancestor.
  return (
    <AdminKitProvider on>
      <div style={{ display: 'contents' }} {...adminKitAttr}>
        <CoachThemeColor />
        {/* This browser runs the club: its public pages here add nothing to the sponsors' counts (Club Website Stage 5, S4). */}
        <ClubStaffBrowserMark orgSlug={orgSlug} />
        {/* The sign-in screen (GST/HST Stage 6 step 6.3) replaces the shell for someone who still needs to agree to the Terms. */}
        <TermsAcceptGate user={authCtx.user}>{shell}</TermsAcceptGate>
      </div>
    </AdminKitProvider>
  );
}
