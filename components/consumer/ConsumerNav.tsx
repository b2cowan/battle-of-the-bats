'use client';
/**
 * components/consumer/ConsumerNav.tsx
 *
 * Primary navigation for the consumer shell (Unified Home IA redesign, Phase 0).
 * Renders an app-like top bar and a mobile bottom tab bar — the same responsive
 * pattern the rest of the site uses (top links ≥900px, bottom nav below).
 *
 * ⚖ Since One app R1 (owner 2026-12-16; Session 3, 2026-12-18) the SIGNED-IN tabs are Today / Schedule / Inbox / Account (ALL_TABS below); the
 * visitor's stay Home / Scores / Sign in. The history below describes how Home came to be the visitor's front page.
 *
 * Tabs: Home / Scores / Chat / Account — STATE-BASED since Desktop Public UX Phase 1
 * (WI-4/WI-5): anonymous visitors see the browsable tabs (Home, Scores) with Chat +
 * Account collapsed into one Sign In door; the full four-tab row is signed-in chrome.
 * Home lives at /discover (the canonical, SEO-bearing directory URL — unchanged);
 * only its label/icon change. It absorbs the retired Discover + Following tabs and
 * the /home workspace launchpad. On desktop the header also carries the organizer
 * affordances (Pricing + the "Get started" persona menu + one operator pill +
 * Sign In) so desktop visitors who land here from search can still convert or sign in.
 *
 * ⚖ CHAT IS PAUSED (owner, 2026-10-18 — lib/chat-pause.ts; ruling P2): the Chat tab, the tournament strip's chat
 * icon and the unread polling are gone while the switch is on, and the place is left EMPTY on purpose — the signed-in
 * bar is Home · Scores · Account, the same shape as the signed-out Home · Scores · Sign In.
 */
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePublicPathname, useSignInHref } from '@/lib/use-public-pathname';
import { TapCover, TapSignal } from '@/components/shared/TapAnswer';
import { useTap } from '@/lib/tap-answer';
import { APP_LOADING, barWords } from '@/lib/bar-loading-words';
import { Home, Radio, MessageCircle, User, LogIn, Sun, Inbox, CalendarDays } from 'lucide-react';
import { useChatUnread } from '@/lib/use-chat-unread';
import { CHAT_PAUSED } from '@/lib/chat-pause';
import { usePendingInviteCount } from '@/lib/use-pending-invites';
import { useNotificationUnread } from '@/lib/use-notification-unread';
import { ALL_BELL } from '@/lib/notification-bell-scope';
import { useClientSignedIn } from '@/lib/use-client-signed-in';
import { useRoleSummary, resolveOperatorDoor, type OperatorDoor } from '@/lib/use-role-summary';
import { usePublicFlip } from '@/lib/use-public-flip';
import FlipPill from '@/components/shared/FlipPill';
import flip from '@/components/shared/FlipPill.module.css';
import WorkspacesPill from '@/components/shared/WorkspacesPill';
import AccountMenu from '@/components/shared/AccountMenu';
import type { WorkspaceDoor } from '@/lib/user-contexts';
import { isOwnWorkspace } from '@/lib/workspace-labels';
import { isWarmSkinPath, showsTournamentChrome } from '@/lib/consumer-routes';
import StartMenu from './StartMenu';
import styles from './ConsumerShell.module.css';
import warm from './warmTheme.module.css';
import BrandLockup from '@/components/shared/BrandLockup';
import ConsumerPageBar from './ConsumerPageBar';
import { consumerBarAt } from '@/lib/consumer-page-bar';
import { useOrgNav } from '@/components/OrgNavContext';
import { useStandalonePWA } from '@/lib/device';

// ⚖ THE SIGNED-IN BAR (One app R1, owner rulings 2026-12-16, final since Session 3 on 2026-12-18): Today · Schedule ·
// Inbox · Account, in the browser and the app alike. Today replaces Home there — Home (`/discover`, find a tournament, team
// or club) stays at its address and is reached from Today's search button. Schedule takes Scores' place with the calendar
// symbol (Schedule ruling 6): Scores keeps its page, opened from the "Scores" row at the end of Today's Following, and keeps
// its tab in the visitor's bar. Chat, while paused, is not drawn.
const ALL_TABS = [
  { href: '/today', label: 'Today', icon: Sun },
  { href: '/schedule', label: 'Schedule', icon: CalendarDays },
  { href: '/chat', label: 'Chat', icon: MessageCircle },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/account', label: 'Account', icon: User },
] as const;
// While chat is paused its tab is not drawn, and nothing takes its place (ruling P2).
const TABS = ALL_TABS.filter(t => !(CHAT_PAUSED && t.href === '/chat'));

// The visitor's bar is unchanged (ruling 4): Home · Scores, then the Sign in tab drawn below.
const SIGNED_OUT_TABS = [
  { href: '/discover', label: 'Home', icon: Home },
  { href: '/scores', label: 'Scores', icon: Radio },
] as const;

// The nav skin follows the content. Warm surfaces = the four consumer-shell tabs PLUS the coach
// sign-up journey (/start + /coaches/start + the post-provision success screen), via `isWarmSkinPath`
// (the single source of truth in lib/consumer-routes). The `/auth` family — including select-org and
// suspended — is INSIDE that set and follows the user's theme like every other tab: the old R1-4
// "auth stays dark" carve-out was superseded once warm became the platform default
// (design_decisions 2026-07-23), and leaving the note here described a rule the code stopped
// following. Corrected 2026-08-01 (top-nav audit §4). Since The first look 1d (Ask 10, owner 2026-10-19) the
// journey follows the setting too: a Dark account stays dark from a sign-up's first screen to its last.
const underPrefix = (path: string, p: string) => path === p || path.startsWith(p + '/');

/** Space-holder for the strip's operator slot while the answer is in flight. FlipPill's own
 *  `pending` branch renders it invisible-but-sized, so the row never jumps and never paints a
 *  door it has to take back. The target is never navigable — it exists only to size the space. */
const FLIP_SLOT_PENDING = { kind: 'single' as const, target: { href: '#', label: 'Admin' }, pending: true };

export default function ConsumerNav({
  signedIn: signedInProp = false,
  isCoach = false,
  adminHref = null,
  workspaces = [],
  startMenu,
  variant = 'consumer',
  chatBackPath = null,
}: {
  signedIn?: boolean;
  /** Account has a coach context (Basic or Premium) — surfaces the coaches hub
   *  in the desktop utility area (Phase 3). Mobile stays four tabs; the Account
   *  tab carries the same door there. */
  isCoach?: boolean;
  /** The account's primary org-workspace destination, SSR'd by dynamic mounts (the
   *  consumer layout / coach journey chrome) from the access contexts. Drives the ONE
   *  persistent operator pill (WI-3): Admin Area outranks the coaches pill. The
   *  tournament variant resolves the same doors client-side via useRoleSummary. */
  adminHref?: string | null;
  /** Stage D.2: every place the account holds, SSR'd by the same dynamic mounts from the
   *  same shared resolver as Home's cards. 2+ turns the operator pill into the
   *  "Workspaces ▾" popover; 0–1 keeps the direct labelled door (zero change). The
   *  tournament variant gets the identical list client-side via useRoleSummary. */
  workspaces?: WorkspaceDoor[];
  /** Persona-menu gating resolved server-side (lib/start-menu.ts) by mounts that are
   *  already dynamic. Omitted → StartMenu's safe defaults (chooser-routed, league hidden). */
  startMenu?: { coachHref: string; showLeague: boolean; showClub?: boolean };
  /** A3 QA (2026-07-27): the coach shell passes its CURRENT portal path here so the
   *  Chat tab deep-links `/chat?back=…` — the Chat surface then offers a "back to
   *  your Coaches Portal" return to the exact page the coach left. Null (all other
   *  mounts) keeps the plain `/chat` href — fans never see the affordance. */
  chatBackPath?: string | null;
  /** 'consumer' (default): the warm shell nav (top bar + bottom bar) mounted by the
   *  (consumer) layout, identity SSR'd via the `signedIn` prop. 'tournament' (Phase 5):
   *  the persistent bottom bar ONLY, root-mounted + self-gating on public tournament
   *  routes, in the NEUTRAL venue-following skin (no warm classes → the tournament's
   *  :root override themes it), with identity resolved CLIENT-SIDE — the tournament
   *  HTML is service-worker-cached anonymously, so identity must never be SSR'd in.
   *  'coach' (A2, 2026-07-25): mounted INSIDE CoachPortalShell on the free coach portal —
   *  the bottom bar ONLY since 2026-10-13 (Free coach header parity): on a computer the free
   *  portal wears the paid CoachTopStrip instead of this top bar, and on a phone the coach
   *  team/event header already owned the top of the screen. Since 2026-10-15 (the phone step)
   *  only on a portal page with NO team — a team's pages wear the team bar (CoachFreeBottomNav). */
  /*  'club' (One app C1-B, owner ruling P4 2026-12-19): mounted by the club's frame (ClubFrame), the bottom bar ONLY, with
   *  identity resolved client-side like the tournament's. Drawn into every club page and hidden in a browser by the frame's
   *  CSS, so inside the app it is there at first paint with no flash. */
  variant?: 'consumer' | 'tournament' | 'coach' | 'club';
}) {
  const pathname = usePublicPathname();
  const signInHref = useSignInHref();
  const params = useParams();
  const isActive = (href: string) => underPrefix(pathname, href);
  // ⚖ A tapped tab lights, and the bar names it, before its screen arrives (One app C2-A, 2026-12-21; lib/tap-answer.ts). The
  // phone's bottom tabs and the page bar only: a computer's top links light with the page, as they did.
  const tap = useTap();
  const isLit = (href: string) => (tap ? tap.path === href : isActive(href));

  // Phase 5 tournament variant self-gates to REAL public tournament routes, needing
  // BOTH signals: showsTournamentChrome excludes org pages + every operator shell —
  // including the admin PREVIEW, whose route ALSO carries a [tournamentSlug] param, so
  // the param alone is not sufficient there — while the param additionally guards org
  // pages against a drifted section list (they lack the param). See lib/consumer-routes.
  // And never on the root 404 (owner ruling 2026-11-19): a made-up `/x/y` address matches the route, so the browser
  // carries the param, but the layout found no event — no look to take, and every door leads into nothing.
  const { notFoundPage } = useOrgNav();
  const onTournamentRoute =
    variant === 'tournament' && showsTournamentChrome(pathname) && !!params?.tournamentSlug && !notFoundPage;

  // A CLUB's own public pages take NO platform bar in a browser, at any width (Club Tier Stage 4b-1, Ask 8, ruled
  // 2026-10-19 — reversing D1's phone bar of 2026-08-01): the club's own bar carries Sign in, and a family on the club's
  // site sees the club's site. So the root-mounted tournament variant renders only on a tournament route — a club page
  // falls out at the `!onTournamentRoute` return below. ⚖ INSIDE THE APP a club's pages wear the app's bar (One app C1-B,
  // ruling P4, 2026-12-19, narrowing Ask 8 there only): the club's frame mounts the 'club' variant itself, the one place
  // that knows a page wears the club's site, and its CSS hides it in a browser.
  const onClubPage = variant === 'club';
  // The club bar is drawn only in the app, so only there does it ask who is signed in (and fetch the tabs' counts): a
  // browser never pays for a bar it hides. The ONE installed test (lib/device.ts), false in server HTML.
  const installed = useStandalonePWA();

  // Tournament (and club) identity resolves CLIENT-SIDE via the shared hook (getSession = a local
  // cookie read; anonymous visitors never hit the network; re-resolves on SPA sign-in/
  // out). Inert off those routes; the consumer variant keeps its SSR prop — identity
  // is NEVER SSR'd into SW-cached public HTML (the shared-device replay guard).
  const clientSignedIn = useClientSignedIn(onTournamentRoute || (onClubPage && installed));
  const signedIn = variant === 'tournament' || onClubPage ? clientSignedIn : signedInProp;

  // Unified cross-tab badge policy (Phase 5, owner-ratified): a red count means "something is
  // waiting for you to act." Two tabs qualify — Chat unread (rolled up, self-muted rooms excluded
  // server-side; R3-1) and Home pending team/org invitations. Scores carries NO nav badge: its
  // "Live · N" already lives in-page, and a badge lit every game-day would dull the red's meaning. Schedule carries none
  // either (One app R1, Session 3): what is coming is not waiting on anyone. Signed-out visitors fetch neither. Keyed by href so both nav loops read `badges[href]`.
  const chatUnread = useChatUnread(signedIn && !CHAT_PAUSED);
  const pendingInvites = usePendingInviteCount(signedIn);
  // Inbox: every unread notice across every bell the person holds (ruling 5, "counts everything unread"). A Needs-
  // attention notice read but not yet done stays pinned in the Inbox and no longer counts — the portals' own rule.
  const { count: inboxUnread } = useNotificationUnread(signedIn ? ALL_BELL : null);

  // WI-3/WI-4: the tournament strip resolves the operator doors + chat membership
  // CLIENT-side (same rule as identity — never SSR'd into SW-cached tournament HTML).
  // Inert everywhere else and for anonymous visitors (no network).
  // Strip-only: the doors this feeds exist only on the tournament strip (a club's own pages draw
  // their own bar, which resolves its staff door itself — Club Tier Stage 4b-1).
  const roleSummary = useRoleSummary(onTournamentRoute && signedIn);

  // ONE operator door on a public event page, and it lives HERE — in the nav, the same slot the
  // consumer screens put it in (owner call 2026-07-31: consistency between screens). Before this
  // there were two on desktop: this strip's global pill AND the event header's Flip.
  //
  // The slot fills with the best door available, in this order:
  //   1. the Flip — page-matched and scoped to THIS event, so it beats a global pill outright;
  //   2. the global operator pill — for an operator who is a plain fan of this particular event
  //      (their own workspace is still one click away);
  //   3. the "Get started" menu — fans and anonymous visitors, unchanged.
  // Shares one cached request per event with the phone-width header Flip, and stays silent for
  // anonymous visitors.
  // Both values come from the ONE hook, so the "still waiting" flag can never conclude the answer
  // has landed before the answer exists. An earlier version ran a second, independently-gated
  // readiness probe here; it could finish first and drop the slot back to the acquisition CTA for a
  // beat — the exact flash the placeholder exists to prevent, and worst on the admin→public trip
  // where the roles answer is already cached. Signed-out visitors are never held: their CTA is the
  // right answer and needs no lookup.
  const { resolution: eventFlip, resolving: stripDoorResolving } = usePublicFlip();
  // Stage D.2: the shared pill-vs-popover resolver (2+ places → Workspaces popover).
  const stripDoor = resolveOperatorDoor(roleSummary?.workspaces, roleSummary?.adminHref, roleSummary?.coachHref);

  // The root-mounted tournament variant renders on every route; bail here — AFTER the
  // hooks (React-safe) but BEFORE building any badges/markup — so it's free off its own
  // routes.
  if (variant === 'tournament' && !onTournamentRoute) return null;

  const cap = (n: number) => (n > 9 ? '9+' : String(n));
  // Chat carries the coach return path when the coach shell provides one (tab-active
  // matching keys off `pathname`, so the query never affects highlight state).
  const tabHref = (href: string) =>
    href === '/chat' && chatBackPath ? `/chat?back=${encodeURIComponent(chatBackPath)}` : href;
  // Invitations moved with the signed-in front page: Home's badge is Today's (One app R1) — Today lists them first.
  const badges: Record<string, string | null> = {
    '/today': pendingInvites > 0 ? cap(pendingInvites) : null,
    '/inbox': inboxUnread > 0 ? cap(inboxUnread) : null,
    '/chat': chatUnread > 0 ? cap(chatUnread) : null,
  };
  // Distinct screen-reader phrasing per badge so the count stays meaningful (invites vs unread).
  const badgeNoun: Record<string, string> = { '/today': 'pending invitations', '/inbox': 'unread', '/chat': 'unread' };

  // State-based chrome (Phase 1, WI-5): anonymous visitors get the browsable tabs only —
  // Chat and Account are sign-in walls for them, so both collapse into the single Sign In
  // door appended below. The full four-tab row is signed-in chrome. (On the tournament
  // variant `signedIn` is client-resolved, so SW-cached HTML correctly ships anonymous.)
  const visibleTabs: readonly { href: string; label: string; icon: typeof Home }[] = signedIn ? TABS : SIGNED_OUT_TABS;
  // The phone tab STAYS on the auth pages and renders as the CURRENT tab there (below) — it is
  // the only tab that represents the sign-in screen, and hiding it left that screen as the one
  // surface in the shell with no tab of its own: two dim tabs, nothing highlighted, no answer to
  // "where am I". A location marker is not an offer, so the "don't door into the room you're
  // standing in" rule (which still hides the desktop `utilCta` button) is not violated by it.
  const showSignInTab = !signedIn;

  // Shared bottom-tab items — identical in both variants (the tournament variant
  // renders ONLY these, neutral-skinned; the consumer variant pairs them with the
  // warm top bar). On a tournament route none of Home/Scores/Chat/Account is a path
  // prefix, so every tab renders NEUTRAL — signalling a nested context, never a false
  // "you are on Discover/Scores".
  const tabItems = visibleTabs.map(({ href, label, icon: Icon }) => {
    const active = isLit(href);
    const badge = badges[href];
    return (
      <Link
        key={href}
        href={tabHref(href)}
        className={`${styles.tab} ${active ? styles.active : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <span className={styles.iconWrap}>
          <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
          {active && <span className={styles.activeDot} />}
          {badge && <span className={styles.tabBadge} aria-label={`${badge} ${badgeNoun[href] ?? 'unread'}`}>{badge}</span>}
        </span>
        <span className={styles.label}>{label}</span>
        <TapSignal path={href} words={barWords(APP_LOADING, href)} />
      </Link>
    );
  });
  const bottomTabs = (
    <>
      {tabItems}
      {showSignInTab && (
        // Active via the SAME prefix helper every other tab uses, which lands the rule for free:
        // current on /auth/login (and its recovery children), a live link everywhere else in the
        // family — including /auth/signup, where "already have an account?" is a real door.
        // From a registration page it comes back to the form (signInHrefFor says why only there).
        <Link
          href={signInHref(pathname)}
          className={`${styles.tab} ${isLit('/auth/login') ? styles.active : ''}`}
          aria-current={isLit('/auth/login') ? 'page' : undefined}
        >
          <span className={styles.iconWrap}>
            <LogIn size={22} strokeWidth={isLit('/auth/login') ? 2.5 : 1.8} />
            {isLit('/auth/login') && <span className={styles.activeDot} />}
          </span>
          <span className={styles.label}>Sign in</span>
          <TapSignal path="/auth/login" words={APP_LOADING['/auth/login']} />
        </Link>
      )}
    </>
  );

  // Shared top-bar content — the wordmark, the visible tab links, and the organizer
  // utility cluster (consumer/coach variants only since WI-4 — the tournament strip
  // builds its own state-based content below).
  // On a computer, Account is not a tab: it is the same person icon + in-place menu every other bar wears,
  // at the right, just left of the operator door (owner 2026-10-23, reversing the 2026-10-16 "tabs stay links"
  // carve-out for the top bar only). The phone bottom bar keeps Account as a tab — it has to say "you are
  // here" — so `visibleTabs` (and `tabItems`) are untouched.
  const topLinks = visibleTabs.filter(t => !(signedIn && t.href === '/account')).map(({ href, label }) => {
    const active = isActive(href);
    const badge = badges[href];
    return (
      <Link
        key={href}
        href={tabHref(href)}
        className={`${styles.topLink} ${active ? styles.active : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        {label}
        {badge && <span className={styles.topBadge} aria-label={`${badge} ${badgeNoun[href] ?? 'unread'}`}>{badge}</span>}
      </Link>
    );
  });
  // The nav skin decision, shared by the pill popover and the bar classes below (pure,
  // variant+path only — safe to compute before the tournament early return never uses it).
  const warmRoute = isWarmSkinPath(pathname) || variant === 'coach';
  // The one name (BrandLockup, P9) — shared by the consumer top bar and the tournament strip. On the app's warm
  // routes it follows the account's Warm / Dark; on a public tournament page's strip it is the one-colour lockup in
  // the strip's own ink, because that page's light or dark is the organizer's.
  const wordmark = (
    <BrandLockup href="/discover" tone={warmRoute ? 'follow' : 'mono'} size={17} className={styles.wordmark} />
  );

  // ONE persistent operator door (WI-3 precedence + Stage D.2 pill-vs-popover), via the
  // shared resolver: 2+ places → the "Workspaces ▾" popover (every place, one tap each,
  // in Home's order — including the one you're in: a chooser shows the same named
  // destinations every time, FlipPill ruling 2026-07-28); 0–1 → the direct labelled pill.
  // The coach shell (variant 'coach') IS the Coaches Portal — a self-referential door is
  // noise, so its coach door only feeds the SINGLE-pill branch outside that shell.
  const operatorDoor: OperatorDoor | null = signedIn
    ? resolveOperatorDoor(workspaces, adminHref, isCoach && variant !== 'coach' ? '/coaches' : null)
    : null;

  // R11 (owner-directed 2026-08-01; BUSINESS_DECISIONS "Acquisition chrome is for PROSPECTS"):
  // acquisition items leave the chrome of anyone who already operates here. An operator has
  // adopted the tool — a permanent sales link in their everyday bar reads as being marketed to
  // inside it. Anonymous visitors and workspace-LESS accounts are prospects and keep both doors,
  // unchanged: that chrome is ratified (WI-1/WI-2), and this amends its matrix by adding the
  // operator state rather than superseding it.
  //
  // Read from the SAME signal the operator pill uses — no new plumbing, so the two can never
  // disagree about who is an operator. Deliberately NOT `operatorDoor !== null`: inside the coach
  // shell the coach door is suppressed (a self-referential door is noise), so a single-team coach
  // standing in their own portal would resolve to null and wrongly be shown the sales links.
  //
  // Operators reach plans where billing lives — their in-app plan & billing screen carries the one
  // "Compare all plans →" door out, and the now viewer-aware pricing page (R4) deep-links back
  // into billing rather than the sign-up funnel.
  // A camp instructor's card is not a place of their own (isOwnWorkspace): an instructor keeps the prospect's doors.
  const holdsWorkspace = signedIn && (workspaces.some(isOwnWorkspace) || !!adminHref || isCoach);

  // ⚖ AT PHONE WIDTH THE BAR NAMES THE PAGE (One app C1-A, owner 2026-12-19): the mark or the back arrow, the page's name and
  // its own button (ConsumerPageBar); the lockup row below is the computer's and folds away at 900px and under. A page the map
  // does not know keeps the old bar (`topbarPaged` is only set when there is a page bar).
  // Worked out once, and only where this top bar is drawn (the tournament strip and the coach shell never draw it).
  const shownPath = tap?.path ?? pathname;
  const bar = variant === 'consumer' ? consumerBarAt(shownPath, signedIn) : null;
  const pageBar = bar ? <ConsumerPageBar bar={bar} pathname={shownPath} signedIn={signedIn} arriving={!!tap} /> : null;
  // The cover over the old screen (C2-A). On the app's own pages it starts under this bar. On a tournament's, a club's or the free
  // portal's page the top of the screen is theirs, so the cover takes it too and wears the bar the tapped screen will wear.
  const arrivingBar = (path: string) => {
    const next = consumerBarAt(path, signedIn);
    return next && <div className={styles.tapCoverBar}><ConsumerPageBar bar={next} pathname={path} signedIn={signedIn} arriving /></div>;
  };
  const tapCover = <TapCover className={`${warm.warmTab} ${styles.tapCover}`} topBar={variant === 'consumer' ? undefined : arrivingBar} />;

  const topBarInner = (
    <>
      {pageBar}
      <div className={styles.topLeft}>
        {wordmark}
        <nav className={styles.topNav} aria-label="Primary">{topLinks}</nav>
      </div>
      <div className={styles.topUtil}>
        {!holdsWorkspace && (
          <>
            {/* Standing Pricing link (WI-1) — the low-commitment RESEARCH door. Kept alongside the
                persona menu for prospects: hiding price behind a CTA reads as "call us" and fights
                the self-serve free-tier motion (owner answered this explicitly, 2026-08-01). */}
            {/* Never inside the store app (lib/app-shell.ts; plan §8.3): our plans are not sold there. */}
            <Link href="/pricing" className={styles.utilLink} data-store-hidden="">Pricing</Link>
            {/* The ratified CTA, a persona menu (WI-2) — the ACTION door, all four paths named. */}
            <StartMenu coachHref={startMenu?.coachHref} showLeague={startMenu?.showLeague} showClub={startMenu?.showClub} />
          </>
        )}
        {/* The account door: person icon, menu in place, LEFT of the operator door — the order the admin and
            coach bars use (bell, person, Workspaces). Lit while the visitor is on an Account page, since the
            tab that used to say so has left this row. Sign out stays on the page for the browsable tabs; on
            Account and Chat (signed-in only) it goes to the sign-in page, like the portals. */}
        {signedIn && (
          <AccountMenu
            className={`${styles.stripIcon} ${isActive('/account') ? styles.stripIconActive : ''}`}
            warm={warmRoute}
            showTheme
            signOutTo={isActive('/account') || isActive('/chat') ? 'sign-in' : 'here'}
          />
        )}
        {operatorDoor?.kind === 'workspaces' && (
          <WorkspacesPill workspaces={operatorDoor.workspaces} className={styles.utilCoach} warm={warmRoute} />
        )}
        {operatorDoor?.kind === 'pill' && (
          <Link href={operatorDoor.pill.href} className={styles.utilCoach}>{operatorDoor.pill.label}</Link>
        )}
        {/* Signed-out visitors keep a "Sign in" affordance (never ON the sign-in pages). Sentence case like
            the phone tab (The first look, Ask 13, owner 2026-10-19: this bar and the tabs read in sentence
            case for every visitor). It supersedes top-nav audit §D12's "Sign In" here; the marketing bar and
            the org identity row set it in capitals and move with The public face, warm. */}
        {!signedIn && !pathname.startsWith('/auth') && (
          <Link href={signInHref(pathname)} className={styles.utilCta}>Sign in</Link>
        )}
      </div>
    </>
  );

  // The club variant (One app C1-B): the phone bar only, in the tournament bar's light skin (drawn on the club site's card,
  // ConsumerShell.module.css), carrying the data-app-bar marker the club frame hides it by in a browser. No top strip: the
  // club's own band is the top of its pages, and a computer is unchanged.
  if (onClubPage) {
    return (
      <nav className={`${styles.bottomNav} ${styles.bottomNavTournament}`} aria-label="Primary" data-app-bar="">
        {bottomTabs}
      </nav>
    );
  }

  // Tournament variant (Phase 5 + Phase 3, state-based since Phase 1 WI-4 — binding
  // mockup: the fan-chrome addendum): the persistent app nav in the neutral
  // venue-following skin (no warm classes → the tournament :root override themes it).
  //   • ≤900px — the bottom bar (the branded event header owns the top), state-based
  //     like the consumer bar (anonymous = Home/Scores/Sign In).
  //   • >900px — a slim fixed STRIP with NO tab row: the org's side rail owns section
  //     nav, and dropping the platform "Home" link here kills the old Home-vs-Overview
  //     double-home ambiguity outright. Anonymous = Discover/Sign in/Run a tournament;
  //     a signed-in fan earns a chat door only with ≥1 real conversation, plus a compact
  //     Account avatar (the shared in-place menu); an operator gets the persistent role pill
  //     instead of the CTA.
  if (variant === 'tournament') {
    // The Flip renders through the shared control — same icon, same popover for a multi-hat
    // account — icon-only (owner 2026-10-20), a bare icon door beside this row's Account and Chat
    // icons, in the `strip` variant's muted colour.
    // While the answer is still in flight the slot holds its space and shows nothing, rather than
    // painting the acquisition CTA and taking it back.
    // Stage D.2 on the strip too, via the same shared resolver: an operator who is a
    // plain fan of THIS event (no Flip) with 2+ places gets the honest Workspaces
    // popover instead of the silent precedence winner.
    const doorSlot = stripDoorResolving
      ? <FlipPill resolution={FLIP_SLOT_PENDING} variant="inline" compact className={flip.strip} />
      : eventFlip
        ? <FlipPill resolution={eventFlip} variant="inline" compact className={flip.strip} />
        : stripDoor?.kind === 'workspaces'
          ? <WorkspacesPill workspaces={stripDoor.workspaces} className={styles.utilCoach} />
          : stripDoor?.kind === 'pill'
            ? <Link href={stripDoor.pill.href} className={styles.utilCoach}>{stripDoor.pill.label}</Link>
            : <StartMenu />;
    return (
      <>
        {/* data-app-bar: the app's bar. Under the public tournament frame (Stage 1, lib/public-frame.ts) a browser draws
            no app bar at any width — Sign in is in the organizer's band — and inside the installed app this strip stays
            (TournamentFrame.module.css). */}
        <header className={`${styles.topbar} ${styles.topbarStrip}`} data-app-bar="">
          <div className={styles.topLeft}>
            {wordmark}
            <nav className={styles.topNav} aria-label="FieldLogicHQ">
              <Link href="/discover" className={styles.topLink}>Discover</Link>
            </nav>
          </div>
          <div className={styles.topUtil}>
            {/* Membership-gated chat door — unread>0 also opens it, so a fan added to a
                room AFTER the one-shot role-summary fetch never has live messages with
                no visible way in (the unread hook is realtime; hasChat is not). */}
            {!CHAT_PAUSED && signedIn && (roleSummary?.hasChat || chatUnread > 0) && (
              <Link
                href="/chat"
                className={styles.stripIcon}
                aria-label={chatUnread > 0 ? `Chat — ${cap(chatUnread)} unread` : 'Chat'}
              >
                <MessageCircle size={17} strokeWidth={1.8} />
                {chatUnread > 0 && (
                  <span className={`${styles.topBadge} ${styles.stripBadge}`} aria-hidden>{cap(chatUnread)}</span>
                )}
              </Link>
            )}
            {/* The same in-place account menu the portal strips wear (owner ask 2026-10-16) —
                no theme block (the venue's colors rule here), and signing out keeps the fan on
                this event rather than throwing them to the sign-in page. */}
            {signedIn && <AccountMenu className={styles.stripIcon} signOutTo="here" />}
            {!signedIn && <Link href={signInHref(pathname)} className={styles.utilCta}>Sign in</Link>}
            {doorSlot}
          </div>
        </header>
        {tapCover}
        <nav className={`${styles.bottomNav} ${styles.bottomNavTournament}`} aria-label="Primary" data-app-bar="">
          {bottomTabs}
        </nav>
      </>
    );
  }

  // Consumer/coach variants only from here — the warm skin classes the tournament bar never
  // uses. The coach portal (A2) is warm-by-default + pref-gated exactly like the four tabs;
  // its routes aren't in isWarmSkinPath (that predicate also drives footer/theme-color for
  // the (consumer) group), so the variant itself carries the warm decision (warmRoute,
  // computed above the pill block since the Workspaces popover shares it).
  // Every warm bar follows the user's theme preference (Dark⇄Warm): the four consumer TABS (TH-1/TH-3), the coach
  // shell, and since The first look 1d (Ask 10, owner 2026-10-19) the sign-up JOURNEY too, whose pages now wear the
  // same pref-gated surface, so the bar and the page agree.
  const bottomNavCls = `${styles.bottomNav}${warmRoute ? ` ${warm.warmVars} ${styles.bottomNavWarm}` : ''}`;

  // The free coaches portal keeps only the PHONE bar (owner ruling 2026-10-13, Free coach header parity): on a
  // computer it wears the paid portal's strip (CoachTopStrip, mounted by CoachPortalShell) — the fan app's
  // Home · Scores · Chat · Account links leave its top. On a phone (2026-10-15) a team's pages wear the team
  // bar (CoachFreeBottomNav); this bar stays only where the page has no team (the shell decides).
  if (variant === 'coach') {
    return (
      <>
        {tapCover}
        <nav className={bottomNavCls} aria-label="Primary">
          {bottomTabs}
        </nav>
      </>
    );
  }

  const topbarCls = `${styles.topbar}${warmRoute ? ` ${warm.warmVars} ${styles.topbarWarm}` : ''}${pageBar ? ` ${styles.topbarPaged}` : ''}`;
  // Tells globals.css to paint <body> the paper under a warm page, so the end-of-page bounce shows
  // paper instead of the near-black base. 'pref': it follows the theme preference, like every warm page now.
  const warmBase = warmRoute ? 'pref' : undefined;

  return (
    <>
      <header id="consumer-topbar" data-tap-top="" className={topbarCls} data-warm-base={warmBase}>{topBarInner}</header>
      {tapCover}
      <nav className={bottomNavCls} aria-label="Primary">
        {bottomTabs}
      </nav>
    </>
  );
}
