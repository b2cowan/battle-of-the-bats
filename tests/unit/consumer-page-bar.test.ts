/**
 * THE APP'S OWN TOP BAR NAMES EVERY PAGE (One app Track C, Session C1-A; owner rulings A1, P1, P2 of 2026-12-19, and the
 * session's two asks ruled the same day: every phone width, a signed-out visitor in a browser keeps the name; Discover
 * reads "Home" for a visitor and "Discover" signed in). Brief: docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md.
 *
 * ⚖ THE IN-APP CHECK FOR C1-A'S RULE (the brief: "a screen shown inside the app has a top bar that names the place, one level
 * down it has a back control at least 44px"). The layout sweep has no in-app pass, so this guard holds it at the source:
 *   1. every page under app/(consumer)/ has a name in the bar's one map, signed in and out (a new page fails here);
 *   2. the first level wears the mark and no arrow; one level down has a parent, and the arrow is a 44px target;
 *   3. a recorded `?back=` wins only for the app's own first-level pages or a workspace, never off the app;
 *   4. the pages' own headings fold away at phone width through ONE rule, and every page the bar names carries it;
 *   5. the names are the pages' own words.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, readSource, filesUnder, cssRule } from './_source-code.ts';
import { consumerBarAt, consumerBarBack, workspaceReturnLabel } from '../../lib/consumer-page-bar.ts';
import { SCHEDULE_WORDS } from '../../lib/my-schedule-view.ts';
import { PLANS_YOU_PAY_FOR_WORDS } from '../../lib/team-payer.ts';
import { CLOSE_SCREEN_WORDS } from '../../lib/account-close-words.ts';
import { YOURS } from '../../lib/club-people-reminder-words.ts';
import { FAMILY_HOME_WORDS } from '../../lib/family-home-words.ts';
import { SIGNUP_LINK_WORDS } from '../../lib/league-pay-words.ts';

/** `app/(consumer)/account/security/close/page.tsx` → `/account/security/close`; a dynamic segment becomes a sample word. */
const addressOf = (file: string) =>
  file.replace(/^app\/\(consumer\)/, '').replace(/\/page\.tsx$/, '').replace(/\[[^\]]+\]/g, 'x') || '/';
const PAGES = filesUnder('app/(consumer)', 'page.tsx').map(addressOf);

describe('C1-A — every page in the app\'s own group has a name in the bar', () => {
  it('finds the pages it is meant to cover', () => {
    for (const p of ['/today', '/schedule', '/inbox', '/account', '/discover', '/scores', '/account/notifications', '/family/children/x']) {
      assert.ok(PAGES.includes(p), `${p} is a page under app/(consumer)/`);
    }
  });

  it('each one, signed in and signed out', () => {
    const missing = PAGES.flatMap(p => [true, false].filter(s => !consumerBarAt(p, s)?.name).map(s => `${p} (${s ? 'signed in' : 'visitor'})`));
    assert.deepEqual(missing, [], 'add the page to lib/consumer-page-bar.ts: its name, and its parent one level down');
  });
});

describe('C1-A — the level shows in the corner (P1, P2)', () => {
  it('the signed-in bar\'s four tabs are the first level', () => {
    for (const p of ['/today', '/schedule', '/inbox', '/account']) assert.equal(consumerBarAt(p, true)?.parent, null, p);
  });
  it('a visitor\'s Home and Scores are first level; signed in they are one level down from Today (ask 2: "Home" / "Discover")', () => {
    assert.deepEqual(consumerBarAt('/discover', false), { name: 'Home', parent: null });
    assert.deepEqual(consumerBarAt('/scores', false), { name: 'Scores', parent: null });
    assert.deepEqual(consumerBarAt('/discover', true), { name: 'Discover', parent: { href: '/today', label: 'Today' } });
    assert.deepEqual(consumerBarAt('/scores', true)?.parent, { href: '/today', label: 'Today' });
  });
  it('one level down: the account pages, All following, closing an account and the family pages have a parent', () => {
    for (const p of ['/account/appearance', '/account/get-the-app', '/account/help', '/account/notifications', '/account/plans',
      '/account/security', '/account/security/close', '/following', '/documents', '/family/children/x', '/family/teams/x',
      '/family/signup/x']) {
      assert.ok(consumerBarAt(p, true)?.parent, `${p} has an arrow`);
    }
    assert.deepEqual(consumerBarAt('/family/teams/abc/recap', true)?.parent, { href: '/family/teams/abc', label: 'Team' });
  });
  it('the small line is Today\'s date, and the page buttons are Today\'s search and Inbox\'s gear', () => {
    const today = consumerBarAt('/today', true)!;
    assert.equal(today.parent, null);
    assert.equal(today.line, 'date');
    assert.equal(today.action, 'find');
    assert.equal(consumerBarAt('/inbox', true)?.action, 'alerts');
    const withLine = PAGES.filter(p => consumerBarAt(p, true)?.line || consumerBarAt(p, false)?.line);
    assert.deepEqual(withLine, ['/today'], 'another small line is an owner call');
  });

  const bar = readCode('components/consumer/ConsumerPageBar.tsx');
  const css = readSource('components/consumer/ConsumerPageBar.module.css');
  // ⚖ Moved deliberately (One app C1-C, 2026-12-19): the recipe became ONE shared part, `components/shared/PageBar`, so Help
  // inside a workspace, the free coach portal and the volunteer screens draw the same bar. The app's bar draws through it.
  const shared = readCode('components/shared/PageBar.tsx');
  const sharedCss = readSource('components/shared/PageBar.module.css');
  it('the arrow is a 44px target with an 18px glyph and the rule beside it (the coach bar\'s recipe)', () => {
    assert.match(bar, /<PageBar\b/);
    assert.match(shared, /className=\{styles\.back\}[^>]*aria-label=\{`Back to [^>]*>\s*<ArrowLeft size=\{18\}/);
    assert.match(shared, /className=\{styles\.backRule\}/);
    const rule = cssRule(sharedCss, '.back,\n.action');
    assert.match(rule, /width:\s*var\(--tap-min, 44px\)/, 'the arrow and the page button are 44px wide');
    assert.match(rule, /height:\s*var\(--tap-min, 44px\)/, 'the arrow and the page button are 44px tall');
  });
  it('the first level wears the bare mark; a visitor keeps the name outside the app (ask 1)', () => {
    assert.match(bar, /lead=\{signedIn \? <BrandLockup bare \/> : <BrandLockup bare="in-app"/);
    const lockupCss = readSource('components/shared/BrandLockup.module.css');
    assert.match(lockupCss, /:global\(html\[data-app-shell\]\) \.lockup\[data-bare="in-app"\] \.name \{ display: none; \}/);
  });
  it('phone only: above 900px the bar is not drawn, and the shell\'s bar height follows the 53px floor at 900 and under', () => {
    assert.match(css, /@media \(min-width: 901px\) \{\s*\.bar\[data-shared-page-bar\] \{ display: none; \}/);
    const shell = readSource('components/consumer/ConsumerShell.module.css');
    assert.match(shell, /\.shell\[data-page-bar\] \{ --consumer-top-h: calc\(53px \+ env/);
    assert.match(readCode('app/(consumer)/layout.tsx'), /className=\{styles\.shell\} data-consumer-shell data-page-bar>/);
    assert.match(shell, /\.topbarPaged \.topLeft \{ display: none; \}/);
  });
});

describe('C1-A — the arrow\'s target', () => {
  const notif = consumerBarAt('/account/notifications', true)!;
  it('alert settings opened from the Inbox gear go back to Inbox', () => {
    assert.deepEqual(consumerBarBack(notif, '/inbox', '/account/notifications', true), { href: '/inbox', label: 'Inbox' });
  });
  it('the account pages\' "Back to your Coaches Portal" is the same arrow with the same target', () => {
    assert.deepEqual(consumerBarBack(notif, '/acme/coaches/teams/t1', '/account/notifications', true),
      { href: '/acme/coaches/teams/t1', label: 'your Coaches Portal' });
    assert.equal(workspaceReturnLabel('/acme/admin/members'), 'Admin Area');
    assert.equal(workspaceReturnLabel('/platform-admin/x'), 'support console');
  });
  it('a first-level page with a recorded workspace shows the arrow instead of the mark', () => {
    assert.ok(consumerBarBack(consumerBarAt('/account', true)!, '/coaches/teams/t1', '/account', true));
  });
  it('anything else is ignored: off the site, a page that is not first level, the page itself', () => {
    for (const raw of ['https://evil.example', '//evil.example', '/account/security', '/acme/teams', '/account/notifications']) {
      assert.deepEqual(consumerBarBack(notif, raw, '/account/notifications', true), notif.parent, raw);
    }
  });
  it('a page that draws its own way back keeps it (Chat, the only one)', () => {
    assert.deepEqual(PAGES.filter(p => consumerBarAt(p, true)?.back === 'page'), ['/chat']);
    assert.equal(consumerBarBack(consumerBarAt('/chat', true)!, '/coaches/teams/t1', '/chat', true), null);
  });
});

describe('C1-A — no screen names itself twice at phone width', () => {
  it('ONE rule folds the marked headings away at 900px and under, in the consumer shell only', () => {
    assert.match(readSource('app/globals.css'),
      /@media \(max-width: 900px\) \{\s*\[data-consumer-shell\] \[data-bar-named\] \{ display: none !important; \}\s*\}/);
  });
  // Where each page draws its heading. Every page whose bar name is the <h1> (no `heading: 'page'`) must be listed, so a
  // page added to the map without marking its heading fails here; Discover draws no heading (a search row heads it).
  const HEADING_FILES: Record<string, string[]> = {
    '/today': ['components/consumer/TodayClient.tsx'],
    '/schedule': ['components/consumer/ScheduleClient.tsx'],
    '/inbox': ['components/consumer/InboxClient.tsx'],
    '/account': ['app/(consumer)/account/page.tsx', 'app/(consumer)/account/AccountReturnBar.tsx'],
    '/discover': [], '/home': [],
    '/scores': ['components/consumer/ScoresClient.tsx'],
    '/following': ['components/consumer/FollowingList.tsx'],
    '/account/appearance': ['app/(consumer)/account/appearance/page.tsx'],
    '/account/get-the-app': ['app/(consumer)/account/get-the-app/page.tsx'],
    '/account/help': ['app/(consumer)/account/help/page.tsx'],
    '/account/notifications': ['app/(consumer)/account/notifications/page.tsx', 'app/(consumer)/account/notifications/AccountNotificationsClient.tsx'],
    '/account/plans': ['app/(consumer)/account/plans/page.tsx'],
    '/account/security': ['app/(consumer)/account/security/page.tsx'],
    '/account/security/close': ['app/(consumer)/account/security/close/page.tsx', 'app/(consumer)/account/security/close/CloseAccountClient.tsx'],
    '/documents': ['app/(consumer)/documents/page.tsx'],
    '/family': ['app/(consumer)/family/page.tsx'],
    '/family/signup/x': ['app/(consumer)/family/signup/[registrationId]/page.tsx'],
  };
  it('every page whose bar name is the heading marks its own heading', () => {
    const named = PAGES.filter(p => consumerBarAt(p, true)?.heading !== 'page');
    assert.deepEqual(named.filter(p => !(p in HEADING_FILES)), [], 'list where the page draws its heading, and mark it data-bar-named');
    for (const p of named) for (const file of HEADING_FILES[p]) assert.match(readCode(file), /data-bar-named=""/, `${file} (${p})`);
  });
  it('no pane heading of a named page is left unmarked, and a record page hides only its in-page way back', () => {
    for (const files of Object.values(HEADING_FILES)) for (const file of files) {
      assert.doesNotMatch(readCode(file), /paneHeading\}>/, `${file}: every pane heading carries data-bar-named`);
    }
    for (const file of ['app/(consumer)/family/children/[childId]/page.tsx', 'app/(consumer)/family/teams/[teamId]/FamilyTeamClient.tsx']) {
      assert.match(readCode(file), /className=\{styles\.backLink\} data-bar-named=""/, file);
    }
  });
});

describe('C1-A — a page that knows its way back better than its address moves the arrow', () => {
  it('a family\'s team page defaults to Today (one team: "Your family" would open it again) and moves it with several', () => {
    assert.deepEqual(consumerBarAt('/family/teams/x', true)?.parent, { href: '/today', label: 'Today' });
    assert.match(readCode('app/(consumer)/family/teams/[teamId]/FamilyTeamClient.tsx'),
      /\{backHref && <ConsumerBarParent href=\{backHref\} label=\{W\.family\.title\} \/>\}/);
    assert.match(readCode('app/(consumer)/family/signup/[registrationId]/page.tsx'), /<ConsumerBarParent href=\{back\.href\} label=\{back\.label\} \/>/);
  });
  it('the bar reads it, tied to the address, and a recorded ?back= still wins', () => {
    const bar = readCode('components/consumer/ConsumerPageBar.tsx');
    assert.match(bar, /const pageParent = useBarParent\(pathname\);\s*const back = consumerBarBack\(pageParent \? \{ \.\.\.bar, parent: pageParent \} : bar,/);
    assert.match(readCode('components/consumer/ConsumerBarParent.tsx'), /value && value\.path === pathname \? value\.link : null/);
  });
});

describe('C1-A — the names are the pages\' own words (one spelling)', () => {
  it('each name a word file also holds reads the same', () => {
    assert.equal(consumerBarAt('/schedule', true)?.name, SCHEDULE_WORDS.title);
    assert.equal(consumerBarAt('/account/plans', true)?.name, PLANS_YOU_PAY_FOR_WORDS.title);
    assert.equal(consumerBarAt('/account/security/close', true)?.name, CLOSE_SCREEN_WORDS.title);
    assert.equal(consumerBarAt('/documents', true)?.name, YOURS.title);
    assert.equal(consumerBarAt('/family', true)?.name, FAMILY_HOME_WORDS.family.title);
    assert.equal(consumerBarAt('/family/signup/x', true)?.name, SIGNUP_LINK_WORDS.title);
  });
});

describe('C3-A — Sign in and Create account name themselves once (ruling 11, owner 2026-12-23)', () => {
  it('their card heading leaves sight at phone width (kept for a screen reader); the welcome line leads, left-aligned', () => {
    assert.match(readSource('app/(consumer)/auth/login/page.tsx'), /<StartHead title="Sign in" sub="Welcome back\." named \/>/);
    const signup = readSource('app/(consumer)/auth/signup/AccountOnlySignup.tsx');
    assert.match(signup, /<StartHead title="Create your account" sub="Your teams, scores and alerts in one place\." named \/>/);
    assert.match(signup, /<StartHead title="Create your account" named \/>/, 'its loading fallback too');
    const head = readSource('components/auth/AccountForm.tsx');
    assert.match(head, /className=\{named \? `\$\{styles\.head\} \$\{styles\.headNamed\}` : styles\.head\}/);
    const css = readSource('components/auth/AccountForm.module.css');
    assert.match(css, /@media \(max-width: 900px\) \{\s*\.headNamed \{ text-align: left; \}\s*\.headNamed \.title \{\s*position: absolute;/);
  });

  it('the bar stays plain text there: /auth/login also draws the two-step code step, whose heading is the one <h1>', () => {
    assert.equal(consumerBarAt('/auth/login', false)?.heading, 'page');
    assert.equal(consumerBarAt('/auth/login', false)?.name, 'Sign in');
    assert.equal(consumerBarAt('/auth/signup', false)?.heading, 'page');
    assert.equal(consumerBarAt('/auth/signup', false)?.name, 'Create account');
  });
});
