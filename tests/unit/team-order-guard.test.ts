/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * **A TEAM LIST DOES NOT SORT ITSELF** (Team Structure Stage 3b, ruling ag; plan
 * docs/projects/active/TEAM_STRUCTURE_PLAN.md §7 and the Stage 3b record).
 *
 * There is ONE order for a club's teams — level, then age group youngest first, then label, then the
 * name with its numbers in order — and it lives in `lib/team-order.ts` (`orderTeams`, `bandTeams`),
 * fed by the server's `readTeamPlaces`. Before it, every list sorted on its own: by name in text order
 * ("U17" before "U9"), by a hand-made level band with its own "no group" word, or by a numeric compare
 * that put "Select U11" before "AAA U9". This scan fails when a list does that again.
 *
 * THE RULES (a source scan of app/[orgSlug]/admin, app/api/admin, components/admin and lib):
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
 *   - `outOfScope` — public pages (Stage 4), the coaches portal, house league, standings.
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

const ROOTS = ['app/[orgSlug]/admin', 'app/api/admin', 'components/admin', 'lib'];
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
    'lib/family-view.ts': ['outOfScope', "a family's own view (Stage 4)"],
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
    'lib/club-site-home.ts': ['outOfScope', 'the public site (Stage 4)'],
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
  for (const f of ['app/api/admin/rep-teams/teams/route.ts', 'lib/club-budget-report.ts', 'components/admin/kit/club/money/TeamsTable.tsx']) {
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
  assert.match(read('app/[orgSlug]/admin/accounting/payment-requests/page.tsx'), /inPickOrder\(/);
  assert.match(read('lib/club-calendar-view.ts'), /inPickOrder\(/);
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
  assert.match(read('lib/club-photos-club.ts'), /return orderTeams\(out,/);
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
