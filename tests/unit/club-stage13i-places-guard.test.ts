import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readCode } from './_source-code.ts';
import {
  kitOrgLinks, orgTabs, placeTabFor, repTeamsTabs, seasonTabs, showsOrgBoard, teamTabs,
} from '../../lib/admin-kit-nav.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB TIER STAGE 13i, SESSION A — PAGES ON THE PAGE (owner 2026-11-06: Asks 1–3 and 5–9 A, Ask 4 B; Session A's four
 * build answers: the division picker, the title's chevron, record pages, "The board" tab). Build prompt
 * docs/projects/active/CLUB_TIER_STAGE13I_BUILD_PROMPT.md; drawing tab 6 (N11).
 *
 *   1. One list of tabs per place, in the nav model; each tab lights on its OWN address, a record page on none.
 *   2. Each place's frame draws THE shared tab row from that list (never a hand-written row, never two rows).
 *   3. The pages a tab row reaches lost their own title and "← {team}" / "← {season}" back link; a create sits in its tab.
 *   4. Organization: the tile hub retired; Plan & billing is never a tab (Ask 4 B); the board is a tab (R1 kept).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const BASE = '/harbourtown/admin';
const TEAM = `${BASE}/rep-teams/teams/t1`;
const SEASON = `${BASE}/house-league/seasons/s1`;
const A = 'app/[orgSlug]/admin';
const EVERY = { read: true, readMoney: true, email: true };

describe('1 · one list of tabs per place', () => {
  // Club seats Stage 5B (asks 3, 4; names 10, 11): Assistant coaches and Bring in went, Setup came.
  it('Rep teams: its five, the program’s own pages in their order', () => {
    assert.deepEqual(repTeamsTabs(BASE).map(t => t.label),
      ['Teams', 'Document templates', 'Tags, awards and drills', 'Past seasons', 'Setup']);
  });
  it('a team: its five, out of the rail', () => {
    assert.deepEqual(teamTabs(TEAM).map(t => t.label), ['Team page', 'Roster', 'Schedule', 'Tryouts', 'Coaches']);
    assert.doesNotMatch(readCode('lib/admin-kit-nav.ts'), /'\/roster'|`\$\{t\}\/roster`/);
  });
  it('a season: the pages the person can open; the treasurer’s is Money alone (a list of one draws no row)', () => {
    assert.deepEqual(seasonTabs(SEASON, EVERY).map(t => t.label),
      ['Overview', 'Registrations', 'Teams & draft', 'Schedule', 'Standings', 'Money', 'Email families']);
    assert.deepEqual(seasonTabs(SEASON, { read: false, readMoney: true, email: false }).map(t => t.label), ['Money']);
  });
  it('each tab lights on its own address; a team, a record page and a forwarding address light none of Rep teams’', () => {
    const rt = repTeamsTabs(BASE);
    assert.equal(placeTabFor(rt, `${BASE}/rep-teams`), 'rt-teams');
    assert.equal(placeTabFor(rt, `${BASE}/rep-teams/setup`), 'rt-setup');
    assert.equal(placeTabFor(rt, `${BASE}/rep-teams/bring-in`), null, 'Bring in is a page one level down: no tab lights');
    assert.equal(placeTabFor(rt, `${TEAM}/roster`), null, 'a team is its own place: Rep teams’ row is absent under it');
    const tt = teamTabs(TEAM);
    assert.equal(placeTabFor(tt, TEAM), 'team');
    assert.equal(placeTabFor(tt, `${TEAM}/roster`), 'roster');
    assert.equal(placeTabFor(tt, `${TEAM}/history`), null, 'History is a record page');
    assert.equal(placeTabFor(tt, `${TEAM}/history/y1`), null, 'one past season is a record page');
    const st = seasonTabs(SEASON, EVERY);
    assert.equal(placeTabFor(st, SEASON), 'overview');
    assert.equal(placeTabFor(st, `${SEASON}/registrations`), 'registrations');
    assert.equal(placeTabFor(st, `${SEASON}/club-schedule/c1`), null, 'a club schedule read from the season is a record page');
  });
});

describe('2 · each place draws THE shared tab row, from the model', () => {
  // Every place reads its list through `clubPlaceAt` (Admin header bar Phase 2), via the one hook the pinned bar asks too
  // (`useClubPlaceAt`): the one statement of "which place, which tab", built from `repTeamsTabs` / `teamTabs` /
  // `seasonTabs` / `orgTabs` and lit by `placeTabFor`. The row itself is the bar's (`HubTabBar inBar`).
  const frames = ['RepTeamsFrame', 'TeamFrame', 'SeasonFrame', 'OrgFrame'].map(f => `components/admin/kit/club/${f}.tsx`);
  it('every frame reads its list from the model and hands it to the bar, which draws HubTabBar', () => {
    for (const f of frames) {
      const code = readCode(f);
      assert.match(code, /useClubPlaceAt\(\)/, `${f} reads the model’s list`);
      assert.match(code, /<PlaceFrame /, `${f} draws the shared frame`);
      assert.doesNotMatch(code, /HubTabBar|href: `\$\{[a-z]+\}\/roster`/, `${f} hand-writes a row`);
    }
    const nav = readCode('lib/admin-kit-nav.ts');
    const at = nav.slice(nav.indexOf('export function clubPlaceAt('));
    // Team Structure Stage 2a: a member limited to some levels has no Tags, awards and drills tab.
    assert.match(at, /repTeamsTabs\(base, \{ clubWide: !limitedToLevels \}\)/);
    assert.match(at, /teamTabs\(teamPath\)/);
    assert.match(at, /seasonTabs\(seasonPath, seasonAccess\)/);
    assert.match(at, /placeTabFor\(orgTabs, pathname\)/);
    assert.match(at, /placeTabFor\(/);
    assert.match(readCode('components/admin/AdminBarPlace.tsx'), /const \{ tabs: orgTabs, isTeamWorkspace \} = useOrgTabs\(\);/);
    assert.match(readCode('components/admin/AdminEventHeader.tsx'), /<HubTabBar inBar tabs=\{tabbed\.tabs\} activeId=\{tabbed\.activeId\} ariaLabel=\{tabbed\.ariaLabel\} \/>/);
  });
  it('the layouts mount the frames', () => {
    assert.match(readCode(`${A}/rep-teams/layout.tsx`), /<RepTeamsFrame>/);
    assert.match(readCode(`${A}/rep-teams/teams/[teamId]/layout.tsx`), /<TeamFrame>/);
    assert.match(readCode(`${A}/house-league/seasons/[seasonId]/layout.tsx`), /<SeasonFrame>/);
    assert.match(readCode(`${A}/org/layout.tsx`), /<OrgFrame>/);
  });
  it('no page shows two tab rows: Registrations’ views are the view switch, Teams & draft’s divisions the picker', () => {
    const regs = readCode('components/admin/kit/club/league/registrations/RegistrationsScreen.tsx');
    assert.doesNotMatch(regs, /HubTabBar/);
    // Board Ready Stage 1 Part 2: the fifth view (Friend requests) is not a registration status, so it is named beside the tab.
    // 2026-11-18 (REGISTRATIONS_TOOLBAR_OPTIONS.html, option D): five views are the olive View pill, not a switch — the written
    // rule is a switch for up to three views and the pill for four or more (ONE CALENDAR, 2026-10-10).
    assert.match(regs, /<SingleSelectDropdown\s+lead\s+label=\{REGS_WORDS\.viewLabel\}\s+options=\{viewOptions\}\s+value=\{friendsView \? 'friends' : tab\}/);
    assert.doesNotMatch(regs, /<ViewSwitch\b/, 'no switch for four or more views');
    assert.ok(regs.indexOf('<DivisionPicker') < regs.indexOf('{viewPill}\n        <span className={tb.toolbarSpacer}'), 'a scope that does not depend on the view leads; the view follows');
    assert.match(regs, /data-toolbar-fit/, 'the toolbar line is the container its shrinking steps read');
    assert.doesNotMatch(readCode('components/admin/kit/club/league/registrations/FriendRequestsView.tsx'), /viewSwitch|<ViewSwitch/, 'the friend requests view wears the same pill');
    assert.match(regs, /router\.push\(`\$\{base\}\?tab=\$\{id\}`/, 'each view keeps its own address');
    const teams = readCode('components/admin/kit/club/league/teams/TeamsScreen.tsx');
    assert.doesNotMatch(teams, /HubTabBar/);
    assert.match(teams, /<DivisionPicker/);
    assert.match(teams, /router\.push\(`\$\{base\}\/teams\?d=\$\{id\}`/);
  });
  it('the phone’s “In <program>” row and the season’s phone strip retired', () => {
    assert.ok(!existsSync(join(process.cwd(), 'components/admin/kit/AdminKitProgramRow.tsx')));
    assert.ok(!existsSync(join(process.cwd(), 'components/admin/kit/club/SeasonPhoneFrame.tsx')));
    assert.doesNotMatch(readCode(`${A}/AdminChrome.tsx`), /AdminKitProgramRow/);
  });
});

describe('3 · a page its tab row reaches has no title or back link of its own', () => {
  const tabPages = [
    `${A}/rep-teams/page.tsx`, `${A}/rep-teams/setup/page.tsx`, 'components/admin/kit/club/RepTeamsSetup.tsx', `${A}/rep-teams/bring-in/page.tsx`,
    `${A}/rep-teams/documents/page.tsx`, `${A}/rep-teams/past/page.tsx`, `${A}/rep-teams/shared-library/page.tsx`,
    'components/admin/kit/club/shared-library/SharedLibraryScreen.tsx',
    `${A}/rep-teams/teams/[teamId]/page.tsx`, `${A}/rep-teams/teams/[teamId]/roster/page.tsx`,
    `${A}/rep-teams/teams/[teamId]/schedule/page.tsx`, `${A}/rep-teams/teams/[teamId]/tryouts/page.tsx`,
    `${A}/rep-teams/teams/[teamId]/coaches/page.tsx`,
    `${A}/house-league/seasons/[seasonId]/page.tsx`, `${A}/house-league/seasons/[seasonId]/money/page.tsx`,
    `${A}/house-league/seasons/[seasonId]/schedule/page.tsx`, `${A}/house-league/seasons/[seasonId]/standings/page.tsx`,
    'components/admin/kit/club/league/registrations/RegistrationsScreen.tsx',
    'components/admin/kit/club/league/teams/TeamsScreen.tsx',
    'components/admin/kit/club/league/email/SeasonEmailsScreen.tsx',
  ];
  it('no AdminPageHeader and no backTo on a page that only renders inside its place', () => {
    for (const f of tabPages) {
      const code = readCode(f);
      assert.doesNotMatch(code, /<AdminPageHeader\b|backTo=/, `${f} draws its own title or back link`);
    }
  });
  it('the Organization pages the tournament side also renders switch by place (TabPageHeader)', () => {
    for (const f of ['components/admin/kit/club/MembersKit.tsx', 'components/admin/kit/club/AuditLogKit.tsx', 'components/admin/kit/club/SettingsKit.tsx',
      // The Venues tab moved under Permits & venues (Club seats Stage 1); it keeps the same header rule.
      `${A}/permits/venues/page.tsx`, `${A}/org/settings/pdf/page.tsx`]) {
      const code = readCode(f);
      assert.match(code, /<TabPageHeader\b/, f);
      assert.doesNotMatch(code, /<AdminPageHeader\b/, f);
    }
    const frame = readCode('components/admin/kit/club/PlaceFrame.tsx');
    // Outside a place frame AND not named by the header (Admin header Phase 3), it is the full header.
    assert.match(frame, /if \(!inPlace && !named\) return <AdminPageHeader \{\.\.\.props\} \/>;/, 'outside a place it is the full header');
  });
  // ⚖ Admin header Phase 3 (A8, A9; round 5): the record pages' way back moved INTO the header ("← Schedules", "← {team}",
  // "← History", "← House league's time", "← {household}"), from the address and the page's hand-off. The
  // paper's back arrow stays only where the header keeps the club's name (a refusal), through `TabPageHeader`.
  it('the record pages’ way back is the header’s; the paper keeps it only where the header names no place', () => {
    const nav = readCode('lib/admin-kit-nav.ts');
    for (const back of [
      /back: \{ href: schedules, label: 'Schedules' \}/, /back: \{ href: teamPath, label: 'Team' \}/,
      /back: \{ href: `\$\{teamPath\}\/history`, label: 'History' \}/, /back: \{ href: `\$\{seasonPath\}\/schedule\?time=1`, label: LEAGUE_TIME_WORDS\.club\.back \}/,
      /back: \{ href: `\$\{base\}\/families`, label: 'Families' \}/,
    ]) assert.match(nav, back);
    for (const f of [`${A}/rep-teams/teams/[teamId]/history/page.tsx`, `${A}/rep-teams/teams/[teamId]/history/[yearId]/page.tsx`,
      `${A}/house-league/seasons/[seasonId]/club-schedule/[scheduleId]/page.tsx`, `${A}/schedules/[scheduleId]/page.tsx`]) {
      const code = readCode(f);
      assert.match(code, /<TabPageHeader\b[\s\S]{0,400}backTo=/, `${f}: the paper's way back, for a refusal only`);
      assert.match(code, /useHandNamedPlace\(/, `${f} hands the header its record`);
    }
  });
  it('a create sits in its tab’s toolbar: Add a team at the Teams toolbar’s end, Add registration at Registrations’', () => {
    const teams = readCode(`${A}/rep-teams/page.tsx`);
    const at = teams.indexOf('<CoachListToolbar');
    const toolbar = teams.slice(at, teams.indexOf('\n        />', at));
    // Club seats Stage 5B (ask 4): the one button is a menu for the owner and admins, the window straight away for the head.
    assert.match(toolbar, /\{addTeam\('toolbar'\)\}\s*<\/>\s*\}$/, 'the last control');
    assert.doesNotMatch(readCode('components/admin/kit/club/RepTeamsFrame.tsx'), /Add a team|addTeam/);
    const regs = readCode('components/admin/kit/club/league/registrations/RegistrationsScreen.tsx');
    const bar = regs.slice(regs.search(/<div className=\{[^}]*\btb\.toolbar\b/), regs.indexOf('{searchField.row}'));
    assert.ok(bar.length > 0, 'the toolbar is found');
    assert.match(bar, /aria-label=\{REGS_WORDS\.add\}/);
    assert.ok(bar.indexOf('REGS_WORDS.add') > bar.indexOf('<ExportMenu'), 'Add registration is the last control');
  });
  it('the team’s header is “← Teams”; the season’s “← House league” with the switch in its title', () => {
    // Both ways up are in the pinned bar since Admin header bar Phase 2: `clubPlaceAt` names them, the frames hand them over.
    assert.match(readCode('lib/admin-kit-nav.ts'), /back: \{ href: `\$\{base\}\/rep-teams`, label: 'Teams' \}/);
    assert.match(readCode('components/admin/kit/club/TeamFrame.tsx'), /<PlaceFrame place=\{\{\s*\.\.\.place,/);
    assert.match(readCode('lib/admin-kit-nav.ts'), /back: !seasonAccess\.read && seasonAccess\.readMoney \? \{ href: `\$\{base\}\/accounting`, label: 'Accounting' \} : \{ href: league, label: 'House league' \}/);
    assert.match(readCode('components/admin/kit/club/SeasonFrame.tsx'), /<PlaceFrame place=\{\{\s*\.\.\.place,/);
    assert.match(readCode(`${A}/rep-teams/teams/[teamId]/page.tsx`), /usePublishTeamHead\(teamId, read \? teamHeadOf\(read\.team, read\.programYears\) : null\)/,
      'the Team page tells the header what it changed');
  });
});

describe('4 · Organization', () => {
  const linksFor = (role: string) => kitOrgLinks({
    base: BASE, role, isCanceled: false, canSeeMembers: role !== 'league_registrar',
  });
  it('Plan & billing, Tournaments and the Coaches Portal are never Organization tabs (Ask 3 A, Ask 4 B)', () => {
    for (const role of ['owner', 'admin', 'league_admin', 'league_registrar', 'treasurer']) {
      const orgLinks = linksFor(role);
      const labels = orgTabs({ base: BASE, orgLinks, showsBoard: showsOrgBoard({ role, orgLinks, isTeamWorkspace: false }) }).map(t => t.label);
      assert.ok(!labels.includes('Plan & billing') && !labels.includes('Tournaments') && !labels.includes('My Coaches Portal'), role);
    }
  });
  it('Members never lights on the Audit log, and Plan & billing’s page lights no tab', () => {
    const tabs = orgTabs({ base: BASE, orgLinks: linksFor('owner'), showsBoard: false });
    assert.equal(placeTabFor(tabs, `${BASE}/org/members/audit`), 'org/audit');
    assert.equal(placeTabFor(tabs, `${BASE}/org/members`), 'org/members');
    assert.equal(placeTabFor(tabs, `${BASE}/org/settings/pdf`), 'org/pdf');
    assert.equal(placeTabFor(tabs, `${BASE}/org/billing`), null);
  });
  it('the board is a tab for someone without Members, in Members’ place; never for the owner', () => {
    const reg = linksFor('league_registrar');
    assert.equal(showsOrgBoard({ role: 'league_registrar', orgLinks: reg, isTeamWorkspace: false }), true);
    assert.equal(orgTabs({ base: BASE, orgLinks: reg, showsBoard: true })[0].href, `${BASE}/org/board`);
    assert.equal(showsOrgBoard({ role: 'owner', orgLinks: [], isTeamWorkspace: false }), false);
    assert.equal(showsOrgBoard({ role: 'admin', orgLinks: linksFor('admin'), isTeamWorkspace: false }), false);
  });
  it('the tile hub retired: no tile array left, /org goes to the first tab', () => {
    const lib = readCode('lib/admin-kit-nav.ts');
    assert.doesNotMatch(lib, /export function orgHubDoors|ORG_HUB_DESC/);
    assert.doesNotMatch(readCode(`${A}/org/page.tsx`), /orgHubDoors|className="card|ICONS/);
  });
  it('a one-team workspace keeps its staff page as it was (the coaches portal is not 13i’s)', () => {
    // Organization is no place in a one-team workspace: the bar and the frame ask the same hook, which hands no tabs there.
    assert.match(readCode('components/admin/AdminBarPlace.tsx'), /orgTabs: isTeamWorkspace \? null : orgTabs,/);
    assert.match(readCode('lib/admin-kit-nav.ts'), /if \(pathname\.startsWith\(`\$\{base\}\/org\/`\) && orgTabs\) \{/);
    assert.match(readCode('components/admin/kit/club/OrgFrame.tsx'), /if \(place\?\.key !== 'org'\) return <>\{children\}<\/>;/);
  });
});
