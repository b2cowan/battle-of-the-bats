import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { readCode } from './_source-code.ts';

/**
 * TEAM STRUCTURE STAGE 1 — the build's guards (build prompt "Tests and checks"; plan §7 rulings b, r, s, u, 4, v, w; AD-3).
 *   1 · Nothing reads an age or a level out of a team's name: no "U11"/"13U" regex over names in lib/, app/, components/.
 *   2 · The migration: RLS on, no browser grants, the server granted; the same-club guard; NO ACTION, not RESTRICT.
 *   3 · Every new route is scoped to the club and audited; the groups (levels) routes keep ask w's scope and gain audit.
 *   4 · Add team starts the first season through the ONE shared path, never a copy; a failed season keeps the team.
 *   5 · A club team's division is neither written (team POST/PATCH, the roll) nor shown on the board.
 */
const REPO = join(import.meta.dirname, '..', '..');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(p);
  }
  return out;
}

describe('1 · nothing reads an age out of a team\'s name (AD-3)', () => {
  /** The only "U11"/"13U" patterns allowed in product code, each for a written reason. */
  const ALLOWED: Record<string, string> = {
    'lib/season-roll-path.ts': 'nextAgeDivision moves a STANDALONE team\'s typed division up at the roll; a club team has none',
    'lib/tournament-setup-divisions.ts': 'reads a TOURNAMENT DIVISION\'s own name when a tournament is set up, never a team\'s',
  };
  const AGE_IN_TEXT = [/U\(\\d/, /U\\s\*\(\\d/, /\(\\d\{1,2\}\)\\s\*U/, /\(\\d\+\)\\s\*U/, /\(\\d\{1,2\}\)\(U\)/, /\(U-\?\)\(\\d/];
  it('no regex for an age group in lib/, app/ or components/ outside the two allowed files', () => {
    const hits: string[] = [];
    for (const top of ['lib', 'app', 'components']) {
      for (const file of walk(join(REPO, top))) {
        const rel = relative(REPO, file).replace(/\\/g, '/');
        if (ALLOWED[rel]) continue;
        const text = readFileSync(file, 'utf8');
        if (AGE_IN_TEXT.some(re => re.test(text))) hits.push(rel);
      }
    }
    assert.deepEqual(hits, [], `An age read out of text: ${hits.join(', ')}. A team's age group is read from its birth years (lib/team-age-group.ts).`);
  });
  it('the three name readers the census found are gone', () => {
    assert.doesNotMatch(readCode('lib/club-schedule-engine.ts'), /export function ageOf\b/, 'the scheduler\'s ageOf');
    assert.doesNotMatch(readCode('components/admin/kit/club/PermitWindows.tsx'), /function sortByAge\b/, 'Permits\' sortByAge');
    assert.doesNotMatch(readCode('lib/own-team-division-match.ts'), /team\.name/, 'tournament entry\'s NAME step');
  });
  it('the age read takes no name', () => {
    const lib = readCode('lib/team-age-group.ts');
    const sig = lib.slice(lib.indexOf('export function teamAgeGroup('), lib.indexOf('{', lib.indexOf('export function teamAgeGroup(')));
    assert.doesNotMatch(sig, /name/i);
  });
});

describe('1b · every hand-built club record carries the checked mark (review 2026-12-04: the auth context dropped it)', () => {
  it('lib/db.ts mapOrg, lib/api-auth.ts and lib/server-organizations.ts all copy age_groups_checked_at', () => {
    for (const f of ['lib/db.ts', 'lib/api-auth.ts', 'lib/server-organizations.ts']) {
      const src = readCode(f);
      assert.match(src, /birthdayCutoffs: storedCutoffs\(/, `${f} builds an Organization`);
      assert.match(src, /ageGroupsCheckedAt: \w+\.age_groups_checked_at \?\? null/, `${f} copies the checked mark`);
    }
  });
});

describe('2 · migration 596', () => {
  const MIG = readCode('supabase/migrations/596_a_club_has_levels_age_groups_and_labels.sql');
  it('both tables: RLS on, browser roles revoked, the server granted, no policy', () => {
    for (const t of ['rep_age_groups', 'rep_team_labels']) {
      assert.match(MIG, new RegExp(`alter table public\\.${t} enable row level security`));
      assert.match(MIG, new RegExp(`revoke all on public\\.${t} from public, anon, authenticated`));
      assert.match(MIG, new RegExp(`grant select, insert, update, delete on public\\.${t} to service_role`));
    }
    assert.doesNotMatch(MIG, /create policy/i, 'no policies: every read is a server route');
  });
  it('no two age groups of a club share an age, in the database', () => {
    assert.match(MIG, /exclude using gist \(\s*org_id with =,\s*int4range\(youngest_age, oldest_age, '\[\]'\) with &&/);
  });
  it('a team\'s level and label are its own club\'s (trigger), and a label in use is NO ACTION, not RESTRICT', () => {
    assert.match(MIG, /before insert or update of org_id, group_id, label_id on public\.rep_teams/);
    assert.match(MIG, /g\.id = new\.group_id and g\.org_id = new\.org_id/);
    assert.match(MIG, /l\.id = new\.label_id and l\.org_id = new\.org_id/);
    assert.match(MIG, /references public\.rep_team_labels\(id\)\s+on delete no action deferrable initially deferred/,
      'checked at commit, so a club\'s own deletion never trips on the order its cascades run');
    assert.doesNotMatch(MIG, /on delete restrict/i);
  });
  it('the check stores the list and the mark in one function, the server\'s alone', () => {
    assert.match(MIG, /create or replace function public\.rep_age_groups_check/);
    assert.match(MIG, /revoke all on function public\.rep_age_groups_check\(uuid, jsonb\) from public, anon, authenticated/);
    assert.match(MIG, /grant execute on function public\.rep_age_groups_check\(uuid, jsonb\) to service_role/);
  });
});

describe('3 · every new route is the owner\'s or an admin\'s, scoped to the club, and audited', () => {
  const ROUTES = {
    ageGroups: readCode('app/api/admin/rep-teams/age-groups/route.ts'),
    ageGroup: readCode('app/api/admin/rep-teams/age-groups/[ageGroupId]/route.ts'),
    check: readCode('app/api/admin/rep-teams/age-groups/check/route.ts'),
    labels: readCode('app/api/admin/rep-teams/labels/route.ts'),
    label: readCode('app/api/admin/rep-teams/labels/[labelId]/route.ts'),
    levels: readCode('app/api/admin/rep-teams/groups/route.ts'),
    level: readCode('app/api/admin/rep-teams/groups/[groupId]/route.ts'),
  };
  it('writes go through the owner-or-admin gate', () => {
    for (const k of ['ageGroups', 'ageGroup', 'check', 'labels', 'label'] as const) {
      assert.match(ROUTES[k], /resolveClubRepTeams\(req, \{ write: true \}\)/, `${k}: the write gate`);
    }
    assert.match(readCode('lib/club-team-route.ts'), /opts\.write && ctx\.role !== 'owner' && ctx\.role !== 'admin'/);
  });
  it('every update and delete is scoped by org_id', () => {
    for (const [k, src] of Object.entries(ROUTES)) {
      for (const m of src.matchAll(/\.(update|delete)\(/g)) {
        const tail = src.slice(m.index!, m.index! + 260);
        assert.match(tail, /\.eq\('org_id', ctx!?\.org\.id\)|updateRepTeamGroup\(|deleteRepTeamGroup\(/, `${k}: an unscoped ${m[1]}`);
      }
    }
  });
  it('every change is audited', () => {
    const audited: Array<[string, RegExp]> = [
      [ROUTES.ageGroups, /'rep_age_group_created'/], [ROUTES.ageGroup, /'rep_age_group_changed'/], [ROUTES.ageGroup, /'rep_age_group_deleted'/],
      [ROUTES.check, /'rep_age_groups_checked'/], [ROUTES.labels, /'rep_label_created'/], [ROUTES.labels, /'rep_labels_reordered'/],
      [ROUTES.label, /'rep_label_renamed'/], [ROUTES.label, /'rep_label_deleted'/], [ROUTES.levels, /'rep_level_created'/],
      [ROUTES.levels, /'rep_levels_reordered'/], [ROUTES.level, /'rep_level_changed'/], [ROUTES.level, /'rep_level_deleted'/],
    ];
    for (const [src, re] of audited) assert.match(src, re);
  });
  it('the check goes through the one transaction and refuses a club already checked', () => {
    assert.match(ROUTES.check, /rpc\('rep_age_groups_check'/);
    assert.match(ROUTES.check, /already_checked/);
  });
  it('refusals name what blocks them', () => {
    assert.match(ROUTES.ageGroup, /\$\{row\.name\} is used by/);
    assert.match(ROUTES.label, /\$\{row\.name\} is on/);
    assert.match(ROUTES.level, /has \$\{pluralize\(count \?\? 0, 'team'\)\}\. Move \$\{count === 1 \? 'it' : 'them'\} to another level first\./);
  });
});

describe('4 · Add team starts the first season through the one shared path (ruling 4)', () => {
  const SHARED = readCode('lib/rep-first-season.ts');
  const FIRST = readCode('app/api/admin/rep-teams/teams/[teamId]/program-years/route.ts');
  const ADD = readCode('app/api/admin/rep-teams/teams/route.ts');
  it('both routes call startFirstSeason; neither creates a season itself', () => {
    assert.match(FIRST, /startFirstSeason\(/);
    assert.match(ADD, /startFirstSeason\(/);
    for (const src of [FIRST, ADD]) assert.doesNotMatch(src, /createRepProgramYear\(/);
  });
  it('the shared path keeps every step: active, staff written with delete-on-failure, the second check, staff told', () => {
    assert.match(SHARED, /status: 'active'/);
    assert.match(SHARED, /projectMembershipsOntoProgramYear\(team\.id, org\.id, programYear\.id\)/);
    assert.ok((SHARED.match(/from\('rep_program_years'\)\.delete\(\)\.eq\('id', programYear\.id\)/g) ?? []).length >= 2,
      'the half-made season is deleted on a failed projection and on losing the second check');
    assert.match(SHARED, /s\.createdAt < programYear\.createdAt/, 'the second check: the later of two first seasons withdraws');
    assert.match(SHARED, /tellClubTeamStaff\(/);
    assert.match(SHARED, /existing\.length > 0/, 'still the first season only');
  });
  it('blank birth years add the team with no season, as before; given ones start it with those years', () => {
    assert.match(ADD, /if \(!firstSeason\) return NextResponse\.json\(\{ team, seasonStarted: false \}, \{ status: 201 \}\)/);
    assert.match(ADD, /name: firstSeasonName\(firstSeason\.year\), year: firstSeason\.year, bornYears: firstSeason\.years/);
    assert.match(ADD, /checkBornBody\(fs\.bornFrom, fs\.bornTo, thisYear\)/, 'the same server check as the season PATCH');
  });
  it('a team whose season fails is kept, and the answer says so', () => {
    const after = ADD.slice(ADD.indexOf('startFirstSeason('));
    assert.match(after, /seasonStarted: false, seasonError/);
    assert.doesNotMatch(ADD, /from\('rep_teams'\)\.delete\(\)/, 'never delete a team the club just made');
  });
});

describe('5 · a club team\'s division is neither written nor shown', () => {
  it('Add team and the team PATCH write no division', () => {
    assert.match(readCode('app/api/admin/rep-teams/teams/route.ts'), /division: null,/);
    assert.doesNotMatch(readCode('app/api/admin/rep-teams/teams/[teamId]/route.ts'), /fields\.division =/);
  });
  it('the roll never writes a club team\'s division, whatever the caller sends', () => {
    assert.match(readCode('lib/rep-season-rollover.ts'), /params\.managedBy !== 'club' && path === 'moving_up' && params\.division !== undefined/);
    assert.doesNotMatch(readCode('app/api/admin/rep-teams/teams/[teamId]/seasons/route.ts'), /division: choice\.division/);
  });
  it('the board\'s line under a name is the age group once checked; the old Division only until the check', () => {
    // Team Structure Stage 3b (ruling an): the one decision, lib/team-order.ts `ageOrDivision`. Its cases are unit-tested in
    // tests/unit/team-order.test.ts; `ordered` is false until the club checks (and when the age read failed).
    const page = readCode('app/[orgSlug]/admin/rep-teams/page.tsx');
    assert.match(page, /const shown = ageOrDivision\(ctx\.ordered, age, team\.division\);/);
    assert.match(page, /shown\.kind === 'division' \? \{ text: shown\.text, why: false \}/, 'the typed Division only before the check');
  });
});
