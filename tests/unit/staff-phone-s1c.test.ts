/**
 * STAFF ON A PHONE, SESSION S1-C — the coach pages with no top bar (owner ruling P4, 2026-12-24): Notifications, Plan & billing and
 * Join a club, and the free coach's Notifications, get the phone's top bar. The bar names the page, the "?" is its last control, the
 * page's own title row goes, and the settings gear stands in the list's row of controls beside "Mark all read". No arrow, except back
 * to Today. It replaces the 2026-11-13 call that kept them as built.
 *
 * The trap this file holds: each half fails quietly. A page named here but not barred has no title at all on a phone; a "?" hosted
 * by a bar that is not drawn is a page with no help.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { freeCoachBarAt, freeCoachHelpAt } from '../../lib/coach-free-nav.ts';
import { coachOffTeamPageName } from '../../lib/coach-off-team-pages.ts';
import { COACHES_NOTIFICATIONS_PATH } from '../../lib/coaches-portal-routes.ts';
import { readCode, readSource } from './_source-code.ts';

const CHROME = readCode('components/coaches/CoachesChrome.tsx');
const BAR = readCode('components/coaches/CoachOffTeamBar.tsx');
const HEADER = readCode('components/coaches/CoachPageHeader.tsx');
const SHELL = readCode('components/coaches/CoachPortalShell.tsx');
const PAGE = readCode('components/coaches/CoachNotificationsPage.tsx');
const FEED_CSS = readCode('components/notifications/notifications-page.module.css');
const COACH_CSS = readCode('app/[orgSlug]/coaches/coaches.module.css');

describe('P4: these four pages draw the bar', () => {
  it('the paid portal\'s three: one list mounts the bar, hosts the "?" and drops the title', () => {
    for (const p of ['notifications', 'billing', 'link-org']) assert.ok(coachOffTeamPageName(`/falcons/coaches/${p}`), p);
    assert.match(CHROME, /const offTeamName = coachOffTeamPageName\(pathname\);/);
    // The first child of <main>: the pin, the full-bleed margins and `--coach-header-h` are measured against it.
    assert.match(CHROME, /<main className=\{styles\.coachesMain\}>\s*(?:\{\s*\}\s*)?\{offTeamName && <CoachOffTeamBar name=\{offTeamName\} \/>\}/);
    assert.match(CHROME, /host=\{offTeamName \? 'masthead' : 'strip'\}/);
    assert.match(HEADER, /const deskNamed = !nested && \(desk\?\.kind === 'name' \|\| !!offTeam\);/);
  });

  it('it is the shared bar on the team bar\'s ground, which draws nothing above 900', () => {
    assert.match(BAR, /className=\{styles\.teamHeader\}/);
    assert.match(BAR, /<PageBar\s/);
    assert.match(COACH_CSS, /@media \(min-width: 901px\) \{\s*\.teamHeader \{ display: none; \}\s*\}/);
    assert.doesNotMatch(BAR, /\bline=/, 'no small line: the page is the workspace\'s, not a team\'s');
  });

  it('the "?" is its last control, its width held until the page publishes; the arrow is Today\'s alone', () => {
    assert.match(BAR, /action=\{<CoachPageHelpSlot reserve holdMs=\{OFF_TEAM_HOLD_MS\} \/>\}/);
    assert.match(BAR, /back=\{toToday \? TODAY_BACK : null\}/);
  });

  it('Plan & billing\'s "?" is still not offered inside the store app', () => {
    assert.match(readCode('app/[orgSlug]/coaches/billing/page.tsx'), /hideInApp: true/);
    assert.match(readCode('components/help/PageHelpChannel.tsx'), /data-store-hidden=\{help\.hideInApp \? '' : undefined\}/);
  });

  it('the free coach\'s Notifications: the shell\'s bar, named, with the "?"; the page\'s own header folds under it', () => {
    assert.deepEqual(freeCoachBarAt(COACHES_NOTIFICATIONS_PATH), { name: 'Notifications', back: null, record: false });
    // Moved by S1-E (owner 2026-12-30): the bar draws every free page's "?" from one table.
    assert.match(SHELL, /<PageHelpDoor help=\{freeCoachHelpAt\(/);
    const FREE_NOTIFICATIONS_HELP = freeCoachHelpAt(COACHES_NOTIFICATIONS_PATH)!;
    assert.equal(FREE_NOTIFICATIONS_HELP.label, 'Notifications');
    assert.equal(FREE_NOTIFICATIONS_HELP.fullGuideHref, '/coaches/help#faq-coach-free-bell');
    // The topic exists: until 2026-12-30 this asked for a sub-topic as a section, and the panel said "coming soon".
    const guide = readSource('lib/help-content/coaches.tsx');
    for (const id of [...FREE_NOTIFICATIONS_HELP.sectionIds, FREE_NOTIFICATIONS_HELP.subtopicId]) assert.match(guide, new RegExp(`\\bid: '${id}'`), `the guide has "${id}"`);
    const section = guide.indexOf(`id: '${FREE_NOTIFICATIONS_HELP.sectionIds[0]}'`);
    assert.ok(section > -1 && section < guide.indexOf(`id: '${FREE_NOTIFICATIONS_HELP.subtopicId}'`), 'the sub-topic sits in that section');
    assert.match(PAGE, /\{free \? <div data-bar-named="">\{header\}<\/div> : header\}/);
    assert.match(SHELL, /teamContexts\.length === 0 && !isNotifications && \(\s*<nav className=\{styles\.tabRow\}/, 'a coach with no team gets no "Get started" row over the list');
  });
});

describe('Join a club, for a coach whose team is in one (owner 2026-12-30, walk §741 call 3)', () => {
  it('the sentence that explains it shows on a phone, where other callouts keep only their title', () => {
    assert.match(readCode('app/[orgSlug]/coaches/link-org/page.tsx'), /title="Already part of a club"\s+keepTextOnPhone\s+body="This team already belongs to its club, so there is nothing to join\./);
    assert.match(readCode('components/help/HelpCallout.tsx'), /keepTextOnPhone \? `\$\{styles\.calloutText\} \$\{styles\.calloutTextKept\}` : styles\.calloutText/);
    assert.match(readCode('components/help/help.module.css'), /\.calloutText:not\(\.calloutTextKept\) \{\s*display: none;/);
  });

  it('so do the two admin notes whose sentence says what to do next (owner 2026-12-30)', () => {
    assert.match(readCode('app/[orgSlug]/admin/AdminHubClient.tsx'), /title=\{NOT_YOURS_WORDS\.nothingOpenTitle\}\s+keepTextOnPhone\s+body=/);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/schedule/page.tsx'), /title="No games scheduled yet" keepTextOnPhone body=\{noGamesYet\}/);
  });
});

describe('P4: the settings gear is in the page\'s one row of controls at 900 and under', () => {
  it('it comes before Mark all read, in the same button\'s look, and says its name', () => {
    const row = PAGE.slice(PAGE.indexOf('<CoachListToolbar'));
    const gear = row.indexOf('feedStyles.settingsBtn');
    assert.ok(gear > -1 && gear < row.indexOf('feed.markAllRead'));
    assert.match(row, /<Link \{\.\.\.settingsDoor\} className=\{`\$\{styles\.btnSecondary\} \$\{feedStyles\.settingsBtn\} \$\{feedStyles\.phoneOnly\}`\}>/);
    assert.match(PAGE, /const settingsDoor = \{ href: settingsHref, 'aria-label': 'Notification settings'/);
  });

  it('one gear per width: the header\'s is a computer\'s only, the row\'s is hidden above 900 with its empty box', () => {
    assert.match(PAGE, /\n\s*actionsDeskOnly\n/);
    assert.match(PAGE, /actionsClassName=\{feed\.anyUnread \? undefined : feedStyles\.phoneOnly\}/);
    assert.match(FEED_CSS, /@media \(min-width: 901px\) \{\s*\.phoneOnly\.phoneOnly \{ display: none; \}\s*\}/);
    assert.match(FEED_CSS, /@media \(max-width: 768px\) \{\s*\.settingsBtn \{ min-width: var\(--tap-min, 44px\); \}/);
  });
});
