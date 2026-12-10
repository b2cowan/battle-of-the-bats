/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * **A TEAM LIST DOES NOT SORT ITSELF** (Team Structure Stage 3b, ruling ag; plan
 * docs/projects/archive/TEAM_STRUCTURE_PLAN.md §7 and the Stage 3b record).
 *
 * There is ONE order for a club's teams — level, then age group youngest first, then label, then the
 * name with its numbers in order — and it lives in `lib/team-order.ts` (`orderTeams`, `bandTeams`),
 * fed by the server's `readTeamPlaces`. Before it, every list sorted on its own: by name in text order
 * ("U17" before "U9"), by a hand-made level band with its own "no group" word, or by a numeric compare
 * that put "Select U11" before "AAA U9". This scan fails when a list does that again.
 *
 * THE RULES (a source scan of app/[orgSlug] — the club's screens AND its public pages — app/api/admin, components/admin,
 * components/public and lib; Team Structure Stage 4 added the public pages and components/public):
 *   1. `repTeamsByName` — the rep_teams table read in name order (`.from('rep_teams') … .order('name')`).
 *   2. `teamNameSort`  — a sort over a team's name (`teamName.localeCompare`, `team.name.localeCompare`).
 *   3. `numericSort`   — a numeric name compare in a file that reads rep teams.
 *   4. `handBand`      — teams keyed by their level with a made-up key for "no level".
 *
 * Each rule's matches must EQUAL its exceptions list: a new match fails (a list sorting itself), and so
 * does a stale entry (a list that moved onto the one order and must leave the list in the same commit).
 *
 * The exceptions are classed:
 *   - `worklist`   — RULED to keep its own order (by date, state or amount): Gaps, the money worklists,
 *                    Coming due, Reminders, Payees, year-close, Payment requests.
 *   - `people`     — a list of people, not teams (Assistant coaches; Bring in a coach's team; one child's own seasons).
 *   - `notAList`   — the match is not a list of teams a person reads (venues, a sitemap, an engine key, the schedule
 *                    builder's input order, schedule names).
 *   - `outOfScope` — a signed-in family's own view, the coaches portal, house league, standings. (The public pages
 *                    moved onto the one order in Stage 4 and left this class.)
 *   - `baseRead`   — `getRepTeams` keeps `.order('name')` as a stable base; lists stop relying on it.
 * Session 2 (2026-12-07) moved every `session2` entry onto the one order; the class is gone.
 *
 * ⚠ SCOPE LIMITS: this is a regex scan. It does not see a sort written another way (`.sort()` on a bare
 * array of names, a `localeCompare` on a renamed field). The pins at the bottom hold the converted
 * screens to the one order directly.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pickAgeChoice } from '../../lib/team-order.ts';

/** `app/[orgSlug]` holds the club's screens (`admin`) and its public pages; `components/public` the public site's pieces. */
const ROOTS = ['app/[orgSlug]', 'app/api/admin', 'components/admin', 'components/public', 'lib'];
/** The order's own modules are where sorting a team list is SUPPOSED to happen. */
const OWN = new Set(['lib/team-order.ts', 'lib/team-order-server.ts']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name) ? [p] : [];
  });
}
const FILES = ROOTS.flatMap(walk).map(f => f.split('\\').join('/')).filter(f => !OWN.has(f));
const read = (f: string) => readFileSync(f, 'utf8');

const READS_REP_TEAMS = /rep_teams|getRepTeams|\bRepTeam\b|readClubTeams|loadClubLoop|teamsWithTheClub/;
const RULES: Record<string, (src: string) => boolean> = {
  repTeamsByName: s => /from\('rep_teams'\)[\s\S]{0,400}?\.order\('name'/.test(s),
  teamNameSort: s => /teamName\??\.localeCompare|localeCompare\(\s*\w+\.teamName|team\??\.name\.localeCompare/.test(s),
  numericSort: s => READS_REP_TEAMS.test(s) && /localeCompare\([^)]*numeric:\s*true|Collator\([^)]*numeric:\s*true/.test(s),
  // A non-empty key: `groupId ?? ''` is a form's empty default, not a band.
  handBand: s => /\b(groupId|group_id)\s*\?\?\s*['"`][\w:$][^'"`]*['"`]|groupName\s*\?\?\s*(NO_GROUP|['"`]No )/.test(s),
};

type Why = 'worklist' | 'people' | 'notAList' | 'outOfScope' | 'baseRead';
const EXCEPTIONS: Record<keyof typeof RULES, Record<string, [Why, string]>> = {
  repTeamsByName: {
    'lib/club-band-read.ts': ['worklist', 'the Overview band, unchanged by ruling'],
    'lib/db.ts': ['baseRead', 'getRepTeams: a stable base order; lists order with orderTeams'],
    'lib/family-view.ts': ['outOfScope', "a signed-in family's own view: not the public pages, still open (Team Structure Stage 4 left it)"],
  },
  teamNameSort: {
    'lib/club-fiscal-reads.ts': ['worklist', 'year-close'],
    'lib/club-group-email-rules.ts': ['people', "a person's own teams, head coach first"],
    'lib/club-money-reads.ts': ['worklist', 'an allocation by state (needs you first); Coming due'],
    'lib/club-money-reminders.ts': ['worklist', 'Reminders (overdue first)'],
    'lib/club-payee-report.ts': ['worklist', 'Payees'],
    'lib/club-schedule-send.ts': ['outOfScope', 'house league (by division)'],
    'lib/club-team-needs.ts': ['worklist', 'money owed, by due date'],
    'lib/club-trophy-reports.ts': ['worklist', 'Waiting on coaches: newest tournament end first; a team name only breaks a tie'],
    'lib/coach-club-book.ts': ['outOfScope', 'the coaches portal'],
    'lib/house-league-coach.ts': ['outOfScope', 'house league'],
    'lib/league-standings.ts': ['outOfScope', 'standings: a tie-break after points'],
  },
  numericSort: {
    'lib/club-calendar.ts': ['notAList', "venues (the Calendar's Team filter is Session 2, through team-options)"],
    'lib/club-fiscal-reads.ts': ['worklist', 'year-close'],
    'lib/club-payee-report.ts': ['worklist', 'Payees'],
    'lib/club-photo-answers.ts': ['people', "one child's own seasons, newest year first; a team name only breaks a tie inside a year"],
    'lib/club-schedule-server.ts': ['notAList', "readClubTeams: the schedule builder's input order (its ties, the bill's rounding cents), kept so a stored schedule reads back as built; the screens order with scheduleBands"],
    'lib/directory.ts': ['notAList', "the sitemap's team addresses"],
    'lib/permit-server.ts': ['notAList', "the schedules handing a permit out, by schedule name (the use strip orders with whoInOrder)"],
    'lib/venue-library-server.ts': ['notAList', 'venue names'],
  },
  handBand: {
    'lib/club-schedule-engine.ts': ['notAList', "the engine's pairing key, not a shown list"],
  },
};

test('the scan reads the code (not vacuous)', () => {
  assert.ok(FILES.length > 400, `only ${FILES.length} files scanned — a root moved?`);
  for (const f of ['app/api/admin/rep-teams/teams/route.ts', 'lib/club-budget-report.ts', 'components/admin/kit/club/money/TeamsTable.tsx',
    'app/[orgSlug]/teams/page.tsx', 'app/[orgSlug]/tryouts/page.tsx', 'components/public/ClubSiteHome.tsx']) {
    assert.ok(FILES.includes(f), `${f} is not scanned`);
  }
});

for (const [rule, matches] of Object.entries(RULES)) {
  test(`${rule}: only the listed exceptions sort teams on their own`, () => {
    const found = FILES.filter(f => matches(read(f))).sort();
    const allowed = Object.keys(EXCEPTIONS[rule]).sort();
    assert.deepEqual(found, allowed,
      'A team list sorts itself, or a listed exception no longer does. Order teams with orderTeams/bandTeams '
      + '(lib/team-order.ts); if a list is RULED to keep its own order, list it here with its reason, in the same commit.');
  });
}

test('every exception gives a class and a reason', () => {
  for (const entries of Object.values(EXCEPTIONS)) {
    for (const [file, [why, reason]] of Object.entries(entries)) {
      assert.ok(reason.trim().length > 3, `${file} has no reason`);
      assert.ok(['worklist', 'people', 'notAList', 'outOfScope', 'baseRead'].includes(why), file);
    }
  }
});

// ── The converted screens, pinned to the one order ──────────────────────────────────────────────
test('Rep teams: the route orders, and a lead reads only their own levels', () => {
  const s = read('app/api/admin/rep-teams/teams/route.ts');
  assert.match(s, /orderTeams\(visible, t => placed\.places\.get\(t\.id\)!, placed\.ordered\)/);
  // The teams are narrowed by getRepTeams BEFORE the order; the levels' names (readTeamPlaces cuts them to the lead's) and
  // the runners follow them.
  assert.match(s, /getRepTeams\(ctx!\.org\.id, groupFilter, ctx!\.repGroupIds \?\? undefined\)/);
  assert.match(s, /readTeamPlaces\(ctx!\.org, visible, \{ levelScope: ctx!\.repGroupIds \}\)/);
  assert.match(s, /levels: placed\.levels,/);
  assert.match(s, /readLevelRunners\(\s*ctx!\.org\.id,\s*\[\.\.\.new Set\(visible\.map\(t => t\.groupId\)/);
  const server = read('lib/team-order-server.ts');
  assert.match(server, /levels: scope \? levels\.filter\(l => scope\.includes\(l\.id\)\) : levels/);
  // The age column waits for the check AND a read that succeeded.
  assert.match(s, /age: placed\.ordered \?/);
});

test('Rep teams page: bands come from bandTeams, never its own sort', () => {
  const s = read('app/[orgSlug]/admin/rep-teams/page.tsx');
  assert.match(s, /bandTeams\(shown, placeOf, \{ checked: ordered, clubHasLevels: levels\.length > 0 \}\)/);
  assert.doesNotMatch(s, /\.sort\(/, 'the page keeps the route\'s order');
});

test('Accounting: the board summary, the teams route and the table use the one order', () => {
  assert.match(read('lib/club-budget-report.ts'), /teams: orderTeams\(rows, summaryPlaceOf, ordered\)/);
  assert.match(read('app/api/admin/accounting/teams/route.ts'), /orderTeams\(/);
  assert.match(read('components/admin/kit/club/money/TeamsTable.tsx'), /bandTeams\(teams, summaryPlaceOf, \{ checked: ordered, clubHasLevels \}\)/);
  // A lead's board summary names only their own levels.
  assert.match(read('app/api/admin/accounting/summary/route.ts'), /readBoardSummary\(ctx\.org, year, setting, scope, today, ctx\.repGroupIds \?\? null\)/);
  assert.match(read('lib/club-budget-read.ts'), /\{ levelScope \}\)\)/);
});

// ── Session 2's lists, pinned (Team Structure Stage 3b Session 2, tab 6) ───────────────────────────────────────────────
test('Session 2: every other list orders with the one order', () => {
  // New allocation: the route orders and places; the window bands and ticks a whole age group (ruling g).
  assert.match(read('app/api/admin/accounting/team-options/route.ts'), /orderTeams\(teams, placeOf, placed\.ordered\)/);
  assert.match(read('app/api/admin/accounting/team-options/route.ts'), /\{ levelScope: ctx\.repGroupIds \}/);
  const alloc = read('components/admin/kit/club/money/AllocationWindow.tsx');
  assert.match(alloc, /bandTeams\(/);
  assert.match(alloc, /const tickAge = /);
  assert.match(alloc, /subgroups=\{subgroups\}/);
  // Permits held for, a lead narrowed first.
  assert.match(read('app/api/admin/org/permits/route.ts'), /if \(limit\) teamsQ = teamsQ\.in\('group_id', limit\);[\s\S]{0,600}teamPicks\(ctx\.org/);
  // The filters built on a screen take the server's order.
  // …each team under its level's heading since the team picker standard (item 4); inPickGroups orders with inPickOrder.
  assert.match(read('app/[orgSlug]/admin/accounting/payment-requests/page.tsx'), /inPickGroups\(/);
  assert.match(read('lib/club-calendar-view.ts'), /inPickGroups\(/);
  assert.match(read('lib/team-order.ts'), /export function inPickGroups[\s\S]{0,300}inPickOrder\(rows/);
  // Email families bands; the no-family worklist and Ask the coaches order.
  assert.match(read('lib/families-email.ts'), /orderTeams\(choices\.teams/);
  assert.match(read('components/admin/kit/club/families/EmailFamiliesWindow.tsx'), /bandTeams\(choices\.teams/);
  assert.match(read('lib/families-read.ts'), /inTeamOrder\(org, childrenWithNoFamily/);
  assert.match(read('lib/families-coach-ask.ts'), /orderTeams\(plan,/);
  // Templates, past seasons, Add our teams, the checklist, a label's refusal, photos, the permit strip.
  assert.match(read('app/api/admin/rep-teams/teams/route.ts'), /orderTeams\(visible, t => lightPlaced\.places/);
  assert.match(read('app/api/admin/rep-teams/past/route.ts'), /b\.year - a\.year\s*\|\| compareTeamPlaces\(/);
  assert.match(read('lib/club-own-teams-entry.ts'), /return orderTeams\(teams,/);
  assert.match(read('lib/club-checklist.ts'), /const teams = orderTeams\(read,/);
  assert.match(read('app/api/admin/rep-teams/labels/[labelId]/route.ts'), /orderTeams\(read,/);
  assert.match(read('lib/club-photos-club.ts'), /const ordered = orderTeams\(out,/);
  assert.match(read('lib/permit-server.ts'), /compareTeamPlaces\(pa, pb, placed\.ordered\)/);
});

test('Session 2: the schedule screens band with scheduleBands, never the engine order', () => {
  for (const f of ['components/admin/kit/club/schedules/FairShares.tsx', 'components/admin/kit/club/schedules/BillWindow.tsx',
    'components/admin/kit/club/schedules/NewScheduleWindow.tsx', 'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx']) {
    assert.match(read(f), /scheduleBands\(/, f);
  }
  // The builder's input order is untouched: readClubTeams still sorts as it did, and the view keeps teamOrder.
  assert.match(read('lib/club-schedule-server.ts'), /teamOrder: teams\.map\(t => t\.id\)/);
});

test('§636 question 1: a schedule heads house league "Programs" wherever it heads the levels', () => {
  assert.match(read('app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx'), /banded && g\.band\.key === PROGRAM_BAND[\s\S]{0,120}W\.programs/);
  // The bill lists rep teams only (house league is never billed), so it has no such heading to draw.
  assert.doesNotMatch(read('components/admin/kit/club/schedules/BillWindow.tsx'), /PROGRAM_BAND/);
  // A checked club with no levels: New schedule heads house league apart from the last age group.
  assert.match(read('components/admin/kit/club/schedules/NewScheduleWindow.tsx'), /headingKeys = programsAlone \? \[PROGRAMS\] : groupKeys/);
  assert.match(read('components/admin/kit/club/schedules/FairShares.tsx'), /!model\.withGroups \? null : b\.key === PROGRAM_BAND \? programsRow/);
});

test('/review 2026-12-08: a short title is still found and spoken, and Fair shares names align', () => {
  const choice = pickAgeChoice('Milton Bats 2016', { title: 'Purple', sub: { key: 'a', label: 'U11' } }, 'Rep');
  assert.equal(choice.find, 'Purple U11 Rep');
  assert.equal(pickAgeChoice('Milton Bats U11', { title: 'Milton Bats U11', sub: { key: 'a', label: 'U11' } }).find, 'U11');
  const field = read('components/admin/kit/club/PickField.tsx');
  assert.match(field, /<PickRowName label=\{o\.label\} row=\{o\.row\} \/>/);
  assert.doesNotMatch(field, /-sub-\$\{key\}/);
  assert.match(read('components/admin/kit/club/schedules/FairShares.tsx'), /<td className=\{sch\.fairName\}>/);
  assert.match(read('components/admin/kit/club/schedules/Schedules.module.css'), /\.fairTable td\.fairName \{ text-align: left; \}/);
});

// ── Item 4, the team picker standard (ruled 2026-12-07; drawing 3jGnorh76tXHBAATT94gD1 tab 5) ─────────────────────────────
test('Item 4: a pick-one team list is our dropdown, under level headings, with Type to find', () => {
  const pickOne: Record<string, RegExp> = {
    'components/admin/kit/club/PermitWindows.tsx': /<SingleSelectDropdown face="field"[^>]*findable[\s\S]{0,200}teamPickOneOptions\(teams, TW\.noLevel\)/,
    'components/admin/kit/club/photos/ClubPhotoWindows.tsx': /<SingleSelectDropdown face="field"[^>]*findable[\s\S]{0,300}teamPickOneOptions\(picksFromLevels\(teams\)/,
    'components/admin/kit/club/photos/ClubPhotoAnswers.tsx': /teamPickOneOptions\(picksFromLevels\(read\.teams\)[\s\S]{0,800}<SingleSelectDropdown lead shrink findable/,
    'components/admin/kit/club/TemplateDialogs.tsx': /teamPickOneOptions\(picksFromLevels\([\s\S]{0,600}<SingleSelectDropdown face="field"[^>]*findable/,
    'components/admin/kit/club/schedules/NewScheduleWindow.tsx': /<SingleSelectDropdown face="field"[^>]*findable[\s\S]{0,120}options=\{teamPickChoices\.map\(asPickOne\)\}/,
    'components/admin/kit/club/schedules/ScheduleWindows.tsx': /const running = runningBands\.flatMap[\s\S]*options=\{giveItToOptions\}/,
    'app/[orgSlug]/admin/accounting/teams/[teamId]/page.tsx': /<SingleSelectDropdown lead shrink fill findable label=\{W\.pill\}/,
    'app/[orgSlug]/admin/tournaments/registrations/page.tsx': /pickSections\(picksFromLevels\(matches\), TW\.noLevel\)/,
  };
  for (const [f, re] of Object.entries(pickOne)) assert.match(read(f), re, f);
  // The trophy case, last (third sitting): add one, and add several with "Type a name" last below a line.
  const trophy = read('components/admin/kit/club/trophies/TrophyWindows.tsx');
  assert.match(trophy, /<SingleSelectDropdown face="field"[^>]*findable[\s\S]{0,200}options=\{teamPickOneOptions\(picksFromLevels\(teams\), TW\.noLevel\)\}/);
  assert.match(trophy, /\{ id: TYPE_A_NAME, label: W\.typeTeam, apart: true \}/);
  assert.doesNotMatch(trophy, /<select[^>]*(teamId|r\.teamId)/);
  assert.match(read('lib/club-trophies-desk.ts'), /levelId: placeOf\(t\)\.level\?\.id \?\? null/);
  // The photos read carries each team's level.
  assert.match(read('lib/club-photos-club.ts'), /levelId: placeOf\(t\)\.level\?\.id \?\? null, level: placeOf\(t\)\.level\?\.name \?\? null/);
  // None of them is a browser list of teams any more.
  for (const f of ['components/admin/kit/club/photos/ClubPhotoWindows.tsx', 'components/admin/kit/club/TemplateDialogs.tsx',
    'components/admin/kit/club/schedules/ScheduleWindows.tsx']) {
    assert.doesNotMatch(read(f), /<select[^>]*(team|Team)/, f);
  }
});

// Owner 2026-12-08: every team dropdown groups as Email families does — an age group heading inside each level.
test('Item 4: every team dropdown carries the age group headings', () => {
  const ages: Record<string, RegExp> = {
    'components/coaches/SingleSelectDropdown.tsx': /multiSelectSubHead/,
    'components/coaches/MultiSelectDropdown.tsx': /subRuns\(choices\)/,
    'lib/team-order-server.ts': /pickAges\(teams/,
    'lib/club-trophies-desk.ts': /pickAges\(teams/,
    'lib/club-photos-club.ts': /pickAges\(out/,
    'app/api/admin/rep-teams/teams/route.ts': /pickAges\(visible/,
    'app/api/admin/events/listing/route.ts': /sub: t\.sub/,
    'components/admin/kit/club/news/NewsWindows.tsx': /pickAgeChoice\(/,
    'components/admin/kit/club/schedules/NewScheduleWindow.tsx': /bandPickAges\(/,
    'components/admin/kit/club/schedules/ScheduleWindows.tsx': /bandPickAges\(/,
    'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx': /bandPickAges\(/,
    'app/[orgSlug]/admin/accounting/teams/[teamId]/page.tsx': /pickAges\(list/,
    'app/[orgSlug]/admin/tournaments/registrations/page.tsx': /repLinkSubHead/,
  };
  for (const [f, re] of Object.entries(ages)) assert.match(read(f), re, f);
});

test('Item 4: a pick-several team list ticks a whole level from its heading, with Type to find', () => {
  const several: Record<string, RegExp> = {
    'app/[orgSlug]/admin/calendar/page.tsx': /<MultiSelectDropdown restQuiet label="Team" findable headCount=\{TW\.levelTeamCount\}/,
    'app/[orgSlug]/admin/accounting/payment-requests/page.tsx': /<MultiSelectDropdown restQuiet label="Team" findable headCount=\{TW\.levelTeamCount\}/,
    'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx': /<MultiSelectDropdown restQuiet findable headCount=\{TSW\.levelTeamCount\}/,
    'components/admin/kit/club/news/NewsWindows.tsx': /findable headCount=\{TW\.levelTeamCount\} options=\{newsTeamOptions\(p\.teams\)\}/,
    'components/admin/kit/club/events/ListingBlock.tsx': /findable headCount=\{TW\.levelTeamCount\}[\s\S]{0,80}teamPickOptions\(picksFromLevels/,
  };
  for (const [f, re] of Object.entries(several)) assert.match(read(f), re, f);
  // The two server reads that gave names alone now give the one order and the level.
  assert.match(read('lib/club-photos-club.ts'), /teams: teamsInOrder/);
  // Part 5 ruling 54 (F3): a level-limited member is offered only their levels' teams.
  assert.match(read('app/api/admin/events/listing/route.ts'), /teamPicksByIds\(ctx\.org, mine \? options\.repTeams\.filter\(t => mine\.has\(t\.id\)\) : options\.repTeams, ctx\.repGroupIds\)/);
  // New schedule: a level's heading in the rules that take levels IS the level (its g: id), never its teams one by one.
  assert.match(read('components/admin/kit/club/schedules/NewScheduleWindow.tsx'), /headId: `g:\$\{level\}`/);
  // Both tick lists draw headings from the one shared piece.
  for (const f of ['components/coaches/MultiSelectDropdown.tsx', 'components/admin/kit/club/PickField.tsx']) {
    assert.match(read(f), /from '@\/lib\/pick-headings'/, f);
    assert.match(read(f), /tickHeading\(run, /, f);
  }
});

test('Item 4: the long lists tick a level (and, where ruled, an age group) by the one rule, in the one order', () => {
  // Every long list's heading box reads its tick from the shared piece; none counts its own.
  const longLists = [
    'components/admin/kit/club/money/AllocationWindow.tsx',
    'components/admin/kit/club/schedules/NewScheduleWindow.tsx',
    'components/admin/kit/club/schedules/SendWindow.tsx',
    'app/[orgSlug]/admin/tournaments/registrations/components/AddOurTeamsWindow.tsx',
  ];
  for (const f of longLists) {
    assert.match(read(f), /tickOf\(/, f);
    assert.doesNotMatch(read(f), /=== 0 \? 'none'/, f);
  }
  // Email families is a pick field now (owner 2026-12-07): level and age headings tick inside it, by the same rule.
  const email = read('components/admin/kit/club/families/EmailFamiliesWindow.tsx');
  assert.match(email, /<PickField id="email-families-teams"/);
  assert.match(email, /sub: ageName \? \{ key: age\.key/);
  assert.match(read('components/admin/kit/club/PickField.tsx'), /subRuns\(choices\)[\s\S]{0,600}tickOf\(ids, ticked\)/);
  assert.match(read('components/shared/FormTable.tsx'), /state: HeadTick;/);
  // Schedule send: the rep teams under their levels, in the schedule's one order.
  assert.match(read('components/admin/kit/club/schedules/SendWindow.tsx'), /scheduleBands\(view, shown\?\.teams \?\? \[\], t => t\.teamId\)/);
  // Add our teams: "Your teams" splits by level; the server sends each team's level.
  assert.match(read('app/[orgSlug]/admin/tournaments/registrations/components/AddOurTeamsWindow.tsx'), /pickSections\(picksFromLevels\(open\.map/);
  assert.match(read('lib/club-own-teams-entry.ts'), /levelId: level\?\.id \?\? null,/);
});

test('Item 4: on a phone the permit and schedule tick list rises in the portal\'s sheet', () => {
  const code = read('components/admin/kit/club/PickField.tsx');
  assert.match(code, /usePhonePillSheet\(wrap, !disabled\)/);
  assert.match(code, /<SheetFrame label=\{label\} \{\.\.\.frameProps\}/);
  // A phone's click is the sheet's: the floating list stays shut.
  assert.match(code, /summaryProps\.onClick\(ev\); if \(!isPhone\)/);
});

test('Item 4: a reader limited to some levels never reads another level\'s name in a whole-club team list (/review 2026-12-07)', () => {
  // Photos, News's photo picker and a club event's listing show the whole club's teams; a level lead gets them in the one
  // order with no level names, so no heading names another level or files its teams under "No level".
  assert.match(read('app/api/admin/photos/route.ts'), /clubPhotoTeams\(ctx\.org, \{ levels: ctx\.repGroupIds == null \}\)/);
  assert.match(read('app/api/admin/photos/answers/route.ts'), /clubPhotoTeams\(ctx\.org, \{ levels: ctx\.repGroupIds == null \}\)/);
  assert.match(read('app/api/admin/news/route.ts'), /levels: ctx\.repGroupIds == null,/);
  assert.match(read('app/api/admin/events/listing/route.ts'), /levelId: limited \? null : t\.levelId, level: limited \? null : t\.level/);
});
