/**
 * THE NAV STANDARD, HELD (Nav Consistency, owner 2026-10-17 — `docs/agents/design/NAV_STANDARD.md`).
 *
 * The standard is checked the way a table is checked against the table standard: a new nav row, sheet row, icon or tile
 * is compared with it. These are the parts a build can hold without a browser:
 *   1. every nav config row wears its idea's icon from the dictionary (N5) — one icon per idea, one idea per icon;
 *   2. no nav label starts "Back to" (N6: a door is named by where it goes);
 *   3. every More sheet ends with the one You, then Help, Send feedback, Download app, Sign out (N7);
 *   4. the tile sets and their gates (N8);
 *   5. headings are 11px in the rails and the sheet, in the sidebar's face (N1).
 */
import './_sponsorships-open-for-test.ts';
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Gauge, Medal, Globe, Trophy, ChartGantt, IdCard, CalendarClock, Calendar, DollarSign, Megaphone, UserCheck, FileCheck,
  FileText, Shield, Users2, LayoutGrid, Archive, Mail,
} from 'lucide-react';
import { OVERVIEW_ITEM, SEASON_END_ITEM, COACH_NAV_ITEMS } from '../../lib/coach-team-nav.ts';
import { TOUR_GROUPS } from '../../components/admin/admin-nav-config.ts';
import { kitTournamentGroups } from '../../components/admin/kit/kit-tournament-groups.ts';
import {
  kitPrograms, kitOrgLinks, kitCalendarLink, kitSchedulesLink, kitPermitsLink, kitCommunicationsLink, clubProgramOrder, personClubShape, clubSheetGroups, orgTabs,
  placeGroupHeading, showsOrgBoard, adminHelpHref, kitPortalDoors,
} from '../../lib/admin-kit-nav.ts';
import { adminStripWord } from '../../lib/workspace-labels.ts';
import { CLUB_BASE, CLUB_PEOPLE, clubNavFor, RUNS_BOTH, RUNS_NEITHER } from './_club-people.ts';
import { hasCapability } from '../../lib/roles.ts';
import type { OrgRole } from '../../lib/types.ts';
import { COACH_TEAM_TOOLS } from '../../lib/coach-team-tools.ts';
import { isCoachNavItemVisible } from '../../lib/coach-nav-visibility.ts';
import { resolveCoachCapabilities, STAFF_KINDS, STAFF_PRESETS, type CoachCapabilities } from '../../lib/coach-capabilities.ts';
import { clubPhoneNav, noneOrThree, tournamentSheetTiles, CLUB_BAR_KEYS, CLUB_TILE_KEYS, TOURNAMENT_TILE_KEYS } from '../../lib/nav-tiles.ts';
import { readCode } from './_source-code.ts';

const ADMIN_SHEET = 'components/admin/kit/AdminKitBottomNav.tsx';
const ADMIN_RAIL = 'components/admin/kit/AdminKitRail.tsx';
const COACH_SHEET = 'components/coaches/CoachesBottomNav.tsx';
const COACH_RAIL = 'components/coaches/CoachesSidebar.tsx';
const FREE_SHEET = 'components/coaches/CoachFreeBottomNav.tsx';
const FREE_SHELL = 'components/coaches/CoachPortalShell.tsx';

describe('N5 · the icon dictionary', () => {
  const tour = new Map(TOUR_GROUPS.flatMap(g => g.items).map(i => [i.key, i.icon]));
  it('the tournament: Dashboard a gauge, Results a medal, Public site a globe, the Tournaments list a trophy', () => {
    assert.equal(tour.get('dashboard'), Gauge);
    assert.equal(tour.get('results'), Medal);
    assert.equal(tour.get('branding'), Globe);
    assert.equal(tour.get('manage'), Trophy);
    assert.equal(tour.get('check-in'), UserCheck);
  });

  it('no two tournament rows share an icon', () => {
    const icons = [...tour.values()];
    assert.equal(new Set(icons).size, icons.length);
  });

  it('the club: Calendar, Schedules (a timeline, not Tryouts’ clipboard), Members (a card, not the portal door’s)', () => {
    const canUse = () => true;
    assert.equal(kitCalendarLink({ base: '/o/admin', canUse, isCanceled: false, tournamentTier: false })?.icon, CalendarClock);
    assert.equal(kitSchedulesLink({ base: '/o/admin', canUse, isCanceled: false, role: 'owner', planId: 'club' })?.icon, ChartGantt);
    // Permits (13c, N5): a document with a check — never Venue library's pin nor PDF settings' plain document.
    const permits = kitPermitsLink({ base: '/o/admin', readsLibrary: true, isCanceled: false, tournamentTier: false, hasVenueLibrary: true })?.icon;
    assert.equal(permits, FileCheck);
    // Communications (Club Communications Stage 1, N5 row 11): the envelope, "email to many people".
    assert.equal(kitCommunicationsLink({ base: '/o/admin', opens: true, isCanceled: false, tournamentTier: false })?.icon, Mail);
    const org = kitOrgLinks({ base: '/o/admin', role: 'owner', isCanceled: false, canSeeMembers: true });
    // The venues' pin left Organization with its tab (Club seats Stage 1): Permits & venues' Venues tab has no row icon.
    assert.ok(!org.some(l => l.key === 'org/venues'), 'the Venue library is no Organization row');
    assert.equal(org.find(l => l.key === 'org/pdf')?.icon, FileText);
    const members = kitOrgLinks({ base: '/o/admin', role: 'owner', isCanceled: false, canSeeMembers: true })
      .find(l => l.key === 'org/members');
    assert.equal(members?.icon, IdCard);
    const programs = new Map(kitPrograms({ base: '/o/admin', canUse }).map(p => [p.key, p.icon]));
    assert.equal(programs.get('tournaments'), Trophy);
    assert.equal(programs.get('public-site'), Globe);
    assert.equal(programs.get('accounting'), DollarSign);
  });

  it('the free coach’s tools: Schedule the plain calendar, Fees the dollar sign, Announcements the megaphone', () => {
    const tools = new Map(COACH_TEAM_TOOLS.map(t => [t.key, t.Icon]));
    assert.equal(tools.get('schedule'), Calendar);
    assert.equal(tools.get('fees'), DollarSign);
    assert.equal(tools.get('announcements'), Megaphone);
  });

  it('the coaches portal: Overview the grid, Season’s End an archive box, Email families an envelope', () => {
    // ⚖ The sidebar's rows are the coach nav's ONE list since navigation Phase 4 (lib/coach-team-nav.ts) — read as values; the
    // phone's More sheet derives from it, and its bar keeps its own two landing tabs.
    assert.equal(OVERVIEW_ITEM.icon, LayoutGrid);
    assert.equal(SEASON_END_ITEM.icon, Archive);
    assert.equal(COACH_NAV_ITEMS.find(i => i.href === '/announcements')?.icon, Mail);
    const sheet = readCode(COACH_SHEET);
    assert.match(sheet, /icon: LayoutGrid, label: 'Overview'/, 'the bar: Overview');
    assert.match(sheet, /key: '\/season-end',\s*icon: Archive/, "the bar: Season's End");
    assert.match(sheet, /const MORE_SECTIONS = COACH_MORE_SECTIONS;/, 'the sheet is the list, not a copy of it');
    for (const f of [COACH_RAIL, COACH_SHEET, 'lib/coach-team-nav.ts']) {
      assert.doesNotMatch(readCode(f), /LayoutDashboard|Megaphone/, `${f}: an icon the dictionary gave to another idea`);
    }
    assert.match(readCode(FREE_SHELL), /key: 'overview', label: 'Overview', icon: LayoutGrid/);
    assert.match(readCode(FREE_SHEET), /key: 'overview', sub: '', icon: LayoutGrid/);
  });

  it('the Coaches Portal door is the people icon in the admin’s sidebar and sheet (Check-in owns the check mark)', () => {
    // One list of portal doors (`kitPortalDoors`), read by the rail's foot and the sheet's You (navigation Phase 1).
    const coaches = kitPortalDoors({ base: '/o/admin', onTournaments: false, tournamentOnly: false, isCanceled: false, tournamentsDoor: false, canUse: () => true, coachDoor: { show: true, href: '/o/coaches' } });
    assert.deepEqual(coaches.map(d => [d.key, d.label, d.href, d.icon]), [['coaches-portal', 'Coaches Portal', '/o/coaches', Users2]]);
    for (const f of [ADMIN_RAIL, ADMIN_SHEET]) assert.match(readCode(f), /portalDoors\.map\(door =>[\s\S]*?<door\.icon size=\{1[47]\} aria-hidden \/>/, f);
    assert.doesNotMatch(readCode(ADMIN_SHEET), /UserCheck/);
  });
});

describe('N6 · a door is named by where it goes', () => {
  it('no nav label starts "Back to"', () => {
    for (const f of [ADMIN_RAIL, ADMIN_SHEET, COACH_RAIL, COACH_SHEET, FREE_SHEET, FREE_SHELL]) {
      assert.doesNotMatch(readCode(f), />\s*Back to|label: ['"]Back to/, f);
    }
    // ⚖ E4 (navigation Phase 1, owner 2026-11-09): inside a tournament the way back is the "Club" door — the sidebar
    // foot's and the More sheet's You — and "Club overview" is gone from both. The coach portal's door says "Club" too.
    for (const f of [ADMIN_RAIL, ADMIN_SHEET]) assert.doesNotMatch(readCode(f), /Club overview/, f);
    const inEvent = kitPortalDoors({ base: '/o/admin', onTournaments: true, tournamentOnly: false, isCanceled: false, tournamentsDoor: true, canUse: () => true, coachDoor: { show: false, href: '' } });
    assert.deepEqual(inEvent.map(d => [d.key, d.label, d.href, d.icon]), [['club', 'Club', '/o/admin', Shield]]);
    assert.match(readCode(ADMIN_SHEET), /id=\{`admin-mob-\$\{door\.key\}`\}/,'the sheet’s doors keep their ids: admin-mob-club, -tournaments, -coaches-portal');
    for (const f of [COACH_RAIL, COACH_SHEET]) {
      assert.match(readCode(f), /<Shield size=\{\d+\}( aria-hidden)? \/>\s*<span[^>]*>Club<\/span>/, f);
      assert.doesNotMatch(readCode(f), />Admin<\/span>/, `${f}: the club door is "Club", never "Admin"`);
    }
  });

  it('"Rep teams", in sentence case', () => {
    assert.equal(kitPrograms({ base: '/o/admin', canUse: () => true }).find(p => p.key === 'rep-teams')?.label, 'Rep teams');
  });

  // ⚖ The strip words (owner 2026-11-09, navigation Phase 1; replaced round 4's "Admin"): "Club" on the club's screens,
  // "Events" on a tournament's and a tournament-only organization's. The Workspaces list, Home, the account pages' way back
  // and the coaches portal keep "Admin Area". All the words live in ONE file, beside each other, so none is retyped.
  it('the admin top strip names its portal "Club" or "Events", decided from the address', () => {
    const strip = readCode('components/admin/AdminTopStrip.tsx');
    // The split strip says the portal's word; a cancelled account's unsplit strip keeps the full word, as it was.
    assert.match(strip, /\{split \? stripWord : WORKSPACE_KIND_LABEL\.organization\}/);
    // ⚖ The event's shell says "Events": its pages, and the list in a club that has an event (owner 2026-11-10, amending Part B's
    // T1); the organization's other tournament screens (Settings & access, Plan & billing) say "Club" in a club.
    // Club seats Stage 4 (ruling 13): someone the tournament wall stops keeps the club's word.
    assert.match(strip, /const stripWord = adminStripWord\(\{ onTournaments: !walled && isTournamentEventShell\(pathname, base, \{ tournamentOnly, hasEvent: !!currentTournament \}\), tournamentOnly \}\);/);
    assert.doesNotMatch(strip, /'(Admin( Area)?|Club|Events)'/, 'never typed in the strip');
    const words = readCode('lib/workspace-labels.ts');
    assert.match(words, /organization: 'Admin Area',/);
    assert.match(words, /export const ADMIN_STRIP_WORD = \{ club: 'Club', events: 'Events' \} as const;/);
    assert.doesNotMatch(words, /ADMIN_STRIP_LABEL/, 'the one "Admin" strip word is retired');
  });

  it('adminStripWord: Events on any tournament screen or a tournament-only organization, Club everywhere else', () => {
    assert.equal(adminStripWord({ onTournaments: false, tournamentOnly: false }), 'Club');
    assert.equal(adminStripWord({ onTournaments: true, tournamentOnly: false }), 'Events');
    assert.equal(adminStripWord({ onTournaments: false, tournamentOnly: true }), 'Events');
  });
});

describe('N4 + N7 · one foot, one More-sheet order', () => {
  const FOOT = 'components/coaches/MoreSheetFoot.tsx';
  const order = (code: string, marks: string[], f: string) => {
    const at = marks.map(m => code.indexOf(m));
    at.forEach((i, n) => assert.ok(i > 0, `${f}: ${marks[n]} is drawn`));
    for (let n = 1; n < at.length; n++) assert.ok(at[n] > at[n - 1], `${f}: ${marks[n - 1]} comes before ${marks[n]}`);
  };

  it('ONE foot for every sheet: Help, Send feedback, Download app, Sign out — in that order', () => {
    order(readCode(FOOT), ['`${idPrefix}-help`', '`${idPrefix}-feedback`', '`${idPrefix}-download-app`', '`${idPrefix}-logout`'], FOOT);
    // Download app only where a phone browser can install the app — the one definition of install eligibility.
    // (A hook since Staff on a phone S1-A, 2026-12-24: the staff tools' Account sheet asks the same one.)
    assert.match(readCode(FOOT), /const canInstall = useInstallEligible\(\);/);
    assert.match(readCode('lib/device.ts'), /useSyncExternalStore\(noSubscribe, isInstallEligibleBrowser, \(\) => false\)/);
    for (const f of [ADMIN_SHEET, COACH_SHEET, FREE_SHEET]) {
      assert.match(readCode(f), /<MoreSheetFoot idPrefix="(admin|coaches|free)-mob"/, `${f} wears the one foot`);
      assert.doesNotMatch(readCode(f), /-mob-logout"|-mob-feedback"|flhq:show-install/, `${f}: no foot row of its own`);
    }
  });

  // ⚖ Staff on a phone P5 (owner 2026-12-24; built S1-D, 2026-12-25): one You, one order, from one component, in every sheet.
  it('ONE You for every sheet: Account, What\'s new, Today, then the host\'s own rows', () => {
    const YOU = 'components/coaches/MoreSheetYou.tsx';
    order(readCode(YOU), ['>You</div>', '`${idPrefix}-account`', '<WhatsNewSheetRow', '<TodaySheetRow', '{children}'], YOU);
    // Account's arrow comes back to the screen the sheet was opened on.
    assert.match(readCode(YOU), /plainAccount \? '\/account' : `\/account\?back=\$\{encodeURIComponent\(here\)\}`/);
    for (const f of [ADMIN_SHEET, COACH_SHEET, FREE_SHEET]) {
      assert.match(readCode(f), /<MoreSheetYou idPrefix="(admin|coaches|free)-mob"/, `${f} wears the one You`);
      assert.doesNotMatch(readCode(f), />You<\/div>|href="\/today"|<WhatsNewSheetRow|-mob-account"/, `${f}: no You row of its own`);
    }
    // The two coach sheets already come back; the admin's waits for Club seats' Session 4B (S1-D step 2).
    for (const f of [COACH_SHEET, FREE_SHEET]) assert.doesNotMatch(readCode(f), /plainAccount/, f);
  });

  // 13i (N7): the groups are the sidebar's places, drawn from one list (Programs · Also on your plan · Club).
  // ⚖ N7 (navigation Phase 1): You = Account, What's new, Today (Home until One app R1), the other portals (Club · Tournaments · Coaches Portal),
  // Plan & billing. A tournament's sheet opens on Notifications ("Club overview" left its top).
  it('the admin sheet: Notifications, the places, You (Account, Today, Club, Tournaments, Coaches Portal, Plan & billing), then the foot', () => {
    const sheet = readCode(ADMIN_SHEET);
    order(sheet, [
      'id="admin-mob-notifications"', '{sheetGroups.map(group)}', '<MoreSheetYou', '{portalDoors.map(door =>', 'id="admin-mob-billing"', '<MoreSheetFoot',
    ], ADMIN_SHEET);
    assert.ok(sheet.indexOf('{moreOpen && (') < sheet.indexOf('id="admin-mob-notifications"'));
    assert.doesNotMatch(sheet.slice(sheet.indexOf('<span className={styles.sheetGrab}'), sheet.indexOf('{currentOrg?.id && (')), /<(?:Link|IntentPrefetchLink)\b/, 'nothing above Notifications');
  });

  it('the Premium coach sheet: Notifications, the tiles, the groups, You (Account, Today, Club, Tournaments you run, Plan & billing), then the foot', () => {
    order(readCode(COACH_SHEET), [
      'id="coaches-mob-notifications"', '<MoreSheetTiles', '<MoreSheetYou', 'id="coaches-mob-back-to-admin"', 'id="coaches-mob-tournaments"', 'id="coaches-mob-billing"', '<MoreSheetFoot',
    ], COACH_SHEET);
  });

  it('the free sheet: You, then the foot — and the install prompt only inside the portal', () => {
    order(readCode(FREE_SHEET), ['<MoreSheetYou', 'id="free-mob-scores"', '<MoreSheetFoot'], FREE_SHEET);
    const shell = readCode(FREE_SHELL);
    // Mounted after the shell's early returns (not a portal page, the focused help), never in the layout.
    assert.ok(shell.indexOf('<InstallAppPrompt') > shell.indexOf('if (!showShell) return'));
    assert.doesNotMatch(readCode('app/coaches/layout.tsx'), /InstallAppPrompt|manifest/);
    // One prompt per page: the tournament record's live schedule no longer mounts its own.
    assert.doesNotMatch(readCode('components/coaches/CoachLiveSchedule.tsx'), /<InstallAppPrompt/);
  });

  // ⚖ N4 (navigation Phase 1, E4 + E16, owner 2026-11-09): Plan & billing, a hairline, the other portals, Collapse.
  it('the admin sidebar’s foot: Plan & billing, a hairline, the portal doors; no Help, Public site, Sign out or Send feedback', () => {
    const rail = readCode(ADMIN_RAIL);
    const foot = rail.slice(rail.indexOf('<div className={styles.foot}>'), rail.indexOf('<CollapseSidebarRow'));
    order(foot, ['billingLink.href', 'styles.footSep', 'portalDoors.map'], ADMIN_RAIL);
    assert.match(foot, /billingLink && <IntentPrefetchLink/);
    assert.match(foot, /styles\.footItem/);
    assert.match(foot, /<billingLink\.icon size=\{14\}/);
    // Help was the demo sandbox's sidebar row only (it had no account menu); with the sandbox retired the sidebar has none.
    assert.doesNotMatch(foot, /helpHref|isSandbox/, 'Help is the account menu’s, never a sidebar row');
    // ⚖ + Settings & access in the event's shell of a Tournament plan (owner 2026-11-11): the hairline follows whichever rows came first.
    // + a tournament-only organization's Sponsors above it (Public tournament pages Part 3).
    assert.match(foot, /\{\(billingLink \|\| \(inEvent && \(settingsAccess \|\| tournamentSponsorsLink\)\)\) && portalDoors\.length > 0 && <div className=\{styles\.footSep\} aria-hidden \/>\}/);
    // The phone flag, with the tournament wall applied (Club seats Stage 4, ruling 13: a walled member keeps the club's doors).
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'), /const portalDoors = kitPortalDoors\(\{ base, onTournaments: tournamentBarShown, tournamentOnly, isCanceled, tournamentsDoor: order\.door, canUse, coachDoor \}\);/);
    assert.match(readCode(ADMIN_SHEET), /billingLink && <IntentPrefetchLink[\s\S]*?<billingLink\.icon size=\{17\}/);
    const hook = readCode('components/admin/kit/useAdminKitNav.ts');
    assert.match(hook, /const billingLink = kitBillingLink\(\{ orgSlug, planId: currentOrg\?\.planId, accountKind: currentOrg\?\.accountKind, role: userRole, capabilities: userCapabilities \}\)/);
    assert.doesNotMatch(rail, /Sign out|<FeedbackLauncher|signOut/);
    // NOT pinned (owner 2026-11-09): the foot is the last rows of the ONE scrolling list, a spacer resting it at the bottom.
    assert.ok(rail.indexOf('<div className={styles.railFoot}>') < rail.indexOf('</nav>'), 'the foot rides inside the scrolling nav');
    assert.ok(rail.indexOf('<div className={styles.spacer} />') < rail.indexOf('<div className={styles.railFoot}>'), 'a spacer rests the foot at the bottom');
  });

  // ⚖ The doors, case by case (N4, E4): the one rule, `kitPortalDoors`.
  it('kitPortalDoors: Club inside a club’s tournament, Tournaments at a club that hosts one, the Coaches Portal last; never for a cancelled or tournament-only org', () => {
    const coach = { show: true, href: '/o/coaches' };
    const doors = (o: Partial<Parameters<typeof kitPortalDoors>[0]>) => kitPortalDoors({
      base: '/o/admin', onTournaments: false, tournamentOnly: false, isCanceled: false, tournamentsDoor: true, canUse: () => true,
      coachDoor: { show: false, href: '' }, ...o,
    }).map(d => d.key);
    assert.deepEqual(doors({}), ['tournaments'], 'at the club, hosted or not (owner 2026-11-11)');
    assert.deepEqual(doors({ coachDoor: coach }), ['tournaments', 'coaches-portal'], 'one order');
    assert.deepEqual(doors({ onTournaments: true, coachDoor: coach }), ['club', 'coaches-portal'], 'inside the event: never a Tournaments door');
    assert.deepEqual(doors({ tournamentsDoor: false }), [], 'the director (whose row it is)');
    assert.deepEqual(doors({ canUse: c => c !== 'module_tournaments' }), [], 'only for someone who can open it');
    assert.deepEqual(doors({ tournamentOnly: true, onTournaments: true, coachDoor: coach }), ['coaches-portal'], 'a tournament-only org has no club');
    assert.deepEqual(doors({ isCanceled: true, onTournaments: true }), [], 'a cancelled club');
    assert.deepEqual(doors({ isCanceled: true }), []);
  });

  // ⚖ The Overview keeps its Tournaments card: the rulings moved Tournaments out of the sidebar and the phone only.
  it('the Overview’s program cards list what the club runs; the sidebar and the phone read the list less the door', () => {
    const hook = readCode('components/admin/kit/useAdminKitNav.ts');
    // The rows also open Public site for a News and Photos holder (Club Website Stage 3, 3E): the one widening, said once.
    assert.match(hook, /const rowOpens = \(capability: Capability\) => canUse\(capability\) \|\| \(capability === 'module_public_site' && opensSitePhotos\);/);
    assert.match(hook, /const programs = kitPrograms\(\{ base, canUse: rowOpens, order: runOrder\.lead \}\);/);
    assert.match(hook, /const navPrograms = kitPrograms\(\{ base, canUse: rowOpens, order: order\.lead \}\);/);
    assert.match(hook, /clubPlaceGroups<KitLink>\(\{ \.\.\.placeSet, programs: navPrograms, alsoOnPlan \}\)/, 'the sidebar’s places');
    // Club seats Stage 1 (ask 13): the Overview's map reads `programs` (Tournaments kept) through the same call.
    assert.match(hook, /clubPlaceGroups<KitLink>\(\{ \.\.\.placeSet, programs, alsoOnPlan: \[\] \}\)/, 'the Overview’s map');
    assert.match(readCode(ADMIN_SHEET), /programs: navPrograms, alsoOnPlan,/, 'the phone’s fill');
    // A cancelled club has no phone bar (admin-cancelled-one-page-guard), so the bar holds no branch for one (S1-D, 2026-12-25).
    assert.doesNotMatch(readCode(ADMIN_SHEET), /isCanceled/);
    assert.match(readCode('components/admin/kit/club/ClubHubKit.tsx'), /const \{ base, programs, alsoOnPlan, quietTournaments, permitsLink, schedulesLink, overviewGroups, placeCount \} = useAdminKitNav\(\);/, 'the hub’s map and its quiet Tournaments line');
  });

  // ⚖ ONE HELP DOOR PER SCREEN (E16, owner 2026-11-09): on a desktop the account menu's row, on a phone the More sheet's
  // foot — never two at once, never none. (The demo sandbox, which had no account menu and kept Help in the sidebar, is retired.)
  it('Help: the admin and Premium coach account menus opt in, desktop only; the sidebars carry none', () => {
    const menu = readCode('components/shared/AccountMenu.tsx');
    assert.match(menu, /\{helpHref && !inSheet && \(/, 'never in the phone’s Account sheet');
    assert.ok(menu.indexOf('{helpHref && !inSheet && (') > menu.indexOf('What’s new'), 'under What’s new');
    assert.match(menu, /<HelpCircle size=\{15\} aria-hidden \/>/);
    const admin = readCode('components/admin/AdminTopStrip.tsx');
    assert.match(admin, /<AccountMenu[\s\S]*?helpHref=\{!suspended && currentOrg\?\.slug \? adminHelpHref\(pathname, base\) : undefined\}/, 'never on a cancelled account’s one page (its help bounces to billing)');
    const coach = readCode('components/coaches/CoachTopStrip.tsx');
    assert.match(coach, /<AccountMenu[\s\S]*?helpHref=\{!wall && !free && currentOrg\?\.slug \? `\/\$\{currentOrg\.slug\}\/coaches\/help` : undefined\}/);
    for (const f of ['app/platform-admin/PlatformShell.tsx', 'components/public/ClubBar.tsx', 'components/public/TournamentBand.tsx', 'components/consumer/ConsumerNav.tsx', 'components/Navbar.tsx']) {
      assert.doesNotMatch(readCode(f), /helpHref/, `${f}: no Help in a public, family, marketing or support-console menu`);
    }
    assert.equal((readCode(COACH_RAIL).match(/>Help<\/span>/g) ?? []).length, 0, 'the coach sidebar carries no Help row');
    assert.equal((readCode(ADMIN_RAIL).match(/>Help<\/span>/g) ?? []).length, 0, 'the admin sidebar carries no Help row');
    // The phone keeps Help at the sheet's foot, one answer for where you are.
    assert.match(readCode(ADMIN_SHEET), /<MoreSheetFoot idPrefix="admin-mob" helpHref=\{helpHref\}/);
    assert.equal(adminHelpHref('/o/admin/tournaments/divisions', '/o/admin'), '/o/admin/help/tournaments');
    assert.equal(adminHelpHref('/o/admin/rep-teams/x', '/o/admin'), '/o/admin/help/rep-teams');
    assert.equal(adminHelpHref('/o/admin/org/billing', '/o/admin'), '/o/admin/help/org');
    assert.equal(adminHelpHref('/o/admin/calendar', '/o/admin'), '/o/admin/help');
  });

  // ⚖ Ask 9 = A (Club Tier Stage 13a, owner 2026-11-06): the header's "View site" pill is on every screen the sidebar and the
  // phone bar are (a cancelled club, which has no pill, has neither nav), so the foot door and the More sheet's door of the
  // same name were the same place twice (F-NAV-5). Neither nav draws a live-site door; the pill names the club case.
  it('Ask 9: no "Public site" foot door or More-sheet door; the admin pill reads "View site" on club AND tournament screens (a draft keeps "Preview site")', () => {
    const rail = readCode(ADMIN_RAIL);
    const foot = rail.slice(rail.indexOf('<div className={styles.foot}>'), rail.indexOf('<CollapseSidebarRow'));
    assert.doesNotMatch(foot, /Public site<\/span>/);
    const sheet = readCode(ADMIN_SHEET);
    assert.doesNotMatch(sheet, /admin-mob-view-site|useAdminFlip|siteInNav/);
    assert.doesNotMatch(readCode('components/admin/kit/useAdminKitNav.ts'), /siteInNav/);
    const flip = readCode('lib/use-admin-flip.ts');
    assert.match(flip, /label: 'View site' \}/);
    assert.doesNotMatch(flip, /onTournamentScreen \? 'Public site'/);
    // A live event's twin is renamed in the admin shell only; a draft keeps "Preview site".
    assert.match(flip, /resolution\.target\.label === 'Public site'[\s\S]*?label: 'View site'/);
    assert.match(flip, /const toPublic = viewSiteWord\(resolveFlip\(/);
    // flip-twins' own words are untouched (the coach / scorekeeper doors still read them).
    assert.match(readCode('lib/flip-twins.ts'), /return ctx\.isDraft \? 'Preview site' : 'Public site';/);
  });

  it('the club bar\'s staff door is the bare icon at every width, like the tournament band\'s (owner 2026-12-23, reversing Ask 9 = A)', () => {
    // Ask 9 (2026-11-06) had the word ("Admin") at a desk. The owner asked for the same bare building icon as the tournament
    // pages "for consistency"; the icon still names its destination on hover and to a screen reader.
    const bar = readCode('components/public/ClubBar.tsx');
    assert.match(bar, /\{door && <FlipPill resolution=\{door\} variant="inline" compact className=/, 'mounted compact: the icon alone, at every width');
    const css = readCode('components/shared/FlipPill.module.css');
    // The pill's own narrow rule hides the word and draws the 44 px icon door, the club look included.
    assert.match(css, /@media \(max-width: 900px\) \{\s*\.inline \.labelText \{ display: none; \}\s*\.inline \.pill,\s*\.clubLook \.pill \{/);
  });

  it('a phone sheet shows Sign out and Send feedback, and no sheet carries a demo-sandbox gate any more', () => {
    const code = readCode(FOOT);
    for (const id of ['`${idPrefix}-feedback`', '`${idPrefix}-logout`']) {
      assert.ok(code.indexOf(id) > 0, `${id} is on the sheet`);
    }
    assert.doesNotMatch(code, /inSandbox|isSandbox/);
  });

  it('Account and Today are plain rows under You on both sheets, and Download app asks only for an installable browser', () => {
    // Where the rows stand is the one You's test (N7, above); here, that nothing gates them.
    for (const f of [ADMIN_SHEET, COACH_SHEET, 'components/coaches/MoreSheetYou.tsx']) {
      assert.doesNotMatch(readCode(f), /inSandbox|isSandbox/, `${f}: no sandbox gate left`);
    }
    assert.match(readCode('components/coaches/MoreSheetFoot.tsx'), /\{canInstall && \(/);
  });

  it('a tournament’s nav has no Accounting row: the club’s book is not an event page (owner 2026-10-30)', () => {
    const groups = kitTournamentGroups({ status: 'active', role: 'owner', planId: 'club' });
    assert.ok(!groups.some(g => g.items.some(i => i.key === 'accounting')));
    assert.doesNotMatch(readCode(ADMIN_RAIL), /label="Accounting"/, 'no lone Accounting row after the groups');
  });
});

describe('N8 · the tiles', () => {
  const t = (key: string) => ({ key, label: key, href: `/${key}` });
  it('the sets, in order', () => {
    assert.deepEqual([...CLUB_BAR_KEYS], ['calendar', 'rep-teams', 'accounting']);
    assert.deepEqual([...CLUB_TILE_KEYS], ['schedules', 'house-league', 'families']);
    assert.deepEqual([...TOURNAMENT_TILE_KEYS], ['check-in', 'staff-kit', 'registrations']);
  });

  // The club as the frame reads it: the programs it runs and this person can open, in the sidebar's order.
  const clubNav = (shape: { runsHouseLeague: boolean; hostsTournaments: boolean }, can: (c: string) => boolean, schedules = true) => {
    const order = clubProgramOrder(shape);
    return clubPhoneNav({
      calendar: t('calendar'),
      schedules: schedules ? t('schedules') : null,
      programs: kitPrograms({ base: '/o/admin', canUse: can, order: order.lead }),
      alsoOnPlan: kitPrograms({ base: '/o/admin', canUse: can, order: order.also }),
    });
  };
  const keys = (doors: { key: string }[] | null) => doors?.map(d => d.key) ?? null;
  const club = () => true; // a Club plan's owner: every program

  it('one bar for every club: Overview · Calendar · Rep teams · Accounting · More, tiles Schedules · House league · Families', () => {
    const n = clubNav({ runsHouseLeague: true, hostsTournaments: true }, club);
    assert.deepEqual(keys(n.tabs), ['calendar', 'rep-teams', 'accounting']);
    assert.deepEqual(keys(n.tiles), ['schedules', 'house-league', 'families']);
    assert.deepEqual(keys(n.morePrograms), ['public-site', 'tournaments'], 'what the bar and the tiles took never lists twice');
  });

  it('House league is a tile only once the club runs it; its slot is filled from Programs', () => {
    const n = clubNav({ runsHouseLeague: false, hostsTournaments: true }, club);
    assert.deepEqual(keys(n.tabs), ['calendar', 'rep-teams', 'accounting']);
    assert.deepEqual(keys(n.tiles), ['schedules', 'families', 'public-site']);
    assert.deepEqual(keys(n.morePrograms), ['tournaments', 'house-league'], 'the unrun program stays a quiet row, last');
  });

  it('a door this plan cannot open is filled by the next program the club runs (League Plus: no Rep teams, Accounting, Schedules)', () => {
    const league = (c: string) => !['module_rep_teams', 'module_accounting'].includes(c);
    const n = clubNav({ runsHouseLeague: true, hostsTournaments: true }, league, false);
    assert.deepEqual(keys(n.tabs), ['calendar', 'house-league', 'families']);
    assert.equal(n.tiles, null, 'two doors left (Public site, Tournaments): none, or three — they stay rows');
    assert.deepEqual(keys(n.morePrograms), ['public-site', 'tournaments']);
  });

  it('without three for the tiles, there are none (Schedules stays a row of Where & when in More)', () => {
    const fewer = (c: string) => ['module_rep_teams', 'module_accounting'].includes(c);
    const n = clubNav({ runsHouseLeague: false, hostsTournaments: false }, fewer);
    assert.deepEqual(keys(n.tabs), ['calendar', 'rep-teams', 'accounting']);
    assert.equal(n.tiles, null);
    assert.equal('schedulesRow' in n, false, 'no lone Schedules row (Club seats Stage 1)');
  });

  // ⚖ Ask 8 = A (Club Tier Stage 13a, the one exception to N10): a person whose ONLY program is house league sees it lead
  // before the club has a season. The table is role × season state on a Club plan (every program carried), through the
  // same two calls the hook makes (`personClubShape` → `clubProgramOrder`).
  // The person's nav through the hook's own calls (`_club-people.ts`, the 13i guards' fixture too).
  const personNav = (shape: { runsHouseLeague: boolean; hostsTournaments: boolean }, role: OrgRole, extra: Record<string, boolean> | null = null) => {
    const n = clubNavFor(role, shape, extra);
    return { lead: n.programs.map(p => p.key), also: n.alsoOnPlan.map(p => p.key), bar: keys(n.phone.tabs) };
  };
  const noSeason = { runsHouseLeague: false, hostsTournaments: false };
  const running = { runsHouseLeague: true, hostsTournaments: false };

  it('Ask 8: the league admin and the registrar, no season yet → House league leads the rail and takes the bar’s third slot', () => {
    for (const role of ['league_admin', 'league_registrar'] as const) {
      const n = personNav(noSeason, role);
      assert.deepEqual(n.lead, ['house-league'], role);
      assert.deepEqual(n.also, [], `${role}: not "Also on your plan"`);
      assert.deepEqual(n.bar, ['calendar', 'house-league'], `${role}: Overview · Calendar · House league · More`);
      assert.deepEqual(personNav(running, role).lead, ['house-league'], `${role}, season running: unchanged`);
    }
  });

  it('Ask 8: the owner, an admin and the treasurer with no season → unchanged (N10 as written)', () => {
    for (const role of ['owner', 'admin'] as const) {
      const n = personNav(noSeason, role);
      assert.ok(!n.lead.includes('house-league') && n.also.includes('house-league'), `${role}: House league stays a quiet row`);
      assert.deepEqual(n.bar, ['calendar', 'rep-teams', 'accounting'], role);
    }
    const treasurer = personNav(noSeason, 'treasurer');
    assert.deepEqual(treasurer.lead, ['accounting']);
    assert.ok(!treasurer.also.includes('house-league'), 'the treasurer cannot open house league at all');
  });

  it('Ask 8 is decided by what the person OPENS, never the role’s name', () => {
    // A league admin who was also given Accounting opens two programs: N10 as written.
    const both = personNav(noSeason, 'league_admin', { module_accounting: true });
    assert.deepEqual(both.lead, ['accounting']);
    assert.deepEqual(both.also, ['house-league']);
    // The club's own shape is never rewritten: the Members role guide reads it as a fact about the org.
    assert.deepEqual(personClubShape(noSeason, c => hasCapability('owner', null, c)), noSeason);
    const hook = readCode('components/admin/kit/useAdminKitNav.ts');
    assert.match(hook, /const runOrder = clubProgramOrder\(personClubShape\(club\.shape, canUse\)\);\s*const order = clubTournamentsDoor\(runOrder, personOnlyProgram\(canUse\) === 'tournaments'\);/, 'one place, the hook every surface shares');
    // Club seats Stage 3 (3B): the role guide no longer reads the club's shape at all — its columns are the invite choices the
    // org hands out, and the house league ones are offered whenever the plan carries house league — so no person's shape can leak in.
    assert.match(readCode('components/admin/kit/club/MembersKit.tsx'), /<RoleGuide\s+org=\{currentOrg\}\s+choices=\{choices\}\s+\/>/);
  });

  it('the tournament: game day only, and only with all three rows (none on a plan without Check-in or Staff kit)', () => {
    const ops = ['dashboard', 'registrations', 'check-in', 'staff-kit'].map(t);
    assert.deepEqual(tournamentSheetTiles('gameday', ops)?.map(x => x.key), [...TOURNAMENT_TILE_KEYS]);
    for (const phase of ['draft', 'open', 'completed', 'archived'] as const) assert.equal(tournamentSheetTiles(phase, ops), null, phase);
    assert.equal(tournamentSheetTiles('gameday', ops.filter(o => o.key !== 'staff-kit')), null);
    // From the real groups: an invite-only event (the free tournament tier) has no Check-in or Staff kit, so no tiles.
    const free = kitTournamentGroups({ status: 'active', role: 'owner', planId: 'tournament' })
      .find(g => g.key === 'operations')!.items.map(i => t(i.key));
    assert.equal(tournamentSheetTiles('gameday', free), null);
  });

  // ⚖ The Premium coach's sheet (owner 2026-12-25, Staff on a phone S1-D): an assistant coach saw Lineups alone, a team manager and a
  // treasurer Money alone.
  it('the Premium coach: none, or three — on each kind of staff\'s starting access, and what is no tile keeps its row', () => {
    const tilesFor = (caps: CoachCapabilities) => noneOrThree(['Lineups', 'Skills & goals', 'Money'].filter(l => isCoachNavItemVisible(caps, l)));
    assert.deepEqual(tilesFor(resolveCoachCapabilities('head_coach', null)), ['Lineups', 'Skills & goals', 'Money']);
    for (const kind of STAFF_KINDS) assert.equal(tilesFor(resolveCoachCapabilities('assistant_coach', STAFF_PRESETS[kind])), null, kind);
    const sheet = readCode(COACH_SHEET);
    assert.match(sheet, /const hotTiles = noneOrThree\(HOT_KEYS/, 'the admin sheets\' rule, not a second copy');
    assert.match(sheet, /const tiled = new Set\(hotTiles\.map\(i => i\.key\)\);/);
    assert.match(sheet, /!tiled\.has\(i\.key\)/, 'only a page that IS a tile leaves its group');
    assert.doesNotMatch(sheet, /!HOT_KEYS\.includes/);
  });

  it('the sheet draws the one rule; the tournament tiles stay listed in Operations', () => {
    const sheet = readCode(ADMIN_SHEET);
    // A helper the tabs call while they are built must be declared above them: a later `const` crashed every club page
    // (temporal dead zone — the typecheck cannot see it inside a callback; the design pass caught it, 2026-10-17).
    assert.ok(sheet.indexOf('const programCount') > 0 && sheet.indexOf('const programCount') < sheet.indexOf('const tabs: Tab[]'));
    assert.match(sheet, /clubPhoneNav(<\w+>)?\(/);
    assert.match(sheet, /\.\.\.club\.tabs\.map\(/, 'the bar\'s slots are the rule\'s, not the first three programs');
    assert.doesNotMatch(sheet, /programs\.slice\(0, 3\)/);
    assert.doesNotMatch(sheet, /primaryKeys\.has\(i\.key\) \|\| .*tourTiles/, 'the tournament tiles are not filtered out of Operations');
  });
});

describe('N1 · one heading', () => {
  it('11px capitals in the admin rail, the coach rail and every More sheet; the sheet in the sidebar’s face', () => {
    const block = (css: string, sel: string) => css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)));
    const kit = readCode('components/admin/kit/AdminKitFrame.module.css');
    for (const sel of ['.label', '.groupHeader', '.subLabel']) assert.match(block(kit, sel), /font-size: var\(--type-label\)/, sel);
    assert.match(block(readCode('app/[orgSlug]/coaches/coaches.module.css'), '.sidebarGroupHeader'), /font-size: var\(--type-label\)/);
    const sheet = block(readCode('components/coaches/CoachesBottomNav.module.css'), '.dropSectionLabel');
    assert.match(sheet, /font-size: var\(--type-label\)/);
    assert.doesNotMatch(sheet, /font-family/);
  });
});

describe('N9 · one row style', () => {
  it('the free sidebar draws the paid sidebar’s row: 14px, full width, no pill, the olive tint with no bar; 14px icons', () => {
    const css = readCode('components/coaches/CoachPortalShell.module.css');
    const block = (sel: string) => css.slice(css.indexOf(`\n${sel} {`), css.indexOf('}', css.indexOf(`\n${sel} {`)));
    const row = block('.railLink');
    assert.match(row, /font-size: var\(--type-body\)/);
    assert.match(row, /padding: 0\.5rem 1\.25rem/);
    assert.doesNotMatch(row, /border-radius|font-family|font-weight/);
    assert.match(block('.railLinkActive'), /background: rgba\(var\(--blueprint-blue-rgb\), 0\.1\)[\s\S]*font-weight: 600/);
    // The bar on the page you're on lives in the folded strip only (it keeps its own look).
    const stripAt = css.indexOf(":global(html[data-sidebar='strip']) .shell");
    assert.ok(stripAt > 0);
    assert.doesNotMatch(css.slice(0, stripAt), /\.railLinkActive::before/);
    assert.doesNotMatch(readCode(FREE_SHELL).slice(readCode(FREE_SHELL).indexOf('<nav className={styles.railNav}')), /size=\{17\}/);
  });
});

/**
 * ⚖ CLUB TIER STAGE 13i (owner 2026-11-06: Asks 1–3 and 5–9 = A, Ask 4 = B): places in the sidebar, pages on the page.
 * N2, N3, N4, N7 and N11 as rewritten that day, and the phone parity the build owes (B7): for each of the five people the
 * sidebar's places = the bar's tabs + the tiles + the sheet's rows, nothing twice, nothing missing — and the bar and the
 * tiles are IDENTICAL to before 13i (the snapshot below was taken from the pre-Session-B code, 2026-11-06).
 */
describe('13i · places in the sidebar, pages on the page', () => {
  const rail = readCode(ADMIN_RAIL);
  const clubBody = rail.slice(rail.indexOf('export default function AdminKitRail('), rail.indexOf('function TournamentRail('));
  const tourBody = rail.slice(rail.indexOf('function TournamentRail('));

  it('N2 (2026-11-09): no club heading folds; every group with a row wears its heading, and a group with none draws nothing', () => {
    assert.doesNotMatch(clubBody, /groupHeader|aria-expanded|toggleGroup/, 'a club heading folds');
    assert.match(clubBody, /const heading = placeGroupHeading\(group\);/);
    assert.match(clubBody, /\{heading && <div className=\{styles\.label\}>\{heading\}<\/div>\}/, 'no blank heading line');
    assert.doesNotMatch(clubBody, /u00a0/, 'no empty heading space over a lone row');
    // ⚖ E14 (navigation Phase 2 Part A, owner 2026-11-09): the tournament's groups no longer fold either — labels, as the club's.
    assert.doesNotMatch(tourBody, /groupHeader|aria-expanded|toggleGroup/, 'a tournament heading folds');
    assert.match(tourBody, /<div className=\{styles\.label\}>\{g\.label\}<\/div>/);
  });

  // ⚖ N3 as rewritten in navigation Phase 2 Part A (E14): a sidebar chevron only ever means "switch" — the event cell's.
  it('N3: no chevron in the club body or the tournament groups; the only one is the event cell’s switch chevron', () => {
    assert.doesNotMatch(clubBody, /<ChevronRight|styles\.chevron|opensPages/);
    assert.doesNotMatch(tourBody, /<ChevronRight|<ChevronDown|styles\.chevron/);
    assert.match(rail, /<ChevronDown size=\{16\} aria-hidden className=\{`\$\{styles\.eventChevron\} \$\{strip\.fullOnly\}`\} \/>/);
  });

  it('N4 (navigation Phase 1): Plan & billing first (its plan-payment pill on it), the hairline, the portal doors, then Collapse', () => {
    const foot = rail.slice(rail.indexOf('<div className={styles.foot}>'), rail.indexOf('<SidebarStripTip'));
    const at = ['billingLink.href', 'billingAlert && <WaitingCount', 'styles.footSep', 'portalDoors.map', '<CollapseSidebarRow'].map(m => foot.indexOf(m));
    at.forEach((i, n) => assert.ok(i > 0 && (n === 0 || i > at[n - 1]), `foot order at ${n}`));
  });

  it('N7: the club sheet lists the sidebar’s places once — Organization one row — and You keeps Plan & billing', () => {
    const sheet = readCode(ADMIN_SHEET);
    assert.match(sheet, /const sheetGroups: SheetGroup\[\] = clubSheetGroups\(placeGroups, club\)\.map\(g => \(\{ \.\.\.g, heading: placeGroupHeading\(g\) \}\)\);/);
    assert.match(sheet, /\{sheetGroups\.map\(group\)\}/);
    assert.doesNotMatch(sheet, /orgPageLink|\.\.\.orgLinks|group\('Organization'/, 'Organization’s pages are sheet rows again');
    const you = sheet.slice(sheet.indexOf('<MoreSheetYou'), sheet.indexOf('<MoreSheetFoot'));
    assert.match(you, /id="admin-mob-billing"[\s\S]*billingAlert && <span className=\{`\$\{styles\.dropCount\} \$\{billingTone\}`\}/, 'Plan & billing and its plan-payment pill left You');
  });

  it('N11: every place’s tab row is the shared HubTabBar, through one frame; Organization’s tabs never include Plan & billing', () => {
    // Since Admin header bar Phase 2 the one row is drawn by the pinned bar, every place's frame handing it over.
    assert.match(readCode('components/admin/AdminEventHeader.tsx'), /import HubTabBar from '@\/components\/shared\/HubTabBar';/);
    for (const f of ['RepTeamsFrame', 'TeamFrame', 'SeasonFrame', 'OrgFrame', 'money/AccountingFrame', 'families/FamiliesFrame']) {
      assert.match(readCode(`components/admin/kit/club/${f}.tsx`), /<PlaceFrame\b/, f);
    }
    for (const [, role] of CLUB_PEOPLE) {
      const { orgLinks } = clubNavFor(role, RUNS_BOTH);
      const tabs = orgTabs({ base: CLUB_BASE, orgLinks, showsBoard: showsOrgBoard({ role, orgLinks, isTeamWorkspace: false }) });
      assert.ok(!tabs.some(t => t.href.includes('/org/billing')), `${role}: Plan & billing is an Organization tab`);
    }
  });

  // The snapshot: each person's bar (after Overview) and tiles, read from the code BEFORE Session B changed anything.
  const BEFORE: Record<string, { bar: string[]; tiles: string[] | null }> = {
    'both owner': { bar: ['calendar', 'rep-teams', 'accounting'], tiles: ['schedules', 'house-league', 'families'] },
    'both admin': { bar: ['calendar', 'rep-teams', 'accounting'], tiles: ['schedules', 'house-league', 'public-site'] },
    'both league admin': { bar: ['calendar', 'house-league'], tiles: null },
    'both registrar': { bar: ['calendar', 'house-league'], tiles: null },
    'both treasurer': { bar: ['accounting'], tiles: null },
    'neither owner': { bar: ['calendar', 'rep-teams', 'accounting'], tiles: ['schedules', 'families', 'public-site'] },
    'neither admin': { bar: ['calendar', 'rep-teams', 'accounting'], tiles: null },
    'neither league admin': { bar: ['calendar', 'house-league'], tiles: null },
    'neither registrar': { bar: ['calendar', 'house-league'], tiles: null },
    'neither treasurer': { bar: ['accounting'], tiles: null },
  };

  it('the phone parity: the sidebar’s places = the bar + the tiles + the sheet, nothing twice, nothing missing; the bar and tiles as before 13i', () => {
    for (const [shapeName, shape] of [['both', RUNS_BOTH], ['neither', RUNS_NEITHER]] as const) {
      for (const [name, role] of CLUB_PEOPLE) {
        const who = `${shapeName} ${name}`;
        const n = clubNavFor(role, shape);
        const bar = n.phone.tabs.map(d => d.key);
        const tiles = n.phone.tiles?.map(d => d.key) ?? null;
        assert.deepEqual({ bar, tiles }, BEFORE[who], `${who}: the bar or the tiles moved`);
        // Club seats Stage 1 (ask 11): Schedules (when it is no tile) and Permits & venues are rows of Where & when; the lone
        // row above the groups ended.
        const sheet = clubSheetGroups(n.groups, n.phone).flatMap(g => g.places.map(p => p.key));
        const phone = ['overview', ...bar, ...(tiles ?? []), ...sheet];
        assert.equal(new Set(phone).size, phone.length, `${who}: a place is reached twice on a phone (${phone.join(', ')})`);
        assert.deepEqual([...phone].sort(), [...n.sidebarRows].sort(), `${who}: the phone and the sidebar reach different places`);
      }
    }
  });

  // ⚖ Navigation Phase 1 (E4): Tournaments left the sheet's Programs group for a door in You, so the owner's place rows are
  // Club's two; the count is unchanged (a place row became a You row).
  // Club Communications Stage 1 (ask 6): Communications is the first row under Club, never a bar tab or a tile — 15 entries.
  // ⚖ Board Ready Stage 6 (ask 12): Sponsorships joins the Club group — a sheet row, never a bar tab — so 15 → 16.
  // ⚖ Board Ready Stage 5: once Events is open (pinned open for this file) it is a Programs row in the sheet, so 16 → 17.
  // ⚖ Club seats Stage 1 (asks 1, 2 and 11): the five headings, and Permits & venues inside Where & when. Its lone row was
  // always on the sheet but was never counted here; counted now, 18.
  it('the owner’s sheet: Where & when holds Permits & venues; Programs Events; Get the word out three; Club office Organization — 18 entries', () => {
    const n = clubNavFor('owner', RUNS_BOTH);
    const groups = clubSheetGroups(n.groups, n.phone);
    assert.deepEqual(groups.map(g => [placeGroupHeading(g), g.places.map(p => p.key)]), [
      ['Where & when', ['permits']],
      ['Programs', ['events']],
      ['Get the word out', ['public-site', 'club-emails', 'sponsorships']],
      ['Club office', ['org']],
    ], 'Calendar is a bar tab, Schedules and Families tiles, Accounting a bar tab: each reached once');
    assert.equal(n.tournamentsDoor, true);
    // Notifications 1 + tiles 3 + place rows 6 + You (Account, Today, Tournaments, Plan & billing) 4 + the foot (Help, Send
    // feedback, Download app, Sign out) 4 = 18.
    assert.equal(1 + n.phone.tiles!.length + groups.flatMap(g => g.places).length + 4 + 4, 18);
  });

  // ⚖ Club Communications Stage 1 (drawing tab 4): Communications for every seat with somebody to write to: a family, coach or
  // board choice (Session 3 — the treasurer's one choice is the board). ⚖ Club seats Stage 1 (asks 1 and 2): it sits in Get
  // the word out, after Public site, with Sponsorships after it.
  it('Communications sits in Get the word out after Public site, per seat (Club seats Stage 1)', () => {
    const word = (role: OrgRole) => clubNavFor(role, RUNS_BOTH).groups.find(g => g.key === 'word')?.places.map(p => p.key);
    // Board Ready Stage 6: Sponsorships after Communications for the owner, admins and the treasurer (their default).
    assert.deepEqual(word('owner'), ['public-site', 'club-emails', 'sponsorships']);
    assert.deepEqual(word('admin'), ['public-site', 'club-emails', 'sponsorships']);
    assert.deepEqual(word('league_admin'), ['club-emails']);
    assert.deepEqual(word('league_registrar'), ['club-emails']);
    assert.deepEqual(word('treasurer'), ['club-emails', 'sponsorships'], 'the treasurer: the place, with its one button, Email the board');
    assert.equal(clubNavFor('league_registrar', RUNS_BOTH, { module_sponsorships: true }).sponsorships?.key, 'sponsorships', 'a registrar the club turned it on for');
    assert.equal(clubNavFor('admin', RUNS_BOTH, { module_sponsorships: false }).sponsorships, null, 'turned off: no row');
    assert.equal(clubNavFor('admin', RUNS_BOTH, { module_communications: false }).communications, null, 'the switch off: no row');
  });
});
