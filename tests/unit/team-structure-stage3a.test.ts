import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { readCode, readSource } from './_source-code.ts';
import {
  GROUP_UNSCOPED_ROLES, LEVEL_LIMIT_CLEARED, isLimitedToLevels, levelLimitFrom,
} from '../../lib/member-access.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TEAM STRUCTURE STAGE 3a — "LIMITED" IS ITS OWN FACT (walk §624 owner call 2; gate ask ap, 2026-12-06).
 * Build prompt: docs/projects/archive/TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md. Migration 605.
 *
 *   Before: "limited to some levels" was GUESSED from level rows, and no rows read as EVERY level, so any slip that
 *   removed a person's last row handed them the whole club. After: the club SETS it on the person
 *   (`organization_members.limited_to_levels`), and limited = that fact OR any level row (`isLimitedToLevels`). Either
 *   narrows; neither widens. Limited with no levels = NO teams, on every reader.
 *
 *   No screen changes: the empty case cannot be reached from one (Manage member refuses "Only some levels" with none
 *   ticked, and the level-delete refusal stays), so these tests are its proof.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** A top-level function's body, ending at the next top-level declaration (the Stage 2a guard's reader). */
function functionBody(code: string, name: string): string {
  const m = new RegExp(`(?:export )?(?:async )?function ${name}[<(]`).exec(code);
  if (!m) throw new Error(`function ${name} is gone — the guard reads it`);
  const rest = code.slice(m.index + m[0].length);
  const end = rest.search(/\r?\n(?:export |async function |function |const |\/\*\*)/);
  return m[0] + (end > 0 ? rest.slice(0, end) : rest);
}

describe('the one rule: limited = the fact OR any level row', () => {
  it('either one narrows; only "not set" with no rows is unlimited', () => {
    assert.equal(isLimitedToLevels(false, 0), false, 'not set, no rows: every level');
    assert.equal(isLimitedToLevels(true, 2), true);
    assert.equal(isLimitedToLevels(true, 0), true, 'set with no levels left: limited to NONE, never every level');
    assert.equal(isLimitedToLevels(false, 1), true, 'rows written without the fact (a script, older code) still limit');
  });
  it('a fact that could not be read, or was not there, is limited (fails closed)', () => {
    assert.equal(isLimitedToLevels(null, 0), true);
    assert.equal(isLimitedToLevels(undefined, 0), true);
  });
});

describe('sign-in: null for an unlimited member, the ids for a limited one, [] for a limited member with none', () => {
  it('the decision', () => {
    assert.deepEqual(levelLimitFrom({ failed: false, limited_to_levels: false, runs_rep_groups: false }, []),
      { limited: false, groupIds: [], runs: false });
    assert.deepEqual(levelLimitFrom({ failed: false, limited_to_levels: true, runs_rep_groups: true }, ['g1', 'g2']),
      { limited: true, groupIds: ['g1', 'g2'], runs: true });
    assert.deepEqual(levelLimitFrom({ failed: false, limited_to_levels: true, runs_rep_groups: false }, []),
      { limited: true, groupIds: [], runs: false }, 'limited to none: no teams');
    assert.deepEqual(levelLimitFrom({ failed: false, limited_to_levels: false, runs_rep_groups: false }, ['g1']),
      { limited: true, groupIds: ['g1'], runs: false }, 'rows without the fact still limit');
  });
  it('a failed read of the fact is limited, NO levels, Look only — whatever rows were read', () => {
    assert.deepEqual(levelLimitFrom({ failed: true }, ['g1']), { limited: true, groupIds: [], runs: false });
    assert.deepEqual(levelLimitFrom({ failed: true }, []), { limited: true, groupIds: [], runs: false });
  });
  it('a missing member row is limited (no fact read is never "unlimited")', () => {
    assert.equal(levelLimitFrom({ failed: false }, []).limited, true);
  });
  it('Run the teams counts only while limited', () => {
    assert.equal(levelLimitFrom({ failed: false, limited_to_levels: false, runs_rep_groups: true }, []).runs, false);
  });
  it('sign-in hands [] on as [] (never null), reads the fact outside the gates’ common read, and a failed row read throws', () => {
    const auth = readCode('lib/api-auth.ts');
    const role = auth.slice(auth.indexOf('export async function getAuthContextWithRole'), auth.indexOf('export type { LevelLimit }'));
    assert.ok(role.length > 100, 'the sign-in function');
    assert.match(role, /if \(GROUP_UNSCOPED_ROLES\.includes\(role\)\) \{\s*return \{ \.\.\.ctx, role, capabilities, repGroupIds: null, runsRepGroups: false \};/);
    assert.match(role, /const limit = await readLevelLimit\(member\.id as string\);/);
    assert.match(role, /const repGroupIds = limit\.limited \? limit\.groupIds : null;/);
    assert.doesNotMatch(role, /\.length \?/, 'no length test turns [] into null');
    assert.doesNotMatch(functionBody(auth, 'getAcceptedMember'), /limited_to_levels/);
    const read = functionBody(auth, 'readLevelLimit');
    assert.match(read, /select\('limited_to_levels, runs_rep_groups'\)/);
    assert.match(read, /if \(scopes\.error\) throw scopes\.error;/);
    assert.match(read, /return levelLimitFrom\(\{ failed: !!fact\.error, \.\.\.fact\.data \}/);
  });
  it('a limited member with [] holds none of the barred programs: the bar asks the same rule, and a failed read refuses', () => {
    const auth = readCode('lib/api-auth.ts');
    assert.match(auth, /capabilities: repGroupIds \? capabilitiesForLimited\(capabilities\) : capabilities/, '[] is truthy: barred');
    const cap = functionBody(auth, 'requireCapability');
    assert.match(cap, /const limited = await readLevelLimit\(data\.id as string\)\.then\(l => l\.limited, \(\) => true\);/);
    assert.match(cap, /if \(limited\) return forbidden\(\);/);
    assert.doesNotMatch(cap, /org_member_rep_group_scopes/, 'no second way to work "limited" out');
  });
});

describe('every reader: a limited member with [] sees NO teams, NO level, NO team money, nothing in a picker', () => {
  it('team lists filter on ANY list, an empty one to nothing (the rep teams list, past seasons)', () => {
    const db = readCode('lib/db.ts');
    assert.match(functionBody(db, 'getRepTeams'), /if \(scopeGroupIds\) \{\s*query = query\.in\('group_id', scopeGroupIds\);/);
    assert.match(functionBody(db, 'getRepPastProgramYears'), /if \(scopeTeamIds\) yearsQuery = yearsQuery\.in\('team_id', scopeTeamIds\);/);
    const past = readCode('app/api/admin/rep-teams/past/route.ts');
    assert.match(past, /if \(scopedErr\) throw scopedErr;/, 'a failed read of the scoped teams is an error, never "every season"');
  });
  it('one team: [] refuses every team; a lead needs at least one level to run', () => {
    const guard = functionBody(readCode('lib/api-auth.ts'), 'repGroupScopeGuard');
    assert.match(guard, /if \(!ctx\.repGroupIds\) return null;/);
    assert.match(guard, /if \(!teamGroupId \|\| !ctx\.repGroupIds\.includes\(teamGroupId\)\) return forbidden\(\);/);
    assert.match(functionBody(readCode('lib/club-team-access.ts'), 'runsSomeLevel'), /member\.repGroupIds\.length > 0 && member\.runsRepGroups/);
  });
  it('the levels picker lists only the levels in the limit ([] lists none)', () => {
    assert.match(readCode('app/api/admin/rep-teams/groups/route.ts'),
      /const limit = ctx!\.repGroupIds \? new Set\(ctx!\.repGroupIds\) : null;\s*const groups = \(await getRepTeamGroups\(ctx!\.org\.id\)\)\.filter\(g => !limit \|\| limit\.has\(g\.id\)\);/);
  });
  it('team money and sponsor payments: a member limited to none hears about no team', () => {
    const money = functionBody(readCode('lib/club-money-notify.ts'), 'clubModuleUserIds');
    assert.match(money, /select\('id, user_id, role, capabilities, limited_to_levels, runs_rep_groups'\)/);
    assert.match(money, /if \(!isLimitedToLevels\(m\.limited_to_levels, groups\?\.size \?\? 0\)\) return true;\s*return !!teamGroupId && !!groups\?\.has\(teamGroupId\);/);
    assert.doesNotMatch(money, /groups\.size === 0\) return true/, 'no rows is never "every team" again');
    // Online payments Stage 1 Session A (C6): the sponsor payment's people moved to the one notice helper, rule unchanged.
    const landing = readCode('lib/money-notice-people.ts');
    assert.match(landing, /select\('id, user_id, role, capabilities, limited_to_levels'\)/);
  });
  it('the Members list and Manage member read limited from the same rule, and the Run choice only while limited', () => {
    const list = readCode('app/api/admin/members/route.ts');
    assert.match(list, /&& isLimitedToLevels\(m\.limited_to_levels, \(repGroupScopeMap\.get\(m\.id\) \?\? \[\]\)\.length\)/);
    assert.match(list, /limitedToLevels: +limitedOf\(m\),/);
    assert.match(list, /runsRepGroups: +limitedOf\(m\) && m\.runs_rep_groups === true,/);
    assert.match(list, /whatTheyCanOpen\(\{ role, capabilities \}, org, \{ limited: limitedOf\(m\) \}\)/);
    const dialog = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(dialog, /const wasLimited = member\.limitedToLevels \?\? member\.repGroupIds\.length > 0;/);
    assert.match(dialog, /useState\(wasLimited\)/, 'a member limited to none opens on Only some levels, never All levels');
    assert.match(dialog, /\|\| \(limitedToNone && !onlySome\)\);/, 'choosing All levels for them is a change that is saved');
    assert.match(dialog, /if \(pickALevel\) \{ setRefusal/, 'Only some levels with none ticked is never saved');
  });
  it('no code anywhere skips its level filter on an empty list', () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) { if (name !== 'node_modules') walk(full); continue; }
        if (!/\.(ts|tsx)$/.test(name) || /\.test\.ts$/.test(name)) continue;
        const src = readFileSync(full, 'latin1');
        // e.g. the old `if (scopeGroupIds && scopeGroupIds.length > 0) { query = query.in(...) }`: an empty list skipped it.
        if (/\b(scopeGroupIds|scopeTeamIds|repGroupIds)\s*&&\s*\1\.length\s*>\s*0/.test(src)
          || /repGroupIds\?\.length/.test(src)
          || /repGroupIds\.length \?/.test(src)) offenders.push(full);
      }
    };
    for (const d of ['app', 'lib', 'components']) walk(d);
    assert.deepEqual(offenders, []);
  });
});

describe('the writes keep the fact and the rows together, in an order that fails closed', () => {
  const src = readCode('app/api/admin/members/[memberId]/route.ts');
  it('limited ON first, Run off, the member row, the levels, limited OFF, Run on; the audit after', () => {
    const at = (s: string) => { const i = src.indexOf(s); assert.ok(i > 0, s); return i; };
    const factOn = at('if (factAfter && !factBefore && !factWithRole) {');
    const runsOff = at('if (runsWrite === false) {');
    const row = at("  if (Object.keys(update).length > 0) {\n    const { data: written, error } = await supabaseAdmin");
    const levels = at('const rows = newGroupIds.map(gid => ({ member_id: memberId, group_id: gid }));');
    const factOff = at('if (!factAfter && factBefore && !intoUnscoped) {');
    const runsOn = at('if (runsWrite === true) {');
    const audit = at("'rep_group_scope_changed', {");
    assert.ok(factOn < runsOff && runsOff < row && row < levels && levels < factOff && factOff < runsOn && runsOn < audit);
  });
  it('levels chosen → limited; All levels (or a never-limited role) → not; read with the Run choice, a failed read writes nothing', () => {
    assert.match(src, /const factAfter = !GROUP_UNSCOPED_ROLES\.includes\(resultingRole\)\s*&& \(scopeWrite \? newGroupIds\.length > 0 : factBefore \|\| levelIds\.length > 0\);/,
      'a Run-only save on someone with level rows but no fact SETS the fact (/review: the runs CHECK would refuse it)');
    assert.match(src, /select\('runs_rep_groups, limited_to_levels'\)/);
    assert.match(src, /if \(limitErr\) return NextResponse\.json/);
  });
  it('leaving owner, admin or treasurer AND getting levels in one save: the fact goes in the role’s own write (/review)', () => {
    // Step 0 before the role would be refused by the CHECK while the row is still an admin (a 500 that worked before 3a).
    assert.match(src, /const factWithRole = factAfter && !factBefore && roleChanging && GROUP_UNSCOPED_ROLES\.includes\(target\.role as OrgRole\);\s*if \(factWithRole\) update\.limited_to_levels = true;/);
    assert.ok(src.indexOf('if (factWithRole) update.limited_to_levels = true;') < src.indexOf("  if (Object.keys(update).length > 0) {\n    const { data: written, error } = await supabaseAdmin"));
  });
  it('a role change into owner, admin or treasurer clears the fact and the Run choice in the SAME write as the role', () => {
    assert.match(src, /const intoUnscoped = roleChanging && GROUP_UNSCOPED_ROLES\.includes\(resultingRole\);\s*if \(intoUnscoped\) Object\.assign\(update, LEVEL_LIMIT_CLEARED\);/);
    assert.deepEqual(LEVEL_LIMIT_CLEARED, { limited_to_levels: false, runs_rep_groups: false });
  });
  it('the other role changes clear it too (support’s ownership transfer, a coach’s waiting board role, both ways)', () => {
    assert.match(readCode('app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts'),
      /\.update\(\{ role: 'owner', \.\.\.WAITING_ROLE_CLEARED, \.\.\.LEVEL_LIMIT_CLEARED, \.\.\.TOURNAMENT_LIMIT_CLEARED \}\)/);
    assert.match(readCode('app/api/auth/invitations/[memberId]/route.ts'),
      /\.\.\.\(\(GROUP_UNSCOPED_ROLES as readonly string\[\]\)\.includes\(waiting\) \? LEVEL_LIMIT_CLEARED : \{\}\)/);
    assert.match(readCode('lib/coach-membership.ts'),
      /\.\.\.\(\(GROUP_UNSCOPED_ROLES as readonly string\[\]\)\.includes\(kept\.pending_role as string\) \? LEVEL_LIMIT_CLEARED : \{\}\)/);
  });
  it('the level-delete refusal stays (walk §624 call 1)', () => {
    assert.match(readCode('app/api/admin/rep-teams/groups/[groupId]/route.ts'), /code: 'level_has_people'/);
  });
});

describe('migration 605: the backfill and the database’s own rules', () => {
  const sql = readSource('supabase/migrations/605_a_level_limit_is_its_own_fact.sql')
    .split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
  it('a NOT NULL column defaulting to false', () => {
    assert.match(sql, /add column if not exists limited_to_levels boolean not null default false;/);
  });
  it('the backfill: rows → TRUE, none → stays FALSE; owner, admin and treasurer skipped', () => {
    assert.match(sql, /update public\.organization_members m\s+set limited_to_levels = true\s+where m\.limited_to_levels = false\s+and m\.role not in \('owner', 'admin', 'treasurer'\)\s+and exists \(select 1 from public\.org_member_rep_group_scopes s where s\.member_id = m\.id\);/);
  });
  it('the CHECK names exactly GROUP_UNSCOPED_ROLES (owner, admin and treasurer are never limited)', () => {
    const m = /check \(not \(limited_to_levels and role in \(([^)]*)\)\)\)/.exec(sql);
    assert.ok(m, 'the never-limited CHECK');
    const inCheck = m[1].split(',').map(s => s.trim().replace(/'/g, '')).sort();
    assert.deepEqual(inCheck, [...GROUP_UNSCOPED_ROLES].sort(), 'the database and the code list the same roles');
    const backfill = /role not in \(([^)]*)\)/.exec(sql)!;
    assert.deepEqual(backfill[1].split(',').map(s => s.trim().replace(/'/g, '')).sort(), [...GROUP_UNSCOPED_ROLES].sort());
  });
  it('Run the teams only on a limited member', () => {
    assert.match(sql, /check \(limited_to_levels or not runs_rep_groups\)/);
  });
});
