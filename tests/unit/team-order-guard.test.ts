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
 *   - `session2`   — Stage 3b Session 2 moves it onto the one order; it leaves this list as it is done.
 *   - `worklist`   — RULED to keep its own order (by date, state or amount): Gaps, the money worklists,
 *                    Coming due, Reminders, Payees, year-close, Payment requests.
 *   - `people`     — a list of people, not teams (Assistant coaches; Bring in a coach's team).
 *   - `notAList`   — the match is not a list of teams a person reads (venues, a sitemap, an engine key).
 *   - `outOfScope` — public pages (Stage 4), the coaches portal, house league, standings.
 *   - `baseRead`   — `getRepTeams` keeps `.order('name')` as a stable base; lists stop relying on it.
 * Session 2 ends with no `session2` entries left.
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

type Why = 'session2' | 'worklist' | 'people' | 'notAList' | 'outOfScope' | 'baseRead';
const EXCEPTIONS: Record<keyof typeof RULES, Record<string, [Why, string]>> = {
  repTeamsByName: {
    'app/api/admin/accounting/team-options/route.ts': ['session2', "Payment requests' and Calendar's Team filters"],
    'app/api/admin/org/permits/route.ts': ['session2', 'Permits held for'],
    'app/api/admin/rep-teams/labels/[labelId]/route.ts': ['session2', "a label's delete refusal names its teams (census-found)"],
    'lib/club-band-read.ts': ['worklist', 'the Overview band, unchanged by ruling'],
    'lib/club-checklist.ts': ['session2', 'Get started checklist (census-found)'],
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
    'lib/coach-club-book.ts': ['outOfScope', 'the coaches portal'],
    'lib/families-audience.ts': ['session2', 'Email families · Some rep teams'],
    'lib/families-coach-ask.ts': ['session2', "Families' \"no family\" worklist"],
    'lib/house-league-coach.ts': ['outOfScope', 'house league'],
    'lib/league-standings.ts': ['outOfScope', 'standings: a tie-break after points'],
  },
  numericSort: {
    'lib/club-calendar.ts': ['notAList', "venues (the Calendar's Team filter is Session 2, through team-options)"],
    'lib/club-fiscal-reads.ts': ['worklist', 'year-close'],
    'lib/club-own-teams-entry.ts': ['session2', 'tournament registrations · Add our teams'],
    'lib/club-payee-report.ts': ['worklist', 'Payees'],
    'lib/club-photo-answers.ts': ['session2', 'photos, newest year then team (census-found)'],
    'lib/club-photos-club.ts': ['session2', 'photos (census-found)'],
    'lib/club-schedule-server.ts': ['session2', 'New schedule, Gaps (keeps its date order), the schedule export'],
    'lib/club-site-home.ts': ['outOfScope', 'the public site (Stage 4)'],
    'lib/directory.ts': ['notAList', "the sitemap's team addresses"],
    'lib/permit-server.ts': ['session2', "a permit's use strip"],
    'lib/venue-library-server.ts': ['notAList', 'venue names'],
  },
  handBand: {
    'components/admin/kit/club/TemplateDialogs.tsx': ['session2', 'Document templates · Applies to (ruling am)'],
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
      assert.ok(['session2', 'worklist', 'people', 'notAList', 'outOfScope', 'baseRead'].includes(why), file);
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
