import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { mayChangeClubTeam, mayStartClubTeam, runsEveryLevel, runsSomeLevel, type ClubTeamWriter } from '../../lib/club-team-access.ts';
import { LIMIT_BARRED_PROGRAMS, programBarredFor, MEMBER_PROGRAMS } from '../../lib/member-access.ts';
import {
  AUDIT_LOG_ACTIONS, CLUB_TEAM_AUDIT_ACTIONS, auditChangeSentence, clubTeamAuditTarget, isClubTeamAuditAction,
} from '../../lib/member-audit.ts';
import { LEVEL_LEAD_WORDS as LL, levelList } from '../../lib/level-lead-words.ts';
import { repTeamsTabs } from '../../lib/admin-kit-nav.ts';
import type { OrgRole } from '../../lib/types.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TEAM STRUCTURE STAGE 2a — PEOPLE WHO RUN A LEVEL (rulings j, m, y, z, aa, ab, ac, ad; owner 2026-12-04).
 * Build prompt: docs/projects/archive/TEAM_STRUCTURE_STAGE2A_BUILD_PROMPT.md.
 *
 *   1. One rule decides who may change ONE club team: the owner, an admin, or a member limited to some levels who RUNS
 *      them, on a team in one of those levels. Never a treasurer, never an unlimited Staff member, never someone who only
 *      looks. Every per-team route and every screen door asks it.
 *   2. The club-wide doors stay the owner's and an admin's, each with its own check.
 *   3. A limit is refused for owner, admin and treasurer; Accounting and Members join Families and Sponsorships as never
 *      given to a limited member.
 *   4. Every club-side team change is audited; the consent IP never reaches a club screen.
 * The leaks (Calendar, counts, the levels list) are guarded in team-structure-stage2a-leaks-guard.test.ts.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** One top-level function's text, exported or not, to the next top-level declaration (the shared `functionBody` runs an
 *  exported function on into the next one, and misses a generic one). */
function functionBody(code: string, name: string): string {
  const m = new RegExp(`(?:export )?(?:async )?function ${name}[<(]`).exec(code);
  if (!m) throw new Error(`function ${name} is gone — the guard reads it`);
  const rest = code.slice(m.index + m[0].length);
  const end = rest.search(/\r?\n(?:export |async function |function |const |\/\*\*)/);
  return m[0] + (end > 0 ? rest.slice(0, end) : rest);
}

const SELECT = 'g-select';
const REP = 'g-rep';
const who = (role: OrgRole, repGroupIds: string[] | null, runsRepGroups: boolean): ClubTeamWriter => ({ role, repGroupIds, runsRepGroups });

describe('the one rule: who may change this team', () => {
  it('the owner and an admin change any team, whatever its level', () => {
    for (const role of ['owner', 'admin'] as OrgRole[]) {
      assert.equal(mayChangeClubTeam(who(role, null, false), SELECT), true);
      assert.equal(mayChangeClubTeam(who(role, null, false), null), true);
    }
  });
  it('someone who runs Select changes Select’s teams, and nothing else', () => {
    const lead = who('staff', [SELECT], true);
    assert.equal(mayChangeClubTeam(lead, SELECT), true);
    assert.equal(mayChangeClubTeam(lead, REP), false, 'another level’s team');
    assert.equal(mayChangeClubTeam(lead, null), false, 'a team in no level');
    assert.equal(runsSomeLevel(lead), true);
  });
  it('someone who runs two levels changes both', () => {
    const lead = who('staff', [SELECT, REP], true);
    assert.equal(mayChangeClubTeam(lead, SELECT) && mayChangeClubTeam(lead, REP), true);
  });
  it('look only, unlimited Staff, and a treasurer change nothing', () => {
    assert.equal(mayChangeClubTeam(who('staff', [SELECT], false), SELECT), false, 'look only');
    // ⚖ Club seats Stage 3 (owner 3A ruling 2026-12-21): an UNLIMITED member whose session says they run (the
    // `runs_every_level` access key, folded in by the membership read) runs EVERY level's teams, ungrouped ones too. The row's
    // `runs_rep_groups` can never set it for an unlimited member (the database refuses it without a limit).
    assert.equal(mayChangeClubTeam(who('staff', null, true), SELECT), true, 'unlimited Staff who runs every level');
    assert.equal(mayChangeClubTeam(who('staff', null, true), null), true, 'runs every level: a team in no level too');
    assert.equal(mayChangeClubTeam(who('treasurer', null, true), SELECT), false, 'a treasurer never runs every level');
    assert.equal(mayChangeClubTeam(who('staff', null, false), SELECT), false, 'unlimited Staff with Rep teams');
    assert.equal(mayChangeClubTeam(who('treasurer', [SELECT], true), SELECT), false, 'a treasurer never writes (Club Tier Stage 2, Ask 1)');
    assert.equal(mayChangeClubTeam(who('staff', [], true), SELECT), false, 'no levels at all');
    assert.equal(runsSomeLevel(who('staff', [SELECT], false)), false);
    assert.equal(runsSomeLevel(who('admin', null, false)), false, 'an admin is not a level lead');
  });
});

describe('the per-team routes ask the one rule; no inline owner-or-admin copy is left', () => {
  const PER_TEAM = [
    'app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/route.ts',
    'app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/route.ts',
    'app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/[regId]/route.ts',
    'app/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/route.ts',
    'app/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/[docId]/route.ts',
  ];
  it('each one refuses through refuseUnlessMayChangeTeam and holds no role test of its own', () => {
    for (const file of PER_TEAM) {
      const src = readCode(file);
      assert.match(src, /refuseUnlessMayChangeTeam\(/, `${file} asks the one rule`);
      assert.doesNotMatch(src, /role !== 'owner' && ctx!?\.role !== 'admin'\) return forbidden\(\)/, `${file} keeps no inline copy`);
    }
  });
  it('a coach’s invite is approved and declined through the shared resolver (Club seats Stage 5B, ask 3)', () => {
    const invites = readCode('app/api/admin/rep-teams/teams/[teamId]/coaches/invites/[inviteId]/route.ts');
    assert.match(invites, /resolveClubTeam\(req, teamId, \{ write: true \}\)/);
    assert.doesNotMatch(invites, /resolveClubTeam\(req, teamId\)|write: false/, 'no door here is read-only');
    assert.doesNotMatch(invites, /ctx!?\.role [!=]==/, 'no role test of its own');
  });
  it('the shared resolver decides a write by the rule, after the team (and its level) is read', () => {
    const body = functionBody(readCode('lib/club-team-route.ts'), 'resolveClubTeam');
    assert.ok(body.indexOf('clubTeamFor(ctx, teamId)') < body.indexOf('refuseUnlessMayChangeTeam(ctx, t.team)'));
    assert.doesNotMatch(body, /role !== 'owner'/);
    assert.match(functionBody(readCode('lib/club-team-route.ts'), 'refuseUnlessMayChangeTeam'), /mayChangeClubTeam\(ctx, team\.groupId\)/);
    assert.match(functionBody(readCode('lib/club-team-route.ts'), 'refuseTeamOutsideClub'), /refuseUnlessMayChangeTeam\(ctx, team\)/);
  });
  it('the server write flags read the rule', () => {
    assert.match(readCode('app/api/admin/rep-teams/teams/[teamId]/coaches/route.ts'), /canWrite: mayChangeClubTeam\(ctx, team\.groupId\)/);
    // Club seats 5B (ask 3): "Waiting on you" is counted by the approve route's own rule, team by team.
    assert.match(readCode('lib/rep-teams-waiting.ts'), /teams\.filter\(t => mayChangeClubTeam\(ctx, t\.group_id\)\)/);
  });
  it('the screens read the same rule (useClubTeamAccess), never a role list, for a team’s doors', () => {
    for (const file of [
      'app/[orgSlug]/admin/rep-teams/teams/[teamId]/page.tsx',
      'app/[orgSlug]/admin/rep-teams/teams/[teamId]/tryouts/page.tsx',
      'app/[orgSlug]/admin/rep-teams/documents/page.tsx',
    ]) {
      const src = readCode(file);
      assert.match(src, /useClubTeamAccess\(\)/, file);
      assert.doesNotMatch(src, /const canWrite = userRole === 'owner' \|\| userRole === 'admin'/, file);
    }
    assert.match(readCode('lib/use-club-team-access.ts'), /mayChangeClubTeam\(member, teamGroupId\)/);
  });
});

describe('what stays the owner’s and an admin’s', () => {
  const OWNER_ADMIN = [
    'app/api/admin/org/team-links/route.ts',
    'app/api/admin/rep-teams/groups/route.ts',
    'app/api/admin/rep-teams/groups/[groupId]/route.ts',
    'app/api/admin/rep-teams/shared-award-types/route.ts',
    'app/api/admin/rep-teams/shared-award-types/[typeId]/route.ts',
    'app/api/admin/rep-teams/shared-drills/route.ts',
    'app/api/admin/rep-teams/shared-drills/[drillId]/route.ts',
    'app/api/admin/rep-teams/shared-tags/route.ts',
    'app/api/admin/rep-teams/shared-tags/[tagId]/route.ts',
    'app/api/admin/rep-teams/shared-tags/merge/route.ts',
    'app/api/admin/org/coach-settings/route.ts',
    'app/api/admin/rep-teams/dues/send-automated-reminders/route.ts',
  ];
  it('a new team is also for whoever runs EVERY level (Club seats Stage 5, ask 5, owner 2026-12-30), and nobody else', () => {
    const post = readCode('app/api/admin/rep-teams/teams/route.ts');
    assert.match(post, /if \(!mayStartClubTeam\(ctx!\)\) return forbidden\(\);/);
    const may = mayStartClubTeam;
    assert.equal(may(who('owner', null, false)), true, 'the owner');
    assert.equal(may(who('admin', null, false)), true, 'an admin');
    assert.equal(may(who('staff', null, true)), true, 'the head of every level');
    assert.equal(may(who('staff', [SELECT], true)), false, 'a head limited to one level');
    assert.equal(may(who('treasurer', null, true)), false, 'a treasurer');
    assert.equal(may(who('staff', null, false)), false, 'a plain member');
  });
  it('bring in a coach’s team, levels, the shared library, coach settings and the reminder wave keep their own check', () => {
    for (const file of OWNER_ADMIN) {
      assert.match(readCode(file), /role !== 'owner' && ctx!?\.role !== 'admin'\) return/, `${file} keeps owner or admin`);
    }
    assert.match(functionBody(readCode('lib/club-team-route.ts'), 'resolveClubRepTeams'), /opts\.write && ctx\.role !== 'owner' && ctx\.role !== 'admin'/,
      'age groups and labels: owner or admin');
  });
  it('archive and bring back are split out of the details save, owner and admin only', () => {
    const patch = readCode('app/api/admin/rep-teams/teams/[teamId]/route.ts');
    assert.match(patch, /if \(typeof body\.isArchived === 'boolean'\) \{\s*if \(ctx!\.role !== 'owner' && ctx!\.role !== 'admin'\) \{[\s\S]*?archive_owner_admin/);
    const page = readCode('app/[orgSlug]/admin/rep-teams/teams/[teamId]/page.tsx');
    assert.match(page, /const canArchive = runsTheClub;/);
    assert.match(page, /\{canArchive \? \(\s*<>\s*<span>Archiving hides/);
  });
  it('a coach’s two-step reset stays the owner’s and an admin’s (ruling y)', () => {
    const src = readCode('app/api/admin/rep-teams/teams/[teamId]/coaches/[membershipId]/two-step/route.ts');
    assert.ok(src.indexOf("resolveClubTeam(req, teamId, { write: true })") < src.indexOf('CLUB_RESET_VIEWER_ROLES as readonly string[]).includes(ctx.role)'));
  });
  it('a club-wide document template stays theirs; a team’s follows the rule', () => {
    const one = readCode('app/api/admin/rep-teams/document-templates/[templateId]/route.ts');
    assert.match(functionBody(one, 'refuseTemplateChange'), /if \(!teamId\) return ctx\.role === 'owner' \|\| ctx\.role === 'admin' \? null : forbidden\(\);/);
    const create = readCode('app/api/admin/rep-teams/document-templates/route.ts');
    assert.match(create, /\} else if \(ctx!\.role !== 'owner' && ctx!\.role !== 'admin'\) \{\s*return forbidden\(\);/);
  });
  it('someone limited to some levels has no Tags, awards and drills tab, and keeps Setup to read', () => {
    const ids = repTeamsTabs('/x/admin', { clubWide: false }).map(t => t.id);
    assert.deepEqual(ids, ['rt-teams', 'rt-docs', 'rt-past', 'rt-setup']);
    assert.equal(repTeamsTabs('/x/admin').length, 5, 'everyone else has five');
  });
});

describe('Manage member: the limit, Run or Look only, and the programs a limited member never has', () => {
  it('Accounting and Members join Families and Sponsorships (ruling aa)', () => {
    assert.deepEqual([...LIMIT_BARRED_PROGRAMS].sort(), ['fields_permits', 'module_accounting', 'module_families', 'module_members', 'module_sponsorships', 'website_announcements']);
    // ⚖ Club seats Stage 3, rulings 2 and 3 (owner 2026-12-21): People left the list; the two switches joined it.
    assert.ok(!LIMIT_BARRED_PROGRAMS.includes('module_people'));
    for (const m of LIMIT_BARRED_PROGRAMS) {
      assert.equal(programBarredFor(m, 'staff', true), true, `${m} barred for a limited Staff member`);
      assert.equal(programBarredFor(m, 'staff', false), false, `${m} open to an unlimited one`);
      for (const r of ['owner', 'admin', 'treasurer'] as OrgRole[]) assert.equal(programBarredFor(m, r, true), false, `${m} for ${r}`);
    }
    assert.equal(programBarredFor('module_rep_teams', 'staff', true), false);
    assert.ok(LIMIT_BARRED_PROGRAMS.every(m => MEMBER_PROGRAMS.some(p => p.module === m)));
  });
  it('the member PATCH refuses each barred program both ways, and a limit for a role it never narrows', () => {
    const src = readCode('app/api/admin/members/[memberId]/route.ts');
    for (const code of ['accounting_team_limited', 'sponsorships_team_limited', 'families_team_limited', 'members_team_limited']) {
      assert.match(src, new RegExp(`code: '${code}'`));
    }
    assert.match(src, /if \(bodyLimits && GROUP_UNSCOPED_ROLES\.includes\(resultingRole\)\) \{[\s\S]*?limit_for_unscoped_role/);
    assert.match(src, /const clearsLimit = roleChanging && !hasRepGroupIdsUpdate/);
    assert.match(src, /runsAfter = levelIds\.length > 0 && !GROUP_UNSCOPED_ROLES\.includes\(resultingRole\)\s*&& \(hasRunsUpdate \? body\.runsRepGroups === true : runsBefore\);/,
      'Run means nothing without a level or for a role a limit never narrows, and clearing the limit clears it');
    assert.match(src, /'rep_group_scope_changed', \{\s*groupIds: levelIds, levels: [^,]+, runs: runsWrite \?\? runsBefore,/);
  });
  it('the dialog: the fold opens with the row, is absent for owner, admin and treasurer, and sends the Run choice', () => {
    const src = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(src, /initiallyOpen=\{fold === 'rep-teams'\}/);
    assert.match(src, /const canScopeGroups = [^;]*&& !draftNeverLimited;/);
    assert.match(src, /if \(groupsChanged \|\| runsChanged\) body\.runsRepGroups = draftLimit\.length > 0 && runs;/);
    // Stage 2b (call 1) adds the same "absent beats disabled" for Communications on a Look only member.
    assert.match(src, /editable=\{canChangeAccess && \(!barred \|\| a\.canOpen\) && \(!commsLookOnly \|\| a\.canOpen\)\}/, 'no "On" to offer a barred program');
  });
  it('the Members row says who runs or sees which levels', () => {
    assert.equal(LL.runsLevels(['Select']), 'Runs Select');
    assert.equal(LL.seesLevels(['Rep', 'Select']), 'Sees Rep and Select');
    assert.match(readCode('components/admin/kit/club/MembersKit.tsx'), /m\.runsRepGroups \? LEVEL_LEAD_WORDS\.runsLevels\(names\) : LEVEL_LEAD_WORDS\.seesLevels\(names\)/);
  });
});

describe('the auth context carries the Run choice, failing toward Look only', () => {
  it('read beside the limit, never in the membership read every gate makes', () => {
    const auth = readCode('lib/api-auth.ts');
    assert.doesNotMatch(functionBody(auth, 'getAcceptedMember'), /runs_rep_groups/);
    assert.match(auth, /return \{ \.\.\.ctx, role, capabilities, repGroupIds: null, runsRepGroups: false \};/);
  });
  it('someone who runs a level lands on Rep teams; a failed read lands on the hub', () => {
    const src = readCode('lib/user-contexts.ts');
    assert.match(src, /if \(await runsALevel\(member, entitlementOrg\)\) return `\/\$\{slug\}\/admin\/rep-teams`;/);
    assert.match(functionBody(src, 'runsALevel'), /!scopes\.error && \(scopes\.count \?\? 0\) > 0 && !runs\.error && runs\.data\?\.runs_rep_groups === true/);
  });
});

describe('every club-side team change is audited (ruling z)', () => {
  it('each action is on the owner’s log, with a sentence of its own and the team as its "To"', () => {
    for (const a of CLUB_TEAM_AUDIT_ACTIONS) {
      assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(a), `${a} listed`);
      assert.ok(isClubTeamAuditAction(a));
      assert.notEqual(auditChangeSentence(a, { team: 'U13 Select Purple' }), a, `${a} has a sentence`);
    }
    assert.equal(clubTeamAuditTarget({ team: 'U13 Select Purple' }), 'U13 Select Purple');
    assert.equal(clubTeamAuditTarget({ team: null }), 'Every team');
  });
  it('the sentences say what changed', () => {
    assert.equal(auditChangeSentence('club_team_details_changed', { team: 'B', renamedFrom: 'A', changed: ['name', 'label'] }), 'Renamed the team A → B; changed its label');
    assert.equal(auditChangeSentence('club_team_details_changed', { team: 'A', changed: ['level', 'colour'] }), 'Changed the team’s level and colour');
    assert.equal(auditChangeSentence('club_team_added', { team: 'U13 Select Purple' }), 'Added the team');
    assert.equal(auditChangeSentence('club_team_season_started', { season: '2027 Season' }), 'Started the 2027 Season');
    assert.equal(auditChangeSentence('club_team_tryout_changed', { status: 'accepted' }), 'Tryout sign-up accepted onto the roster');
    assert.equal(auditChangeSentence('club_team_coach_invited', { coachRole: 'head_coach' }), 'Invited a head coach');
    assert.equal(auditChangeSentence('rep_group_scope_changed', { levels: ['Select'], runs: true }), 'Limited to Select, runs the teams');
    assert.equal(auditChangeSentence('rep_group_scope_changed', { levels: [], runs: false }), 'No longer limited to some levels');
    assert.equal(auditChangeSentence('rep_group_scope_changed', { groupIds: ['x'] }), 'Levels limit changed', 'a row from before 2a');
  });
  it('each change route writes its row', () => {
    const want: [string, string[]][] = [
      ['app/api/admin/rep-teams/teams/route.ts', ['club_team_added']],
      ['app/api/admin/rep-teams/teams/[teamId]/route.ts', ['club_team_details_changed', 'club_team_archived', 'club_team_restored']],
      ['app/api/admin/rep-teams/teams/[teamId]/seasons/route.ts', ['club_team_season_started', 'club_team_season_closed', 'club_team_season_reopened']],
      ['app/api/admin/rep-teams/teams/[teamId]/program-years/route.ts', ['club_team_season_started']],
      ['app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/route.ts', ['club_team_season_changed']],
      ['app/api/admin/rep-teams/teams/[teamId]/coaches/route.ts', ['club_team_coach_invited']],
      ['app/api/admin/rep-teams/teams/[teamId]/coaches/[membershipId]/route.ts', ['club_team_coach_removed']],
      ['app/api/admin/rep-teams/teams/[teamId]/coaches/invites/[inviteId]/route.ts', ['club_team_invite_resent', 'club_team_invite_withdrawn', 'club_team_assistant_approved', 'club_team_assistant_declined']],
      ['app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/route.ts', ['club_team_tryout_added']],
      ['app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/[regId]/route.ts', ['club_team_tryout_changed']],
      ['app/api/admin/rep-teams/teams/[teamId]/tryout-contact/route.ts', ['club_team_tryout_contact_changed']],
      ['app/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/route.ts', ['club_team_document_added']],
      ['app/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/[docId]/route.ts', ['club_team_document_removed']],
      ['app/api/admin/rep-teams/document-templates/route.ts', ['club_team_template_added']],
      ['app/api/admin/rep-teams/document-templates/[templateId]/route.ts', ['club_team_template_changed', 'club_team_template_removed']],
      // Club Website Stage 8 follow-ups B (2026-12-09): a tournament entry linked to the team, or unlinked.
      ['app/api/admin/teams/rep-team-link/route.ts', ['club_team_tournament_linked', 'club_team_tournament_unlinked']],
    ];
    const seen = new Set<string>();
    for (const [file, actions] of want) {
      const src = readCode(file);
      for (const a of actions) {
        assert.match(src, new RegExp(`auditClubTeam\\([^;]*'${a}'`), `${file} writes ${a}`);
        seen.add(a);
      }
    }
    assert.deepEqual([...seen].sort(), [...CLUB_TEAM_AUDIT_ACTIONS].sort(), 'every listed action has a writer');
  });
  it('the log never looks a team id up as a person', () => {
    const src = readCode('app/api/admin/members/audit/route.ts');
    assert.match(src, /const notAPerson = \(action: string\): boolean => isTeamStructureAuditAction\(action\) \|\| isClubTeamAuditAction\(action\) \|\| isPeopleAuditAction\(action\) \|\| isCampAuditAction\(action\);/);
    assert.match(src, /isClubTeamAuditAction\(r\.action\) \? clubTeamAuditTarget\(payload\)/);
  });
});

describe('the consent IP never reaches a club screen (ruling ac)', () => {
  it('every club tryout answer goes through clubTryoutRow, which drops it', () => {
    assert.match(functionBody(readCode('lib/club-team-audit.ts'), 'clubTryoutRow'), /const \{ consentIp: _ip, \.\.\.rest \} = r;/);
    const list = readCode('app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/route.ts');
    assert.match(list, /registrations: registrations\.map\(clubTryoutRow\)/);
    assert.match(list, /registration: clubTryoutRow\(registration\)/);
    const one = readCode('app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/[regId]/route.ts');
    assert.doesNotMatch(one, /NextResponse\.json\(\{ registration(?:: reg)? \}/, 'no raw registration answered');
    assert.doesNotMatch(readCode('app/[orgSlug]/admin/rep-teams/teams/[teamId]/tryouts/page.tsx'), /consentIp/, 'nor exported');
  });
});

describe('a lead’s screens', () => {
  it('another level’s team names itself and its level; another club’s stays not found (ruling ab)', () => {
    const route = readCode('lib/club-team-route.ts');
    const clubTeamFor = functionBody(route, 'clubTeamFor');
    assert.ok(clubTeamFor.indexOf("{ status: 404 }") < clubTeamFor.indexOf('notYourLevel(ctx, team)'), 'another club: 404 first');
    assert.match(functionBody(route, 'notYourLevel'), /code: 'not_your_level'/);
    assert.equal(LL.notYourLevelHeading('Milton Bats U15 Rep White', 'Rep'), 'Milton Bats U15 Rep White is in Rep');
    assert.equal(LL.backToYourTeams(['Select']), 'Back to Select’s teams');
  });
  it('the orientation line, run and look', () => {
    assert.equal(LL.orientRun(['Select']).lead, 'You run Select.');
    assert.equal(LL.orientRun(['Rep', 'Select']).lead, 'You run Rep and Select.');
    assert.equal(LL.orientLook(['Select']).lead, 'You see Select’s teams.');
    assert.equal(levelList(['A', 'B', 'C']), 'A, B and C');
    assert.match(readCode('components/admin/kit/club/ClubHubKit.tsx'), /<LevelOrientation \/>/);
    assert.match(readCode('app/[orgSlug]/admin/rep-teams/page.tsx'), /<LevelOrientation levels=/);
  });
  it('Rep teams: their count, the club’s figure, no plan, no No level', () => {
    const src = readCode('app/[orgSlug]/admin/rep-teams/page.tsx');
    assert.match(src, /const seesMoney = canOpen\('module_accounting'\) \|\| runsLevels \|\| runsEvery;/);
    // Team Structure Stage 3b: the season is said once in its own line (ruling e), so the count no longer carries it.
    assert.match(src, /: limited \? LL\.teamCount\(active\.length, levels\.map\(l => l\.name\)\)/);
    // No level reaches a lead's Level pill only through a team with no level, and the route never sends one to a lead:
    // getRepTeams narrows to their levels before anything is ordered (tests/unit/team-order-guard.test.ts pins it).
    assert.match(src, /useLevelFilter\('rep-teams', orgId, user\?\.id, \{\s*rows: teams, placeOf, isArchived: archivedOf, levels,/);
    assert.equal(LL.teamCount(10, ['Select']), '10 teams in Select');
  });
  it('the team page reads the club’s figure with no way into the account, and stops promising money powers', () => {
    const route = readCode('app/api/admin/rep-teams/teams/[teamId]/route.ts');
    assert.match(route, /const withClubRead = movesMoney \|\| runsSomeLevel\(ctx!\)/);
    assert.match(route, /if \(!mayChangeClubTeam\(ctx!, groupId\)\) \{/, 'a team moves only into a level the member may change');
    assert.match(route, /opensAccount: movesMoney,/);
    const page = readCode('app/[orgSlug]/admin/rep-teams/teams/[teamId]/page.tsx');
    assert.match(page, /href=\{read\.opensAccount \? /);
    assert.match(page, /\{movesMoney && <li>Allocations and payment-request decisions<\/li>\}/);
  });
  it('a level someone is limited to is never deleted (their limit would vanish and read as every level)', () => {
    const src = readCode('app/api/admin/rep-teams/groups/[groupId]/route.ts');
    assert.ok(src.indexOf("code: 'level_has_people'") > 0 && src.indexOf("code: 'level_has_people'") < src.indexOf('await deleteRepTeamGroup('));
    assert.equal(LL.levelHasPeople('Select', ['Dana Whitfield']), 'Can’t delete Select yet. Dana Whitfield is limited to it. Change their levels in Manage member first.');
  });
});

describe('/review fixes (2026-12-04)', () => {
  it('a limited member reads every barred capability Off where it OPENS, whatever the stored row says', async () => {
    const { capabilitiesForLimited, LIMIT_BARRED_CAPS } = await import('../../lib/member-access.ts');
    const caps = capabilitiesForLimited({ module_members: true, module_accounting: true, manage_members: true, module_rep_teams: true });
    for (const c of LIMIT_BARRED_CAPS) assert.equal(caps[c], false, c);
    assert.equal(caps.module_rep_teams, true, 'everything else is untouched');
    const auth = readCode('lib/api-auth.ts');
    assert.match(auth, /capabilities: repGroupIds \? capabilitiesForLimited\(capabilities\) : capabilities/);
    assert.match(functionBody(auth, 'requireCapability'), /if \(LIMIT_BARRED_CAPS\.includes\(cap\) && !GROUP_UNSCOPED_ROLES\.includes\(data\.role as OrgRole\)\)/);
  });
  it('the member PATCH writes fail closed: Run off first, the member row, the levels, Run on last; the audit after', () => {
    const src = readCode('app/api/admin/members/[memberId]/route.ts');
    const off = src.indexOf('if (runsWrite === false) {');
    const row = src.indexOf("  if (Object.keys(update).length > 0) {\n    const { data: written, error } = await supabaseAdmin");
    const levels = src.indexOf('const rows = newGroupIds.map(gid => ({ member_id: memberId, group_id: gid }));');
    const on = src.indexOf('if (runsWrite === true) {');
    const audit = src.indexOf("'rep_group_scope_changed', {");
    assert.ok(off > 0 && off < row && row < levels && levels < on && on < audit, 'the write order');
    assert.match(src, /code: 'bad_levels'/, 'a limit that is not a list is refused before any write');
    assert.match(src, /\(GROUP_UNSCOPED_ROLES\.includes\(resultingRole\) \|\| GROUP_UNSCOPED_ROLES\.includes\(target\.role as OrgRole\)\)/,
      'a role change into OR out of owner/admin/treasurer clears a stale limit');
    // Stage 3a: the Run choice is read with the level fact, and a failed read stops the save before any write.
    assert.match(src, /if \(limitErr\) return NextResponse\.json\(\{ error: limitErr\.message \}, \{ status: 500 \}\);/, 'an unreadable Run choice is never written');
  });
  it('the permits "dates taken" notice never names another level’s team', () => {
    assert.match(functionBody(readCode('lib/permit-dates-off.ts'), 'describeDatesOffTaken'), /\{ \.\.\.b, ownerName: 'A team' \}/);
  });
  it('a treasurer or unlimited Staff gets a plain refusal; "Your access changed" is for a limited member', () => {
    assert.match(functionBody(readCode('lib/club-team-route.ts'), 'refuseUnlessMayChangeTeam'), /if \(!ctx\.repGroupIds\) return forbidden\(\);/);
  });
  it('whoever limits someone also turns off the programs a limited member can\u2019t hold, in the same save (owner 2026-12-19)', () => {
    const src = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(src, /const canScopeGroups = canManage && !targetIsOwner && !isSelf/);
    assert.match(src, /if \(!canChangeAccess\) return caps;[\s\S]*?if \(draftLimited\) \{\s*for \(const m of LIMIT_BARRED_CAPS\)/, 'the draft reads them Off for anyone who can change access');
    assert.doesNotMatch(src, /limitNeedsOwner/, 'nobody is sent to the owner for it any more');
  });
  it('a member manager who doesn\u2019t open Rep teams still reads the levels list for the picker; writing levels keeps its gate', () => {
    const route = readCode('app/api/admin/rep-teams/groups/route.ts');
    const get = route.slice(route.indexOf('export const GET'), route.indexOf('export const POST'));
    assert.match(get, /hasCapability\(ctx\.role, ctx\.capabilities, 'manage_members'\) && hasModuleEntitlement\(ctx\.org, 'module_rep_teams'\)\s*\? null : gate\(ctx\)/);
    assert.match(route.slice(route.indexOf('export const POST')), /const err = gate\(ctx\);/);
  });
});
