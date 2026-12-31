/**
 * HELP INSIDE A WORKSPACE WEARS ITS FRAME, AND A TRIP FROM TODAY HAS ITS WAY BACK (One app Track C, Session C1-C; owner rulings
 * P5 and A2 of 2026-12-19, and the session's asks 1, 4 and 6, ruled the same day — docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md).
 *
 * The brief asks each C1 session for the check of its own rule: a screen shown inside the app has a top bar that names the
 * place, and one level down it has a back control at least 44px. The layout sweep has no in-app pass, so — as C1-A and C1-B
 * did — this guard holds it at the source:
 *   1. the Help doors: same window with `?back=` on a phone and in the store app, a new tab on a computer (ask 6);
 *   2. the arrow's target: the recorded origin inside the workspace, else the workspace's first page (P5);
 *   3. every focused page it covers draws the bar and the workspace's bottom bar (P5, ask 1), phone only;
 *   4. the trip from Today: marked on Today, claimed by the landing screen's bar, ended by any other move (A2, ask 4).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, readSource, cssRule } from './_source-code.ts';
import { helpBarBack, helpDoorFor, helpHrefWithBack, helpOpenedFrom, isHelpPath } from '../../lib/help-door.ts';
import { claimTrip, opensWorkspaceFromToday } from '../../lib/from-today.ts';
import { freeMoreActive, resolveFreeBarTeam } from '../../lib/coach-free-nav.ts';

describe('C1-C — 1. a Help door carries the way back and opens in place on a phone', () => {
  it('adds back= before the hash, keeps a door that already names one, and never records Help as the origin', () => {
    assert.equal(helpHrefWithBack('/acme/admin/help/tournaments#schedule', '/acme/admin/tournaments/schedule'),
      '/acme/admin/help/tournaments?back=%2Facme%2Fadmin%2Ftournaments%2Fschedule#schedule');
    assert.equal(helpHrefWithBack('/coaches/help?x=1', '/coaches/team/t1'), '/coaches/help?x=1&back=%2Fcoaches%2Fteam%2Ft1');
    assert.equal(helpHrefWithBack('/coaches/help?back=/coaches', '/coaches/team/t1'), '/coaches/help?back=/coaches');
    assert.equal(helpHrefWithBack('/acme/coaches/help', '/acme/coaches/help'), '/acme/coaches/help');
    assert.equal(helpHrefWithBack('/acme/coaches/help', '//evil.example'), '/acme/coaches/help');
  });
  it('knows a workspace guide from any other page', () => {
    for (const p of ['/coaches/help', '/acme/coaches/help', '/acme/admin/help', '/acme/admin/help/tournaments']) assert.ok(isHelpPath(p), p);
    for (const p of ['/account/help', '/acme/admin/helpers', '/acme/coaches/teams/t1']) assert.ok(!isHelpPath(p), p);
  });
  it('a guide opens in this window with the way back on a phone, in a new tab on a computer; any other page keeps its new tab', () => {
    assert.deepEqual(helpDoorFor('/acme/admin/help', '/acme/admin/teams', true),
      { href: '/acme/admin/help?back=%2Facme%2Fadmin%2Fteams', sameWindow: true });
    assert.deepEqual(helpDoorFor('/acme/admin/help', '/acme/admin/teams', false),
      { href: '/acme/admin/help', target: '_blank', rel: 'noopener noreferrer', sameWindow: false });
    assert.equal(helpDoorFor('/acme/admin/settings', '/acme/admin/teams', true).target, '_blank');
  });
  it('the doors: the drawer\'s full guide and its guide shortcuts, the callout, and every More sheet\'s Help row', () => {
    assert.match(readCode('components/help/useHelpDoor.ts'), /const sameWindow = phone \|\| inApp;\s*return \(href: string\) => helpDoorFor\(href, pathname, sameWindow\);/);
    const drawer = readCode('components/help/HelpDrawer.tsx');
    assert.match(drawer, /const fullGuide = door\(request\.fullGuideHref \?\? ''\);/);
    assert.match(drawer, /href=\{fullGuide\.href\}\s*target=\{fullGuide\.target\}/);
    assert.match(drawer, /onClick=\{fullGuide\.sameWindow \? \(\) => onCloseRef\.current\(\) : undefined\}/, 'the drawer closes in the tap');
    assert.match(drawer, /shortcutDoor\(s\.href\)/, 'a guide shortcut opens as the full guide does');
    assert.match(readCode('components/help/HelpCallout.tsx'), /const guideDoor = cta && isHelpPath\(cta\.href\) \? door\(cta\.href\) : null;/);
    assert.match(readCode('components/coaches/MoreSheetFoot.tsx'), /href=\{phoneHelpHref\}[^>]*onClick=\{onClose\}/);
  });
});

describe('C1-C — 2. Help\'s arrow goes back where it was opened, inside the workspace, else to its first page', () => {
  const fallback = { href: '/acme/coaches', label: 'your Coaches Portal' };
  it('honours a recorded origin inside the workspace', () => {
    assert.deepEqual(helpBarBack('/acme/coaches/teams/t1/roster', '/acme/coaches/help', ['/acme/coaches'], fallback),
      { href: '/acme/coaches/teams/t1/roster', label: 'the page you were on' });
  });
  it('an admin guide wears the bar of the place it was opened from (an event\'s page: the event\'s bar)', () => {
    assert.equal(helpOpenedFrom('/acme/admin/tournaments/schedule', ['/acme/admin']), '/acme/admin/tournaments/schedule');
    assert.equal(helpOpenedFrom('/other/admin/tournaments/schedule', ['/acme/admin']), null);
    const nav = readCode('components/admin/kit/useAdminKitNav.ts');
    assert.match(nav, /const openedFrom = isHelpPath\(pathname\) \? helpOpenedFrom\(helpBack, \[base\]\) : null;/);
    assert.match(readCode('components/admin/kit/AdminKitBottomNav.tsx'), /useAdminKitNav\(\{ helpBack: useSearchParams\(\)\?\.get\('back'\) \?\? null \}\)/);
    assert.match(nav, /const onTournaments = isTournamentPhoneBarPath\(openedFrom\?\.split\(\/\[\?#\]\/\)\[0\] \?\? pathname, base, \{ tournamentOnly \}\);/);
  });
  it('refuses one outside it, one off the site, Help itself, and none at all', () => {
    for (const raw of ['/other/admin', 'https://evil.example/x', '//evil.example', '/acme/coaches/help', null]) {
      assert.deepEqual(helpBarBack(raw, '/acme/coaches/help', ['/acme/coaches'], fallback), fallback, String(raw));
    }
  });
});

describe('C1-C — 3. every focused page it covers wears the bar and the bottom bar, at phone width only', () => {
  it('the bar is the shared recipe — its arrow a 44px target — hidden above 900px', () => {
    const bar = readCode('components/shared/FocusedPageBar.tsx');
    assert.match(bar, /<PageBar tone="workspace" name=\{name\} nameAs="span" back=\{back\} \/>/);
    const css = readSource('components/shared/FocusedPageBar.module.css');
    assert.match(css, /^\.host \{ display: none; \}/m);
    assert.match(css, /@media \(max-width: 900px\) \{\s*\.host \{[^}]*min-height: calc\(53px/);
    const rule = cssRule(readSource('components/shared/PageBar.module.css'), '.back,\n.action');
    assert.match(rule, /width:\s*var\(--tap-min, 44px\)/);
    assert.match(rule, /height:\s*var\(--tap-min, 44px\)/);
  });
  it('the paid coach portal\'s Help, which lights More', () => {
    const chrome = readCode('components/coaches/CoachesChrome.tsx');
    assert.match(chrome, /if \(isHelp\) \{[\s\S]*?<FocusedPageBar name="Help" fallback=\{\{ href: `\/\$\{orgSlug\}\/coaches`[\s\S]*?<CoachesBottomNav notifUnread=\{notif\.count\} \/>/);
    assert.match(readCode('components/coaches/CoachesBottomNav.tsx'), /const isOnTeamMore = isOnNotifications \|\| isOnBilling \|\| isOnHelp \|\|/);
  });
  it('the free coach portal\'s Help, which wears the team bar and lights More', () => {
    const shell = readCode('components/coaches/CoachPortalShell.tsx');
    assert.match(shell, /if \(isHelp\) \{[\s\S]*?<FocusedPageBar name="Help" fallback=\{\{ href: COACHES_HOME_PATH[\s\S]*?\{phoneBar\}/);
    assert.ok(!/if \(!showShell \|\| isHelp\) return;/.test(shell), 'Help reads the teams the bar needs');
    assert.equal(resolveFreeBarTeam('/coaches/help', [{ id: 't1' }, { id: 't2' }] as never, 't2')?.id, 't2');
    assert.equal(freeMoreActive('/coaches/help', { id: 't1', activatedFeatures: [] } as never), true);
  });
  it('the admin\'s Help and the club\'s setup checklist; the first-run gate stays focused', () => {
    const chrome = readCode('app/[orgSlug]/admin/AdminChrome.tsx');
    assert.match(chrome, /const isClubChecklist = isOnboarding && userRole === 'owner' && isClubPlan\(currentOrg\?\.planId\);/);
    assert.match(chrome, /const phoneFramed = isHelp \|\| isClubChecklist;/);
    assert.match(chrome, /\{phoneFramed && !suspended && currentOrg\?\.slug && \(\s*<FocusedPageBar/);
    assert.match(chrome, /\{\(!isFocused \|\| phoneFramed\) && !suspended && <AdminKitBottomNav/);
    // The checklist is the page the onboarding address shows a club's owner — the same rule the page itself reads.
    assert.match(readCode('app/[orgSlug]/admin/onboarding/page.tsx'), /userRole === 'owner' && isClubPlan\(currentOrg\?\.planId\) \? <ClubSetupKit \/>/);
  });
});

describe('C1-C — 4. a trip from Today: the landing screen carries the arrow, and nothing after it', () => {
  const T0 = 1_000_000;
  // The staff tools joined on owner rulings 2026-12-22 and 2026-12-24 (Staff on a phone P1); they were left out until then.
  it('opens a coach portal, an admin area or a staff tool', () => {
    for (const p of ['/coaches', '/coaches/team/t1', '/acme/coaches', '/acme/admin', '/acme/admin/tournaments/dashboard',
      '/acme/scorekeeper', '/acme/check-in', '/acme/instructor']) assert.ok(opensWorkspaceFromToday(p), p);
    for (const p of ['/acme', '/today', '/acme/tourney', '/acme/instructors', '/scorekeeper', '/acme/events/check-in']) assert.ok(!opensWorkspaceFromToday(p), p);
  });
  it('the first bar claims it; a forward moves the claim; a move inside the workspace ends it', () => {
    const tapped = { at: T0 };
    const first = claimTrip(tapped, '/acme/admin', 'key:a', T0 + 300);
    assert.equal(first.show, true);
    assert.deepEqual(first.next, { at: T0, landed: '/acme/admin', slot: 'key:a' });
    // The club's front door forwards to its first program: a replace, the same history slot.
    const forwarded = claimTrip(first.next, '/acme/admin/rep-teams', 'key:a', T0 + 900);
    assert.equal(forwarded.show, true);
    assert.equal(forwarded.next?.landed, '/acme/admin/rep-teams');
    // A second bar on the landed screen reads the same answer.
    assert.deepEqual(claimTrip(forwarded.next, '/acme/admin/rep-teams', 'key:a', T0 + 950), { show: true, next: forwarded.next });
    // A tab: a new slot — the trip is over (ask 4).
    assert.deepEqual(claimTrip(forwarded.next, '/acme/admin/rep-teams/teams', 'key:b', T0 + 5_000), { show: false, next: null });
  });
  it('back onto the landed address by another door (out through Account and in again) shows no arrow', () => {
    const landed = { at: T0, landed: '/acme/admin', slot: 'key:a' };
    assert.deepEqual(claimTrip(landed, '/acme/admin', 'key:c', T0 + 20_000), { show: false, next: null });
  });
  it('a click that opens another tab marks nothing', () => {
    const src = readCode('lib/from-today.ts');
    assert.match(src, /if \(\(event\.button \?\? 0\) !== 0 \|\| event\.metaKey \|\| event\.ctrlKey \|\| event\.shiftKey \|\| event\.altKey\) return;/);
    assert.match(src, /navigation\?\.currentEntry\?\.key/, 'the slot is the Navigation API entry key where the browser has it');
  });
  it('a page slow to open still gets the arrow, up to a minute (owner 2026-12-24); a staler tap is never claimed', () => {
    assert.equal(claimTrip({ at: T0 }, '/acme/admin', 'key:a', T0 + 59_000).show, true);
    assert.deepEqual(claimTrip({ at: T0 }, '/acme/admin', 'key:a', T0 + 61_000), { show: false, next: null });
  });
  it('Today marks and clears it; the coach bars, the admin bar and the staff tools\' bar draw the arrow, and a page\'s own way up wins', () => {
    const today = readCode('components/consumer/TodayClient.tsx');
    assert.match(today, /useEffect\(\(\) => \{ clearTripFromToday\(\); \}, \[\]\);/);
    assert.match(today, /onClickCapture=\{markTripFromTodayOnClick\}/);
    const coach = readCode('components/coaches/CoachTeamHeader.tsx');
    assert.match(coach, /const toToday = useArrowToToday\(pathname\);/);
    assert.match(coach, /const arrow = back \?\? \(toToday \? TODAY_BACK : null\);/);
    assert.match(readCode('components/coaches/CoachPortalShell.tsx'), /back=\{phoneBarAt\?\.back \?\? \(toToday \? TODAY_BACK : null\)\}/);
    // The paid portal's off-team pages joined with their bar (Staff on a phone P4, owner 2026-12-24).
    assert.match(readCode('components/coaches/CoachOffTeamBar.tsx'), /back=\{toToday \? TODAY_BACK : null\}/);
    assert.match(readCode('components/volunteer/DayOfPageBar.tsx'), /back=\{toToday \? TODAY_BACK : null\}/);
    const admin = readCode('components/admin/AdminEventHeader.tsx');
    assert.match(admin, /const arrow = place\?\.back \?\? \(toToday && !suspended \? TODAY_BACK : null\);/);
  });
});
