import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement, isValidElement, type ComponentType, type ReactElement, type ReactNode } from 'react';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader } from './_billing-test-loader.ts';
import { coachBillingLink, coachHostedTournamentsLink, isStandaloneCoachOwner } from '../../lib/coach-billing-access.ts';
import { isTeamWorkspaceOrg } from '../../lib/team-workspace-kind.ts';
import type { Organization, OrgRole } from '../../lib/types.ts';
import { readCode, readSource } from './_source-code.ts';
import { NextRequest } from 'next/server';
import { proxy, config as proxyConfig } from '../../proxy.ts';
import { RESERVED_ORG_SLUGS } from '../../lib/reserved-slugs.ts';

const workspace: Organization = {
  id: 'workspace-a', slug: 'falcons', name: 'Falcons Coaches Portal', planId: 'team', ownPlanId: 'team',
  accountKind: 'team_workspace', subscriptionStatus: 'active', enabledAddons: [],
  subscriptionPeriod: 'monthly', teamLimit: 1, tournamentLimit: 1,
  isPublic: false, isDiscoverable: false, clubBookSharingEnabled: false, createdAt: '2026-10-01',
};
const pass = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
const nothing = () => null;

describe('the workspace tournament door needs the plan and the tournament grant, never a team', () => {
  for (const role of ['owner', 'admin', 'coach', 'staff', null] as const) {
    for (const grant of [true, false, undefined]) it(`${role}/grant=${grant}`, () => {
      const caps = grant === undefined ? null : { create_tournaments: grant };
      const allowed = role === 'owner' || (grant === undefined ? role === 'admin' : grant && !!role);
      assert.equal(coachHostedTournamentsLink(workspace, role, caps), allowed ? '/falcons/admin/tournaments/manage' : null);
      assert.equal(coachHostedTournamentsLink({ ...workspace, subscriptionStatus: 'canceled' }, role, caps), null);
      assert.equal(coachHostedTournamentsLink({ ...workspace, planId: 'club', accountKind: 'organization' }, role, caps), null);
    });
  }
  it('requires a known workspace and an entitled plan, including legacy and effective-plan identities', () => {
    assert.equal(coachHostedTournamentsLink(null, 'owner', null), null);
    assert.equal(coachHostedTournamentsLink({ ...workspace, planId: 'unknown' as Organization['planId'] }, 'owner', null), null);
    assert.equal(coachHostedTournamentsLink({ ...workspace, accountKind: 'organization' }, 'owner', null), '/falcons/admin/tournaments/manage');
    assert.equal(coachHostedTournamentsLink({ ...workspace, planId: 'club' }, 'owner', null), '/falcons/admin/tournaments/manage');
  });
});

describe('the standalone owner predicate and the billing door', () => {
  for (const role of ['owner', 'admin', 'staff', 'coach', null] as const) {
    for (const standalone of [true, false]) for (const billing of [false, true]) {
      it(`${role}/${standalone ? 'standalone' : 'club'}/stale grant=${billing}`, () => {
        const org = standalone ? workspace : { ...workspace, accountKind: 'organization' as const, planId: 'club' as const };
        const allowed = role === 'owner' && standalone;
        assert.equal(isStandaloneCoachOwner(org, role, { billing }), allowed);
        assert.equal(coachBillingLink(org, role, { billing }), allowed ? '/falcons/coaches/billing' : null);
      });
    }
  }
  it('the legacy team plan signal still identifies a standalone owner', () => {
    assert.equal(isStandaloneCoachOwner({ accountKind: 'organization', planId: 'team' }, 'owner', null), true);
    assert.equal(coachBillingLink(null, 'owner', null), null);
  });
});

describe('the actual coach host mounts the shared body without tournament providers', () => {
  for (const role of ['owner', 'admin', 'staff'] as const) it(role, () => {
    const load = billingTestLoader({
      '@/lib/org-context': { useOrg: () => ({ currentOrg: workspace, userRole: role, userCapabilities: { billing: true }, loading: false, refresh: async () => {} }) },
      '@/lib/usePageTitle': { usePageTitle() {} },
      'next/navigation': { useRouter: () => ({ replace() {}, push() {} }), useSearchParams: () => new URLSearchParams() },
    });
    const Page = (load('app/[orgSlug]/coaches/billing/page.tsx') as { default: ComponentType }).default;
    const html = renderToStaticMarkup(createElement(Page));
    assert.match(html, /<h1[^>]*>Plan &amp; billing<\/h1>/);
    if (role === 'owner') assert.match(html, /Your plan|Loading plan &amp; billing/);
    else {
      assert.match(html, /Billing access required/);
      assert.doesNotMatch(html, /billing-manage-btn|billing-cancel-btn|CAD/);
    }
  });
});

type Element = ReactElement<Record<string, unknown>>;
function allElements(node: unknown): Element[] {
  if (Array.isArray(node)) return node.flatMap(allElements);
  if (!isValidElement(node)) return [];
  const element = node as Element;
  return [element, ...allElements(element.props.children)];
}

async function layoutFixture({ role = 'owner', org = workspace, pathname = '/falcons/coaches', teams = 0, closed = false, freeTimeEnded = false, carriesPortal = true, renderBilling = false }:
  { role?: OrgRole | null; org?: Organization; pathname?: string; teams?: number; closed?: boolean; freeTimeEnded?: boolean; carriesPortal?: boolean; renderBilling?: boolean } = {}) {
  let membershipReads = 0;
  let assignmentReads = 0;
  const assignments = Array.from({ length: teams }, (_, index) => ({ teamId: `team-${index}`, teamName: `Team ${index}` }));
  const portalRequest = {
    getCoachPortalAuth: async () => ({ org, user: { id: 'owner-a' } }),
    getCoachPortalAssignments: async () => { assignmentReads++; return closed ? [] : assignments; },
    getCoachPortalClosedAssignments: async () => closed ? assignments : [],
    getCoachPortalPublicHref: async () => null,
  };
  const load = billingTestLoader({
    'next/headers': { headers: async () => new Headers({ 'x-pathname': pathname }) },
    'next/navigation': { useRouter: () => ({ replace() {}, push() {} }), useSearchParams: () => new URLSearchParams() },
    '@/lib/usePageTitle': { usePageTitle() {} },
    // The layout reads the teams through the assignments route's reader (Lighter page loads 4a), which imports it relatively.
    '@/lib/coach-portal-request': portalRequest, './coach-portal-request': portalRequest,
    // The shared accepted-membership read (status 'active' lives in it): the layout must go through it.
    '@/lib/api-auth': {
      getAuthenticatedUser: async () => ({ id: 'owner-a' }),
      getAcceptedMember: async () => { membershipReads++; return role ? { role } : null; },
    },
    '@/lib/team-workspace-entitlements': { isTeamWorkspaceOrg },
    '@/lib/coach-portal-plan': { orgPlanCarriesCoachesPortal: () => carriesPortal },
    '@/lib/member-names': { orgOwnerDisplayName: async () => 'The owner' },
    '@/lib/user-preferences': { getCoachOnboardingPrefs: async () => ({}) },
    '@/lib/portal-free-time-server': { endedPortalFreeTime: async () => freeTimeEnded ? { lastDay: '2026-10-20', basicTeamId: 'basic-a' } : null },
    '@/lib/org-context': { OrgProvider: pass, useOrg: () => ({ currentOrg: org, userRole: role, userCapabilities: null, loading: false, refresh: async () => {} }) },
    '@/lib/coaches-context': { CoachesProvider: pass },
    '@/lib/coaches-overlay': { CoachesOverlayProvider: pass },
    '@/components/help/HelpDrawerProvider': { __esModule: true, default: pass },
    '@/components/coaches/ConfirmProvider': { __esModule: true, default: pass },
    '@/components/coaches/CoachesChrome': { __esModule: true, default: pass },
    '@/components/coaches/CoachTopStrip': { __esModule: true, default: nothing },
    '@/components/coaches/CoachThemeColor': { __esModule: true, default: nothing },
    '@/components/coaches/CoachWallSignOut': { __esModule: true, default: nothing },
    '@/components/coaches/CoachPlanWall': { __esModule: true, default: () => createElement('h2', null, 'Plan wall') },
    '@/components/InstallAppPrompt': { __esModule: true, default: nothing },
    // The Terms sign-in screen (step 6.3) is its own census's (tests/unit/legal-acceptance-doors.test.ts); here, nobody needs it.
    '@/components/legal/TermsAcceptGate': { termsGateFor: async () => null },
  });
  const Layout = (load('app/[orgSlug]/coaches/layout.tsx') as { default: (props: { params: Promise<{ orgSlug: string }>; children: ReactNode }) => Promise<ReactNode> }).default;
  const Page = renderBilling ? (load('app/[orgSlug]/coaches/billing/page.tsx') as { default: ComponentType }).default : null;
  const tree = await Layout({ params: Promise.resolve({ orgSlug: org.slug }), children: Page ? createElement(Page) : createElement('p', { id: 'billing-child' }, 'Billing destination') });
  return { tree, html: renderToStaticMarkup(tree), membershipReads, assignmentReads };
}

describe('server wall order and exact owner billing exception', () => {
  for (const sample of [{ teams: 0, closed: false }, { teams: 3, closed: false }, { teams: 3, closed: true }]) {
    it(`renders the actual host and body through the layout with ${sample.teams} ${sample.closed ? 'closed' : 'live'} teams`, async () => {
      // A hosted tournament has no provider here: the body reads workspace counts through its own usage endpoint.
      const result = await layoutFixture({ ...sample, pathname: '/falcons/coaches/billing', renderBilling: true });
      assert.match(result.html, /<h1[^>]*>Plan &amp; billing<\/h1>/);
      assert.match(result.html, /Your plan|Loading plan &amp; billing/);
      assert.doesNotMatch(result.html, /Coaches Portal not ready|Billing access required/);
    });
  }
  it('zero teams: the owner has a full-request door and only the exact billing page renders', async () => {
    const wall = await layoutFixture();
    assert.match(wall.html, /Coaches Portal not ready/);
    assert.match(wall.html, /href="\/falcons\/admin\/tournaments\/manage" class="notAssignedDoor">Tournaments you run/);
    assert.match(wall.html, /href="\/falcons\/coaches\/billing"[^>]*>Plan &amp; billing/);
    assert.doesNotMatch(wall.html, /billing-child/);
    assert.equal(wall.membershipReads, 1, 'the wall reads the accepted membership once, through the shared helper');
    for (const pathname of ['/falcons/coaches/billing', '/falcons/coaches/notifications', '/falcons/coaches/billing/anything', '/other/coaches/billing']) {
      const result = await layoutFixture({ pathname });
      assert.equal(result.html.includes('billing-child'), pathname === '/falcons/coaches/billing', pathname);
      if (pathname === '/falcons/coaches/billing') {
        assert.equal(allElements(result.tree).find(element => 'billingOnlyHref' in element.props)?.props.billingOnlyHref, pathname);
      }
    }
  });
  for (const role of ['admin', 'staff', 'coach', null] as const) it(`${role}: no zero-team door or bypass`, async () => {
    const result = await layoutFixture({ role, pathname: '/falcons/coaches/billing' });
    assert.match(result.html, /Coaches Portal not ready/);
    assert.doesNotMatch(result.html, /billing-child|>Plan &amp; billing|>Tournaments you run/);
  });
  for (const freeTimeEnded of [false, true]) for (const role of ['owner', 'admin', null] as const) {
    it(`cancelled/${freeTimeEnded ? 'free-time-ended' : 'subscription-ended'}/${role}: owner recovery only, no working shell`, async () => {
      const result = await layoutFixture({ org: { ...workspace, subscriptionStatus: 'canceled' }, role, pathname: '/falcons/coaches/billing', freeTimeEnded });
      assert.equal(result.html.includes('billing-child'), role === 'owner');
      assert.doesNotMatch(result.html, /Tournaments you run/);
      assert.equal(result.assignmentReads, 0);
      const provider = allElements(result.tree).find(element => element.type === pass && 'initialUserRole' in element.props);
      assert.equal(provider?.props.initialUserRole, role === 'owner' ? 'owner' : null, 'only exact owner billing seeds a recovery role');
      assert.equal(result.html.includes('reactivateOrgSlug=falcons'), false);
      assert.equal(result.html.includes('&amp;keep=1'), false);
    });
  }
  for (const pathname of ['/falcons/coaches', '/falcons/coaches/billing/anything', '/other/coaches/billing']) {
    it(`suspended owner on ${pathname}: exact billing exception opens nothing else`, async () => {
      const result = await layoutFixture({ org: { ...workspace, subscriptionStatus: 'canceled' }, role: 'owner', pathname, freeTimeEnded: true });
      assert.doesNotMatch(result.html, /billing-child|Tournaments you run/);
      assert.equal(result.assignmentReads, 0);
      const provider = allElements(result.tree).find(element => element.type === pass && 'initialUserRole' in element.props);
      assert.equal(provider?.props.initialUserRole, null);
      assert.match(result.html, /reactivateOrgSlug=falcons/);
    });
  }
  it('the plan wall precedes even the owner billing exception', async () => {
    const result = await layoutFixture({ pathname: '/falcons/coaches/billing', carriesPortal: false });
    assert.match(result.html, /Plan wall/);
    assert.doesNotMatch(result.html, /Tournaments you run/);
    assert.doesNotMatch(result.html, /billing-child/);
  });
  for (const closed of [false, true]) it(`several ${closed ? 'closed' : 'live'} teams: workspace billing bypasses no season gate`, async () => {
    const result = await layoutFixture({ pathname: '/falcons/coaches/billing', teams: 3, closed });
    assert.match(result.html, /billing-child/);
    assert.doesNotMatch(result.html, /Coaches Portal not ready/);
    assert.equal(allElements(result.tree).find(element => 'billingOnlyHref' in element.props)?.props.billingOnlyHref, null);
  });
});

// The tests above hand the layout an `x-pathname`; this proves the running app hands it the TRUE one. Until Stage 4b Part 4 the
// proxy matcher had no `/:slug/coaches/…` entry, so the header was absent (the owner met the wall) or the browser's own (the wall
// opened on any page). Calls the real proxy: a club coaches page never reaches its Supabase session work, so this needs no network.
describe('the page the coaches layout trusts is the proxy\'s, never the browser\'s', () => {
  for (const pathname of ['/falcons/coaches', '/falcons/coaches/billing', '/falcons/coaches/teams/t1/settings']) {
    it(`${pathname}: a forged header is replaced by the real address, with no redirect`, async () => {
      const res = await proxy(new NextRequest(`http://localhost:3000${pathname}`, {
        headers: { host: 'localhost:3000', 'x-pathname': '/falcons/coaches/billing' },
      }));
      assert.equal(res.headers.get('x-middleware-request-x-pathname'), pathname);
      assert.equal(res.headers.get('location'), null);
    });
  }
  it('the matcher reaches a club\'s portal, and the header-only exit leaves reserved first segments to their own rules', () => {
    const matcher = proxyConfig.matcher as unknown[];
    assert.ok(matcher.includes('/:slug/coaches') && matcher.includes('/:slug/coaches/:path*'));
    // readSource, not readCode: proxy.ts:70 has "/api/admin/*" inside a line comment, and readCode's block-comment pass reads that
    // `/*` as an opener and drops everything to the next `*/` (line ~143), this branch included. Anchored on code at a line start.
    assert.match(readSource('proxy.ts'), /^\s+if \(segments\[1\] === 'coaches' && !RESERVED_ORG_SLUGS\.has\(decodePathSegment\(segments\[0\]\)\)\) \{$/m);
    for (const root of ['platform-admin', 'admin', 'my', 'api', 'auth', 'coaches']) assert.ok(RESERVED_ORG_SLUGS.has(root), root);
  });
});

describe('workspace billing stays outside the team nav and season gates', () => {
  for (const sample of [
    { pathname: '/falcons/coaches/billing', billingOnlyHref: '/falcons/coaches/billing', reload: false },
    { pathname: '/falcons/coaches/notifications', billingOnlyHref: '/falcons/coaches/billing', reload: true },
    { pathname: '/falcons/coaches/notifications', billingOnlyHref: null, reload: false },
  ]) it(`retained shell ${sample.billingOnlyHref ?? 'ordinary'}/${sample.pathname}: another page cannot inherit the zero-team exception`, () => {
    const effects: Array<() => void> = [], destinations: string[] = [];
    const load = billingTestLoader({
      react: { ...React, useEffect: (effect: () => void) => { effects.push(effect); } },
      // The chrome's strip reads the address's search too (navigation Phase 4: the way back one level down, `CoachDeskTitle`).
      'next/navigation': { usePathname: () => sample.pathname, useParams: () => ({}), useSearchParams: () => new URLSearchParams() },
      './CoachTopStrip': { __esModule: true, default: nothing },
      './CoachesSidebar': { __esModule: true, default: nothing },
      './CoachesBottomNav': { __esModule: true, default: nothing },
      // The off-team pages' phone bar (Staff on a phone P4, owner 2026-12-24) has its own guard: `staff-phone-s1c`.
      './CoachOffTeamBar': { __esModule: true, default: nothing },
    });
    const Chrome = (load('components/coaches/CoachesChrome.tsx') as { default: ComponentType<{ orgSlug: string; billingOnlyHref: string | null; children?: ReactNode }> }).default;
    const markup = renderToStaticMarkup(createElement(Chrome, { orgSlug: 'falcons', billingOnlyHref: sample.billingOnlyHref }, createElement('p', null, 'Destination child')));
    assert.equal(markup.includes('Destination child'), !sample.reload, 'the forbidden child never mounts');
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
    try {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: {
        search: '?focus=payment', hash: '#top', replace: (url: string) => destinations.push(url),
      } } });
      effects.forEach(effect => effect());
      assert.deepEqual(destinations, sample.reload ? [`${sample.pathname}?focus=payment#top`] : []);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'window', descriptor);
      else Reflect.deleteProperty(globalThis, 'window');
    }
  });
  for (const scenario of ['owner', 'helper', 'granted-coach', 'board-admin', 'club-owner', 'cancelled-owner', 'closed-owner', 'zero-team-owner'] as const) {
    it(`${scenario}: the real rail and open More sheet render the correct billing door`, () => {
      const org = scenario === 'club-owner' ? { ...workspace, planId: 'club', accountKind: 'organization' }
        : scenario === 'cancelled-owner' ? { ...workspace, subscriptionStatus: 'canceled' } : workspace;
      const role = scenario === 'helper' || scenario === 'granted-coach' ? 'coach' : scenario === 'board-admin' ? 'admin' : 'owner';
      const closed = scenario === 'closed-owner';
      const noTeam = scenario === 'zero-team-owner';
      const assignment = { teamId: 'team-a', teamName: 'Falcons', programYearName: '2026 Season', capabilities: { isHeadCoach: true } };
      const assignments = closed || noTeam ? [] : [assignment];
      const closedAssignments = closed ? [assignment] : [];
      const allowed = !['helper', 'granted-coach', 'board-admin', 'club-owner'].includes(scenario);
      const tournamentsAllowed = !['helper', 'club-owner', 'cancelled-owner'].includes(scenario);
      for (const mobile of [false, true]) {
        let stateCalls = 0;
        const load = billingTestLoader({
          react: mobile ? { ...React, useState<T>(initial: T | (() => T)) {
            stateCalls++;
            return React.useState<T>(stateCalls === 1 ? true as T : initial);
          } } : React,
          // The More sheet's Help door reads the club's name from the route (`usePublicPathname`).
          'next/navigation': { usePathname: () => '/falcons/coaches/billing', useParams: () => ({ orgSlug: 'falcons' }), useRouter: () => ({ push() {} }) },
          '@/lib/org-context': { useOrg: () => ({ currentOrg: org, userRole: role, userCapabilities: { billing: true, ...(scenario === 'granted-coach' ? { create_tournaments: true } : {}) } }) },
          '@/lib/coaches-context': {
            useCoaches: () => ({ assignments, closedAssignments }),
            resolveLiveSeason: () => assignments[0] ?? null,
            resolveClosedSeason: () => closedAssignments[0] ?? null,
          },
          '@/lib/use-chat-unread': { useChatUnread: () => 0 },
          '@/lib/use-notification-unread': { useNotificationUnread: () => ({ count: 0 }) },
          '@/lib/coaches-overlay': { useAnyOverlayOpen: () => false },
          '@/components/shared/SidebarStrip': {
            CollapseSidebarRow: nothing, SidebarStripMenu: nothing, SidebarStripTile: nothing,
            SidebarStripTip: nothing, StripMenuGroup: pass, StripMenuLink: nothing,
            useStripMenu: () => ({ openKey: null, anchorRef: { current: null }, toggle() {}, close() {} }),
          },
        });
        const path = mobile ? 'components/coaches/CoachesBottomNav.tsx' : 'components/coaches/CoachesSidebar.tsx';
        const Nav = (load(path) as { default: ComponentType<{ orgSlug: string }> }).default;
        const html = renderToStaticMarkup(createElement(Nav, { orgSlug: 'falcons' }));
        assert.equal(html.includes(mobile ? 'id="coaches-mob-billing"' : 'id="coaches-billing"'), allowed, path);
        const tournamentId = mobile ? 'coaches-mob-tournaments' : 'coaches-tournaments';
        assert.equal(html.includes(`id="${tournamentId}"`), tournamentsAllowed, `${path}/${scenario}`);
        // The club's door says "Club" (navigation Phase 1, owner 2026-11-09; was "Admin").
        assert.equal(html.includes('>Club</span>'), scenario === 'club-owner', 'all standalone roles lose the club door');
        assert.ok(!html.includes('>Admin</span>'));
        assert.doesNotMatch(html, /Tournament helpers/);
        if (tournamentsAllowed) {
          assert.match(html, /href="\/falcons\/admin\/tournaments\/manage"/);
          const door = html.match(new RegExp(`<a[^>]*id="${tournamentId}"[^>]*>[\\s\\S]*?<\\/a>`))?.[0] ?? '';
          assert.match(door, /Tournaments you run/);
          assert.doesNotMatch(door, /sidebarItemActive|dropActive|aria-current/);
          assert.match(door, new RegExp(`width="${mobile ? 17 : 14}"`));
          // The sidebar foot: Plan & billing, a hairline, the doors. The phone's You: the doors, then Plan & billing (N7).
          if (allowed) {
            const billingAt = html.indexOf(mobile ? 'id="coaches-mob-billing"' : 'id="coaches-billing"');
            assert.ok(mobile ? billingAt > html.indexOf(`id="${tournamentId}"`) : billingAt < html.indexOf(`id="${tournamentId}"`));
          }
        }
        if (allowed) assert.match(html, /href="\/falcons\/coaches\/billing"/);
        if (closed) {
          assert.match(html, /Season&#x27;s End/);
          assert.doesNotMatch(html, /href="[^"]*\/practice"/);
        }
      }
    });
  }
  it('both navs use the shared billing row and the phone lights More on billing', () => {
    const rail = readCode('components/coaches/CoachesSidebar.tsx');
    const phone = readCode('components/coaches/CoachesBottomNav.tsx');
    for (const source of [rail, phone]) assert.match(source, /coachBillingLink\(currentOrg, userRole, userCapabilities\)/);
    for (const source of [rail, phone]) assert.doesNotMatch(source, /inSandbox/);
    // Navigation Phase 1 (N4, E16): Plan & billing, the hairline, Club, Tournaments you run, Collapse (Help is the account menu's).
    assert.doesNotMatch(rail, />Help<\/span>/);
    assert.ok(rail.indexOf('styles.sidebarFootSep') > rail.indexOf('id="coaches-billing"'));
    assert.ok(rail.indexOf('id="coaches-tournaments"') > rail.indexOf('>Club</span>'));
    assert.ok(rail.indexOf('>Club</span>') > rail.indexOf('styles.sidebarFootSep'));
    assert.ok(rail.indexOf('<CollapseSidebarRow') > rail.indexOf('id="coaches-tournaments"'));
    const ids = ['<MoreSheetYou idPrefix="coaches-mob"', 'id="coaches-mob-back-to-admin"', 'id="coaches-mob-tournaments"', 'id="coaches-mob-billing"', '<MoreSheetFoot'];
    for (let index = 1; index < ids.length; index++) assert.ok(phone.indexOf(ids[index - 1]) < phone.indexOf(ids[index]));
    assert.match(phone, /const isOnBilling = pathname === `\$\{base\}\/billing`/);
    assert.match(phone, /const isOnTeamMore = isOnNotifications \|\| isOnBilling/);
    assert.ok(phone.indexOf('id="coaches-mob-billing"') > phone.indexOf('{seasonFinished ? null : ('));
    const page = readCode('app/[orgSlug]/coaches/billing/page.tsx');
    assert.doesNotMatch(page, /useTournament|TournamentProvider|CoachTeamSeasonGate|teamId/);
  });
});
