'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useOrg } from '@/lib/org-context';
import AdminEventHeader from '@/components/admin/AdminEventHeader';
import { AdminBarPlaceProvider } from '@/components/admin/AdminBarPlace';
import AdminTopStrip from '@/components/admin/AdminTopStrip';
import { DeskTitleProvider } from '@/components/admin/DeskNamedPage';
import { PageHelpChannelProvider } from '@/components/help/PageHelpChannel';
import { AdminKitProvider } from '@/components/admin/AdminKitProvider';
import { useNotificationUnread } from '@/lib/use-notification-unread';
import { orgBell } from '@/lib/notification-bell-scope';
import { CancellationGuard } from '@/components/admin/CancellationGuard';
import { getBillingHref } from '@/lib/billing-urls';
import EnablePushBanner from '@/components/notifications/EnablePushBanner';
import { AdminDensityProvider } from '@/lib/admin-density';
import { AdminWorklistProvider } from '@/lib/admin-worklist';
import AdminTitleManager from './AdminTitleManager';
import { SetupWizardProvider } from '@/components/admin/tournament/SetupWizardOpener';
import FeedbackRequestIdProvider from '@/components/feedback/FeedbackRequestIdProvider';
import type { ClubShape } from '@/lib/admin-kit-nav';
import { AdminCoachAccessSeed } from '@/lib/use-current-org-coach-access';
import type { OrgCoachAccess } from '@/lib/coach-access';
import type { WorkspaceDoor } from '@/lib/user-contexts';
import FocusedPageBar from '@/components/shared/FocusedPageBar';
import { isClubPlan } from '@/lib/module-entitlements';
import { CLUB_CHECKLIST_NAME } from '@/lib/club-setup-words';
import { isTournamentPagePath, tournamentWalled } from '@/lib/tournament-wall';
import styles from './admin.module.css';

// Admin Design Continuity — the admin's frame (the rail, the phone bar, the phone's program row) and the
// club's morning brief, each in its own chunk. They were split off in slice 1 so the dev-only switch's
// frame rode no production page; since the release they render on every admin page, and they STAY
// dynamic on purpose (Part B, 2026-09-29): a static import moves their stylesheets within the bundle,
// and equal-weight rules resolve by bundle order — a pixel risk the cleanup has no reason to take.
// Still server-rendered, so the first paint is the frame with no flash.
const AdminKitRail = dynamic(() => import('@/components/admin/kit/AdminKitRail'));
const AdminKitBottomNav = dynamic(() => import('@/components/admin/kit/AdminKitBottomNav'));
// Club Tier Stage 1 — the morning brief, read once for the hub, the rail and the phone bar (and the
// plan-aware program order they share).
const ClubBriefProvider = dynamic(() => import('@/components/admin/kit/club/ClubBriefProvider').then(m => m.ClubBriefProvider));

export default function AdminChrome({
  children,
  clubShape,
  coachAccess,
  workspaces,
}: {
  children: React.ReactNode;
  /** What the club runs, read on the server (navigation Phase 1 Part B): the sidebar's first paint. */
  clubShape?: ClubShape;
  /** The person's coach access here, read by the layout (Lighter page loads 4a); "none" when it was not read (a cancelled
   *  club) or the read failed — no Coaches Portal door, as a failed fetch gave. */
  coachAccess: OrgCoachAccess;
  /** The Workspaces pill's list, read by the layout (Lighter page loads 4a). */
  workspaces: WorkspaceDoor[];
}) {
  // All hooks must be called unconditionally — before any early return.
  const pathname = usePathname();
  const { currentOrg, userRole, userCapabilities } = useOrg();
  // ⚖ Club seats Stage 4, ruling 13 (legal MUST 9): on a tournament page, someone the wall stops sees no tournament identity in
  // the header — the org's name alone, as a cancelled account does (lib/tournament-wall.ts; the page itself is the server's wall).
  const tournamentWall = isTournamentPagePath(pathname, `/${currentOrg?.slug ?? ''}/admin`)
    && tournamentWalled({ role: userRole, capabilities: userCapabilities }, currentOrg);
  // Focused shells (onboarding / help / tournament-preview) render no sidebar or bottom nav, so no
  // bell or badge consumes the notification count there. Compute this up front to gate the hook below.
  const isOnboarding = pathname.endsWith('/admin/onboarding');
  const isTournamentPreview = pathname.includes('/admin/tournaments/preview/');
  // The Public site editor's preview of the club's home (Public site builder, 2026-10-21): shown in a frame inside the
  // editor, so it is the club's page alone — no rail, no bars, the kit off — in the club's own light frame.
  const isClubSitePreview = pathname.endsWith('/admin/public-site/preview');
  const isHelp = pathname.includes('/admin/help');
  const isFocusedAdmin = isOnboarding || isHelp;
  // ⚖ A FOCUSED PAGE WEARS THE FRAME IT WAS OPENED FROM, ON A PHONE (One app C1-C, owner ruling P5 + asks 1 and 6, 2026-12-19):
  // Help, and the club's setup checklist (the onboarding address shows it to a club's owner — the same rule the page reads), take
  // the title bar with a back arrow (`FocusedPageBar`) and the admin's bottom bar at 900px and under. Both draw nothing above
  // 900, so a computer keeps the focused page. The first-run gate on the same address (choosing a plan, paying, a new
  // organizer's first tournament) stays a focused page with neither: there is no workspace behind it yet.
  const isClubChecklist = isOnboarding && userRole === 'owner' && isClubPlan(currentOrg?.planId);
  const phoneFramed = isHelp || isClubChecklist;
  // Either preview is the public page alone, in a bare shell (the tournament's inside an island; the club's in its own frame).
  const isPreviewShell = isTournamentPreview || isClubSitePreview;
  const isFocused = isFocusedAdmin || isPreviewShell;

  // Own the unread notification count ONCE for the whole admin shell — the desktop top-strip bell
  // (Stage C: moved up from the sidebar) and the mobile More-tab badge both read it, so a single
  // fetch + Realtime channel serves both (both are always mounted; CSS just hides one per
  // breakpoint). Skip it on focused shells that render no consumer, so we never hold a Realtime
  // channel open with nothing reading it.
  // A cancelled account has one page and no bell (below), so nothing reads the count there either.
  const isCanceled = currentOrg?.subscriptionStatus === 'canceled';
  const notif = useNotificationUnread((!isFocused || phoneFramed) && !isCanceled ? orgBell(currentOrg?.id) : null);
  // A club reactivated in place (the org refreshes, the layout does not): the layout skipped the coach door and the club's
  // shape while it was cancelled, so ask the server for them once, or the rail would draw without them until a reload
  // (Lighter page loads 4a, /review).
  const router = useRouter();
  const wasCanceled = useRef(isCanceled);
  useEffect(() => {
    if (wasCanceled.current && !isCanceled) router.refresh();
    wasCanceled.current = isCanceled;
  }, [isCanceled, router]);
  // Chat unread is NOT hoisted here: the strip's chat door was removed (owner ruling
  // 2026-07-31 — chat is a section of the work, not an exit), so the rail's tournament
  // Chat badge is the only consumer again and self-serves, gated to tournament routes.

  // Cancelled-account redirect guard.
  // useOrg() provides the subscription status synchronously (from initialOrg set in the layout),
  // and usePathname() provides the current path on both server and client, so both agree on this
  // output — no hydration mismatch, no content flash, no loop.
  const billingPath = currentOrg ? getBillingHref(currentOrg) : null;
  if (isCanceled && billingPath && !pathname.startsWith(billingPath)) {
    return <CancellationGuard />;
  }
  // ⚖ A CANCELLED ACCOUNT HAS ONE PAGE (owner 2026-11-05): Plan & billing, with the reactivate control. Past the
  // guard above, a cancelled org is standing on it — so the tools' frame is not drawn at all (no rail, no phone bar,
  // no flip to a public site whose pages are suspended), rather than drawn and bounced back. Only the
  // strip stays, on a phone too: the account menu and Workspaces are the exits. Mirrors the Coaches Portal's one door
  // for a team with no live season (`CoachTeamSeasonGate`). Every nav reads THIS one flag.
  const suspended = isCanceled;
  // The kit's ground (the coach shell's page tone and grid). Not on the help guide: when the guide
  // was pinned dark (until slice 5, R4) a cream margin round it would have been a third look, and it
  // moved onto the theme on the shell's own ground — the ground walk §245 W6 passed.
  const kitGround = !isHelp;
  const shellClassName = isPreviewShell
    ? styles.adminPreviewShell
    : `${styles.adminShell} ${isFocusedAdmin ? styles.adminShellFocused : ''}${kitGround ? ` ${styles.adminShellKit}` : ''}${suspended ? ` ${styles.adminShellSuspended}` : ''}`;
  const mainClassName = isPreviewShell
    ? styles.adminPreviewMain
    : `${styles.adminMain} ${isFocusedAdmin ? styles.adminMainFocused : ''}${phoneFramed ? ` ${styles.adminMainFramed}` : ''}${kitGround ? ` ${styles.adminMainKit}` : ''}`;

  const frame = (
    <>
      <CancellationGuard />
      <AdminTitleManager />
      <FeedbackRequestIdProvider />
      {/* R2 on the preview's own GROUND too (slice 6, the preview's Warm tab bar): the preview shell
          paints `--pitch-black`, which the kit turns to paper in Warm, and the public top-tab row is a
          92%-opaque bar composited over it — its tab labels fell to 4.40:1. The island below restores
          the public palette only INSIDE `main`; marking the shell as well puts the public ground back
          under everything the preview draws. */}
      {/* `data-admin-locked`: the app-shell form (a phone locks it to the screen, its main the one scroller), so the
          document's generic bottom-bar reserve stands down for it (globals.css). Not the focused or preview shells,
          which scroll the document. */}
      <div className={shellClassName} {...(isTournamentPreview ? { 'data-public-preview': '' } : {})} {...(!isFocused ? { 'data-admin-locked': '' } : {})}>
        {/* Stage C — the operator frame strip: desktop-only fixed top bar (wordmark → Home,
            bell · account · Workspaces). NO chat door: chat is a destination for a fan and a
            SECTION OF THE WORK for an operator, so the strips deliberately don't eject into
            consumer chrome (binding ruling 2026-07-31; this comment still listed the removed
            door until the 2026-08-01 top-nav audit). Mounted INSIDE the shell so the strip can
            read the shell's own --admin-topstrip-h (custom properties don't reach siblings);
            position:fixed keeps it out of the flex flow regardless. The shell + rail +
            event header all offset by the same var (admin.module.css). */}
        {!isFocused && (
          <AdminTopStrip
            notifCount={notif.count}
            onNotifCountChange={notif.setCount}
            suspended={suspended}
            workspaces={workspaces}
          />
        )}
        {!isFocused && !suspended && <AdminKitRail />}
        {phoneFramed && !suspended && currentOrg?.slug && (
          <FocusedPageBar
            name={isHelp ? 'Help' : CLUB_CHECKLIST_NAME}
            // Help goes back to where it was opened (inside this organization's admin), else the organization's first page;
            // the checklist's way up is the club's Overview, the page its "Continue setup" lives on.
            fallback={{ href: `/${currentOrg.slug}/admin`, label: 'the Overview' }}
            within={isHelp ? undefined : []}
          />
        )}
        <main className={mainClassName}>
          {isFocused ? (
            // R2 — a public page previewed inside the admin is the public page: the island puts back
            // the org's colours and the public dark palette (globals.css, `data-public-preview`). The
            // kit is OFF for every component inside it, too (slice 4c): a shared part that asks —
            // a portaled bottom sheet — must answer as the public page it sits in.
            isTournamentPreview
              ? <div className={styles.previewIsland} data-public-preview><AdminKitProvider on={false}>{children}</AdminKitProvider></div>
              : isClubSitePreview
                ? <AdminKitProvider on={false}>{children}</AdminKitProvider>
                : children
          ) : (
            <>
              {/* The Flip: one persistent shell header (event/org identity + status + pill), desktop
                  and mobile. Sticky, and never shrinks on scroll (Admin header bar, 2026-11-07).
                  Supersedes the old mobile top bar + the floating desktop pill. */}
              <AdminEventHeader suspended={suspended || tournamentWall} />
              <div className={styles.mainPad}>
                {!suspended && <EnablePushBanner />}
                {/* ⚰ The phone's "In <program>" row retired (Club Tier Stage 13i, A6): every place's pages are its own tab row. */}
                {children}
              </div>
            </>
          )}
        </main>
      </div>
      {(!isFocused || phoneFramed) && !suspended && <AdminKitBottomNav notifUnread={notif.count} />}
    </>
  );

  return (
    // ⚖ The coach-access answer the layout read once (Lighter page loads 4a): every `useCurrentOrgCoachAccess` below reads it
    // and fetches nothing. It lives in this render, which a sign-out unmounts — never a module cache.
    <AdminCoachAccessSeed access={coachAccess}>
    <AdminDensityProvider>
      <AdminWorklistProvider>
        {/* The one setup wizard every door opens (Tournament admin redesign Stage 4, D2): above the pages
            so its notice survives the move to the new draft's board. */}
        <SetupWizardProvider>
          {/* A club place hands the pinned bar its name, facts and tab row (Admin header bar Phase 2) — the bar above
              the page and the place's frame inside it both sit under this one hand-off. */}
          {/* What the strip names on a computer, decided once for the strip and every page header (navigation Phase 2 Part B). */}
          <DeskTitleProvider suspended={suspended}>
            {/* The page's "?" (navigation Phase 6b): a page whose topic is its own state (the dashboard's board) hands it to the
                strip and the bar through this one channel — the Coaches Portal's, shared (`PageHelpChannel`). */}
            <PageHelpChannelProvider>
              <ClubBriefProvider seedShape={clubShape}><AdminBarPlaceProvider>{frame}</AdminBarPlaceProvider></ClubBriefProvider>
            </PageHelpChannelProvider>
          </DeskTitleProvider>
        </SetupWizardProvider>
      </AdminWorklistProvider>
    </AdminDensityProvider>
    </AdminCoachAccessSeed>
  );
}
