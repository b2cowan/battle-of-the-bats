import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { filesUnder, readSource, valueReachableFrom } from './_source-code';

/**
 * ⚖ ONE APP TRACK C, SESSION C3-A — THE 12PX FLOOR AND THE 44PX TARGETS ON THE APP'S OWN PAGES (owner rulings 12 and 13,
 * 2026-12-23; C3-A asks 1 to 4 ruled the same day, all as recommended):
 *   ask 1  every phone width (the app, the installed web app, a phone browser); a computer keeps every size;
 *   ask 2  the two bars stay as they are — the top bar's 11px line (ruling 12) and the bottom bar's 10px labels and badges;
 *   ask 3  the Schedule's weekday rises on the app's pages only (the coach portal's row list keeps its 11px);
 *   ask 4  the family pages and the paused chat wait (C4, and the chat's return).
 *
 * HOW IT IS HELD. Two halves, because a stylesheet and a screen fail differently:
 *   - here, statically: each page root declares `data-app-floor` (globals.css lifts the ladder's two smallest steps to 12px
 *     inside it at phone width), and every literal size under 12px in the pages' own stylesheets is raised again in a
 *     phone-width block (≤ 900px) further down the same file. A computer-only block (min-width) is left alone.
 *   - on screen, by the layout sweep: its `app-floor` rule measures every word inside a `data-app-floor` root at phone
 *     width, and its `tap-floor` rule (44px) now reaches Discover, signed-out Scores, an empty All following and
 *     Notification settings as well as Today, Schedule, Inbox and sign-in (scripts/layout-screens.mjs, the C3-A entries).
 */

const ROOTS = [
  ['components/consumer/TodayClient.tsx', 'Today'],
  ['app/(consumer)/discover/DiscoverClient.tsx', 'Discover (and Home, which redirects there)'],
  ['components/consumer/ScoresClient.tsx', 'Scores'],
  ['components/consumer/FollowingList.tsx', 'All following'],
  ['components/consumer/ScheduleClient.tsx', 'Schedule'],
  ['components/consumer/InboxClient.tsx', 'Inbox'],
  ['app/(consumer)/account/layout.tsx', 'Account and its pages'],
  ['app/(consumer)/auth/layout.tsx', 'Sign in, Create account and the pages signing in lands on'],
] as const;

/** Ask 4: these app pages do not declare the floor yet. */
const NOT_YET = ['app/(consumer)/family/page.tsx', 'app/(consumer)/chat/page.tsx'] as const;

/** Every stylesheet the census reads, apart from the files EXCLUDED names (each with its reason). */
const EXCLUDED = new Map([
  ['components/consumer/ConsumerShell.module.css', 'the two bars (ask 2): the top bar\'s badges, the bottom bar\'s labels and badges'],
  ['components/notifications/notifications.module.css', 'the portals\' bell and drawer; no app page draws it'],
  ['app/[orgSlug]/coaches/coaches.module.css', 'the coach portal\'s sheet (ask 3: unchanged). The app reaches it for the row list, whose sizes are ladder tokens the root lifts; its one small literal (.ppYouMark) is the practice plan\'s, never drawn on an app page. The sweep measures the rest.'],
]);

/**
 * Stylesheets the coach and club-admin portals draw too: a phone-width raise in one of them reaches those portals unless
 * it is aimed at the app's pages (`[data-app-floor] .x`). Any sheet outside the app's own folders counts as shared; the
 * notification feed is named because it lives in one of them yet is drawn by the Inbox and by the portals' notifications
 * pages (NotificationFeedBody, CoachNotificationsPage, NotificationsPageContent).
 */
const SHARED_WITH_PORTALS = new Set(['components/notifications/notifications-page.module.css']);
const APP_OWN = /^(components\/(consumer|home|notifications|auth)\/|app\/\(consumer\)\/)/;
const aimedOnly = (file: string) => SHARED_WITH_PORTALS.has(file) || !APP_OWN.test(file);

const modulesIn = (dir: string, recurse: boolean) =>
  filesUnder(dir, '.module.css').filter(f => recurse || path.posix.dirname(f) === dir);

/** The pages the floor covers, as files: the eight roots, plus every page the two layouts wrap. */
const FLOOR_PAGES = [
  ...ROOTS.map(([file]) => file).filter(f => !f.endsWith('layout.tsx')),
  ...filesUnder('app/(consumer)/account', '.tsx'),
  ...filesUnder('app/(consumer)/auth', '.tsx'),
];

/** The app's own folders, and every stylesheet those pages load at any depth (a shared card is drawn inside a root too). */
const STYLESHEETS = [...new Set([
  ...modulesIn('components/consumer', false),
  ...modulesIn('components/notifications', false),
  ...modulesIn('components/auth', false),
  ...modulesIn('app/(consumer)/discover', true),
  ...modulesIn('app/(consumer)/account', true),
  ...modulesIn('app/(consumer)/auth', true),
  ...[...valueReachableFrom(...FLOOR_PAGES)].filter(f => f.endsWith('.module.css')),
])].filter(f => !EXCLUDED.has(f)).sort();

type Decl = { selectors: string[]; size: string; media: string; at: number };

/** Every `font-size` declaration with its selectors, its enclosing @media prelude ('' at top level) and its position. */
function fontSizes(css: string): Decl[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Decl[] = [];
  const walk = (start: number, end: number, media: string) => {
    let i = start;
    while (i < end) {
      const open = text.indexOf('{', i);
      if (open < 0 || open >= end) return;
      const prelude = text.slice(i, open).trim();
      let depth = 1; let j = open + 1;
      while (j < end && depth > 0) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
      const bodyEnd = j - 1;
      if (prelude.startsWith('@media')) walk(open + 1, bodyEnd, prelude);
      else if (!prelude.startsWith('@')) {
        const body = text.slice(open + 1, bodyEnd);
        for (const m of body.matchAll(/(?:^|;|\s)font-size:\s*([^;]+?)\s*(?:;|$)/g)) {
          out.push({ selectors: prelude.split(',').map(s => s.trim().replace(/\s+/g, ' ')), size: m[1], media, at: open });
        }
      }
      i = j;
    }
  };
  walk(0, text.length, '');
  return out;
}

/** Under 12px: a literal rem under 0.75, px under 12, or em under 1 (relative to a parent that is itself small here). */
function isSmall(size: string): boolean {
  const m = /^([\d.]+)(rem|px|em)$/.exec(size.replace(/!important/, '').trim());
  if (!m) return false;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' ? n < 0.75 - 1e-9 : m[2] === 'px' ? n < 12 : n < 1;
}
const isPhoneBlock = (media: string) => /max-width:\s*900px/.test(media);
const isComputerOnly = (media: string) => /min-width/.test(media) && !/max-width/.test(media);

/**
 * Each small literal (outside a computer-only block) whose selector is not set again, later, at a size of 12px or more in
 * a phone-width block. With `appOnly`, a raise counts only when it is aimed at the app's pages (`[data-app-floor] .x`).
 */
function missesIn(decls: Decl[], appOnly = false): string[] {
  const raised = decls.filter(d => isPhoneBlock(d.media) && !isSmall(d.size));
  const raises = (r: Decl, sel: string) => r.selectors.includes(`[data-app-floor] ${sel}`) || (!appOnly && r.selectors.includes(sel));
  return decls
    .filter(d => isSmall(d.size) && !isComputerOnly(d.media) && !isPhoneBlock(d.media))
    .flatMap(d => d.selectors
      .filter(sel => !raised.some(r => r.at > d.at && raises(r, sel)))
      .map(sel => `${sel} { font-size: ${d.size} }${d.media ? ` in ${d.media}` : ''}`));
}

describe('C3-A · every page root declares the floor (ruling 12, ask 1)', () => {
  it('globals.css lifts the ladder\'s two smallest steps to 12px inside the floor, at phone width only', () => {
    const css = readSource('app/globals.css');
    assert.match(css, /@media \(max-width: 900px\) \{\s*\[data-app-floor\] \{\s*--type-label: var\(--type-support\);\s*--type-token: var\(--type-support\);\s*\}\s*\}/);
    assert.match(css, /--type-support: +0\.75rem;/, 'the floor is the ladder\'s support step, 12px');
  });

  for (const [file, page] of ROOTS) {
    it(`${page} declares data-app-floor on its root`, () => {
      assert.match(readSource(file), /data-app-floor=""/, file);
    });
  }

  for (const file of NOT_YET) {
    it(`${file} waits (ask 4: family pages in C4, the chat at its return)`, () => {
      assert.doesNotMatch(readSource(file), /data-app-floor/);
    });
  }

  it('the bars sit outside every root (ask 2): the shell draws them beside the pages, not in them', () => {
    const layout = readSource('app/(consumer)/layout.tsx');
    assert.doesNotMatch(layout, /data-app-floor/);
    assert.doesNotMatch(readSource('components/consumer/ConsumerShell.module.css'), /One app C3/);
  });

  it('the coach portal\'s row list keeps its 11px weekday (ask 3): only the app\'s root lifts it', () => {
    const coach = readSource('app/[orgSlug]/coaches/coaches.module.css');
    assert.match(coach, /\.rowListDate \{[^}]*font-size: var\(--type-label\)/);
    assert.doesNotMatch(coach, /data-app-floor/);
  });
});

describe('C3-A · every literal size under 12px is raised again at phone width (ruling 12)', () => {
  it('the reader finds a size and knows which are raised (a guard that cannot fail proves nothing)', () => {
    const fixture = `.a { font-size: 0.62rem; } .b, .c { font-size: 11px; } @media (min-width: 1024px) { .d { font-size: 0.6rem; } }
      @media (max-width: 900px) { .a, .b { font-size: var(--type-support); } }`;
    const decls = fontSizes(fixture);
    assert.equal(decls.filter(d => isSmall(d.size)).length, 3);
    assert.deepEqual(missesIn(decls), ['.c { font-size: 11px }']);
    assert.equal(missesIn(decls, true).length, 3, 'a shared stylesheet\'s bare raise reaches the portals, so it does not count');
    const aimed = fontSizes(`.a { font-size: 0.62rem; } @media (max-width: 900px) { [data-app-floor] .a { font-size: var(--type-support); } }`);
    assert.deepEqual(missesIn(aimed, true), []);
  });

  it('the census covers the pages\' own stylesheets', () => {
    assert.ok(STYLESHEETS.length >= 15, `found ${STYLESHEETS.length}`);
    assert.ok(STYLESHEETS.includes('components/consumer/ScoresClient.module.css'));
    assert.ok(STYLESHEETS.includes('app/(consumer)/discover/page.module.css'));
    assert.ok(STYLESHEETS.includes('components/notifications/PreferencesTable.module.css'));
    // Loaded, not foldered: the invitations card on Today and the Inbox's view pills (finder, /review 2026-12-23).
    assert.ok(STYLESHEETS.includes('components/home/PendingInvitationsCard.module.css'));
    assert.ok(STYLESHEETS.includes('components/shared/ViewPills.module.css'));
    assert.ok(aimedOnly('components/shared/ViewPills.module.css') && !aimedOnly('components/home/PendingInvitationsCard.module.css'));
  });

  for (const file of STYLESHEETS) {
    it(`${file}`, () => {
      const decls = fontSizes(readSource(file));
      const shared = aimedOnly(file);
      assert.deepEqual(missesIn(decls, shared), [], shared
        ? 'raise these as `[data-app-floor] .x` in a @media (max-width: 900px) block below them: the portals draw this stylesheet too'
        : 'raise these in a @media (max-width: 900px) block below them (12px floor, ruling 12)');
      const smallInPhone = decls.filter(d => isPhoneBlock(d.media) && isSmall(d.size));
      assert.deepEqual(smallInPhone.map(d => d.selectors.join(', ')), [], 'a phone-width block may not set a size under 12px');
    });
  }
});

describe('C3-A · the nine targets reach 44px at phone width', () => {
  // C3-B (owner 2026-12-25) took the grid switch, the selects and the old Filters button off a phone: the row's pills are the
  // portal's shared ones, 44px by `one-app-c3b`; `.filterBtn` is still the search results' type pills.
  it('Discover: the search results\' pills, the search box and "All following"', () => {
    const css = readSource('app/(consumer)/discover/page.module.css');
    assert.match(css, /\.filterBtn \{ min-height: var\(--tap-min, 44px\);/);
    const home = readSource('components/consumer/HomePersonalization.module.css');
    assert.match(home, /@media \(max-width: 900px\) \{[\s\S]*\.headLink \{ min-height: var\(--tap-min, 44px\); \}/);
    // The sweep, 2026-12-23: the search was 38–41px and 14.4px between 641 and 900.
    assert.match(css, /\.searchInput \{ font-size: 1rem; min-height: var\(--tap-min, 44px\);/);
  });

  it('the sweep\'s two finds (2026-12-23): "TODAY" fits its date column, and the name that opens a row of notices is a 44px tap area', () => {
    assert.match(readSource('components/consumer/DatedRow.module.css'), /\.row \[data-today\] \{ letter-spacing: 0; width: auto; min-width: 2\.5rem; \}/);
    const table = readSource('components/notifications/PreferencesTable.module.css');
    // The "N types" pill went 2026-12-24 (owner): the row's name is the door, and so is each notice's name on a phone.
    assert.match(table.slice(table.indexOf('One app C3, rulings 12 and 13')), /\.groupLabel \{ min-height: var\(--tap-min, 44px\); \}/);
    assert.match(table, /\.typeDoor \{ display: flex; align-items: center; min-height: var\(--tap-min, 44px\); \}/);
    assert.doesNotMatch(table.slice(table.indexOf('One app C3, rulings 12 and 13')), /--home-lime\b/, 'no lime on the page\'s switches at phone width');
  });

  it('Scores: All and Live, the two halves of one switch (C3-B)', () => {
    assert.match(readSource('components/consumer/ScoresClient.module.css'), /\.filterPill \{ justify-content: center; min-height: var\(--tap-min, 44px\);/);
  });

  it('Following: the Score alerts row (C3-C, ruling 8: it replaced the footnote and its 21px link)', () => {
    assert.match(readSource('components/consumer/FollowingList.module.css'), /\.alertsRow \{ margin-top: 1\.5rem; min-height: 64px;/);
  });

  it('Notification settings: the followed-teams rows and Pause are whole-row switches; Refresh is a 44px icon', () => {
    const fan = readSource('components/notifications/FanAlertsCard.tsx');
    assert.match(fan, /<button\s+key=\{row\.key\}\s+type="button"\s+role="switch"/, 'the row is the switch');
    const pause = readSource('app/(consumer)/account/notifications/AccountNotificationsClient.tsx');
    assert.match(pause, /role="switch"\s+aria-checked=\{paused\}\s+aria-label="Pause all notifications"\s+className=\{styles\.pauseMain\}/);
    assert.match(readSource('components/notifications/FanAlertsCard.module.css'), /\.row \{ min-height: var\(--tap-min, 44px\); \}/);
    assert.match(readSource('components/notifications/PushDeviceTester.module.css'), /\.refreshBtn \{ width: var\(--tap-min, 44px\); height: var\(--tap-min, 44px\);/);
  });

  it('the workspace grids\' switches keep their drawn track inside a 44px tap area (three to a row, so not a whole row)', () => {
    const css = readSource('components/notifications/PreferencesTable.module.css');
    assert.match(css, /\.toggle \{\s*width: var\(--tap-min, 44px\);\s*height: var\(--tap-min, 44px\);[\s\S]*?border-width: 12px 4px;[\s\S]*?background-clip: padding-box;/);
    // `background:` resets the clip, so a state that fills the track must repeat it, or the whole 44px box is painted
    // (the black blocks the owner saw, 2026-12-24).
    const phone = css.slice(css.indexOf('One app C3, rulings 12 and 13'));
    for (const state of ['toggleOn', 'toggleMixed']) {
      assert.match(phone, new RegExp(`\\.${state} \\{ background: [^;]+; background-clip: padding-box;`), state);
    }
  });
});

describe('C3-A · Notification settings: one true sentence, one main button, 16px margin (ruling 13; the button is lime since 2026-12-24)', () => {
  it('the "Push toggle" sentence is gone; the device panel says what turns a device on', () => {
    const src = readSource('components/notifications/PushDeviceTester.tsx');
    assert.doesNotMatch(src, /toggle green/);
    assert.match(src, /Alerts reach this device only once you turn them on here\./);
  });

  it('one order for everyone: the devices, then every alert card; same-named devices say when each was added (owner 2026-12-24)', () => {
    const page = readSource('app/(consumer)/account/notifications/AccountNotificationsClient.tsx');
    assert.equal(page.split('{fanSection}').length - 1, 1, 'the followed teams card has one place on the page');
    assert.ok(page.indexOf('<PushDeviceTester />') < page.indexOf('{fanSection}'), 'the devices come before the alert cards');
    assert.match(readSource('components/notifications/PushDeviceTester.tsx'), /\{added && <span className=\{styles\.deviceMeta\}>\{added\}<\/span>\}/);
  });

  it('the on/off switches are olive at every width; the main buttons stay lime (owner 2026-12-24)', () => {
    const table = readSource('components/notifications/PreferencesTable.module.css');
    assert.equal((table.match(/\.toggleOn \{\s*background: var\(--home-olive\);/g) ?? []).length, 2, 'the computer\'s rule and the phone\'s');
    const page = readSource('app/(consumer)/account/notifications/AccountNotifications.module.css');
    assert.match(page, /\.pauseMain\[aria-checked="true"\] \.pauseToggle \{ background: var\(--home-olive\);/);
    assert.doesNotMatch(page, /pauseToggle \{ background: var\(--home-(ink|lime)\)/);
    assert.doesNotMatch(page, /signInInk/);
    const tester = readSource('components/notifications/PushDeviceTester.module.css');
    assert.doesNotMatch(tester, /background: var\(--home-ink\)/);
  });

  it('the page keeps the 16px side margin at phone width (the 11px override is gone)', () => {
    assert.doesNotMatch(readSource('app/(consumer)/account/notifications/AccountNotifications.module.css'), /padding-left: 0\.7rem; padding-right: 0\.7rem;/);
  });

  it('a phone says Pause in one sentence and drops "Signed in as" and the Fan tag; a computer keeps all three', () => {
    const page = readSource('app/(consumer)/account/notifications/AccountNotifications.module.css');
    assert.match(page, /\.signedInAs \{ display: none; \}/);
    assert.match(page, /\.pauseSubWide,\s*\.protectedChips \{ display: none; \}/);
    assert.match(readSource('components/notifications/FanAlertsCard.module.css'), /\.fanTag \{ display: none; \}/);
    assert.match(readSource('app/(consumer)/account/notifications/AccountNotificationsClient.tsx'), /Still reaching you: failed payments, @mentions, emails people write to you, invitations, and emails about your own account, payments, documents and anything you signed up for\./);
  });
});

describe('C3-A · the layout sweep holds the floor on screen', () => {
  it('has the app-floor rule, at phone width only', () => {
    const sweep = readSource('scripts/check-layout-invariants.mjs');
    assert.match(sweep, /if \(wanted\('app-floor'\) && window\.innerWidth <= 900\) \{/);
    assert.match(sweep, /scanTextFloor\('data-app-floor', 'app-floor', \(\) => 12,/);
  });

  it('measures the app\'s own pages C3-A touched', () => {
    const screens = readSource('scripts/layout-screens.mjs');
    for (const id of ['one-app-discover', 'one-app-scores-signed-out', 'one-app-following-empty', 'one-app-notifications', 'one-app-today', 'one-app-schedule', 'one-app-inbox', 'auth-sign-in']) {
      assert.match(screens, new RegExp(`id: '${id}'`), id);
    }
  });
});
