/**
 * CLUB SEATS STAGE 3, SESSION 3A — MANAGE MEMBER (rulings 2, 3, 11 and 13, owner 2026-12-21; the drawing's Manage tab).
 * What must not drift:
 *
 *   1. THE TWO SWITCH ROWS are listed for staff below Admin (never the owner, an admin or a coach), and Fields and permits
 *      says it can't be given to a league admin or registrar (`switchBarredForRole`).
 *   2. COMMUNICATIONS is offered to a member who holds Website and announcements or runs every level, and not to plain
 *      unlimited staff.
 *   3. THE MEMBER PATCH refuses both switches for a member limited to some levels, Fields and permits for the league roles,
 *      drops "runs every level" the moment a member is limited or becomes a role a limit can't narrow, and no longer refuses
 *      People or its saved files for a limited member.
 *   4. NO TWO-STEP STATUS below Admin: the list and the Manage line are the owner's and admins'.
 *   5. THE DIALOG builds to the drawing: captions, the barred reasons, the website turn-on, and the Every level Run choice.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  whatTheyCanOpen, switchBarredForRole, writesWithoutASeat, runsEveryLevelGrant, SEAT_SWITCHES, LIMIT_BARRED_CAPS,
} from '../../lib/member-access.ts';
import { looksAfterFields, looksAfterWebsite } from '../../lib/club-switches.ts';
import { CLUB_SEATS_WORDS as CS } from '../../lib/club-seats-words.ts';
import { LEVEL_LEAD_WORDS as LL } from '../../lib/level-lead-words.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgRole } from '../../lib/types.ts';
import { readCode } from './_source-code.ts';

const CLUB: EntitlementOrg = { planId: 'club', subscriptionStatus: 'active', enabledAddons: [] };
const rowsOf = (role: OrgRole, capabilities: Record<string, boolean> | null = null, limited = false) =>
  whatTheyCanOpen({ role, capabilities }, CLUB, { limited });
const row = (role: OrgRole, cap: string, capabilities: Record<string, boolean> | null = null, limited = false) =>
  rowsOf(role, capabilities, limited).find(r => r.module === cap);

describe('Club seats 3A: the two switch rows (ruling 3)', () => {
  it('are listed for staff and the other roles below Admin, and never for the owner, an admin or a coach', () => {
    for (const role of ['staff', 'treasurer', 'league_admin', 'league_registrar'] as OrgRole[]) {
      for (const cap of SEAT_SWITCHES) assert.ok(row(role, cap), `${role} lists ${cap}`);
    }
    for (const role of ['owner', 'admin', 'coach'] as OrgRole[]) {
      for (const cap of SEAT_SWITCHES) assert.equal(row(role, cap), undefined, `${role} never lists ${cap}`);
    }
  });

  it('read Off for staff until given, and On once given', () => {
    assert.equal(row('staff', 'fields_permits')?.canOpen, false);
    assert.equal(row('staff', 'fields_permits', { fields_permits: true })?.canOpen, true);
    assert.equal(row('staff', 'website_announcements', { website_announcements: true })?.canOpen, true);
    assert.equal(looksAfterFields({ role: 'staff', capabilities: { fields_permits: true } }), true);
    assert.equal(looksAfterWebsite({ role: 'staff', capabilities: { website_announcements: true }, limited: true }), false, 'never limited');
  });

  it('Fields and permits is barred for a league admin or registrar, whatever is stored; the website switch is not', () => {
    for (const role of ['league_admin', 'league_registrar'] as OrgRole[]) {
      assert.equal(switchBarredForRole(role, 'fields_permits'), true, role);
      assert.equal(switchBarredForRole(role, 'website_announcements'), false, role);
      assert.equal(row(role, 'fields_permits', { fields_permits: true })?.canOpen, false, `${role} stray grant is inert`);
    }
    for (const role of ['staff', 'treasurer', 'admin', 'owner'] as OrgRole[]) {
      assert.equal(switchBarredForRole(role, 'fields_permits'), false, role);
    }
  });

  it('are in the limit-barred list, so Manage offers no "On" for a limited member', () => {
    for (const cap of SEAT_SWITCHES) assert.ok(LIMIT_BARRED_CAPS.includes(cap));
    assert.equal(row('staff', 'fields_permits', { fields_permits: true }, true)?.canOpen, false);
    assert.equal(row('staff', 'website_announcements', { website_announcements: true }, true)?.canOpen, false);
  });
});

describe('Club seats 3A: Communications for a member below the board who still writes to families (ruling 11)', () => {
  it('is offered for a website holder and for a member who runs every level, not for plain unlimited staff', () => {
    assert.ok(!row('staff', 'module_communications'), 'plain unlimited staff');
    assert.ok(row('staff', 'module_communications', { website_announcements: true }), 'website holder');
    assert.ok(row('staff', 'module_communications', { runs_every_level: true, module_rep_teams: true }), 'runs every level');
    assert.ok(row('staff', 'module_communications', null, true), 'a level lead keeps today\u2019s row');
    assert.equal(writesWithoutASeat({ role: 'staff', capabilities: null }, false), false);
    assert.equal(writesWithoutASeat({ role: 'staff', capabilities: { runs_every_level: true, module_rep_teams: true } }, false), true);
    assert.equal(writesWithoutASeat({ role: 'staff', capabilities: { runs_every_level: true, module_rep_teams: true } }, true), false, 'limited: the row\u2019s Run is theirs');
  });

  it('runs every level needs Rep teams and a role a limit can narrow', () => {
    assert.equal(runsEveryLevelGrant('staff', { runs_every_level: true }), false, 'no Rep teams');
    assert.equal(runsEveryLevelGrant('staff', { runs_every_level: true, module_rep_teams: true }), true);
    for (const role of ['owner', 'admin', 'treasurer', 'coach'] as OrgRole[]) {
      assert.equal(runsEveryLevelGrant(role, { runs_every_level: true, module_rep_teams: true }), false, role);
    }
  });
});

describe('Club seats 3A: the member PATCH', () => {
  const src = readCode('app/api/admin/members/[memberId]/route.ts');

  it('refuses both switches for a member limited to some levels, and no longer refuses People or its files', () => {
    assert.match(src, /fields_permits: \{ error: SWITCH_LIMITED_REFUSAL, code: 'fields_team_limited' \}/);
    assert.match(src, /website_announcements: \{ error: SWITCH_LIMITED_REFUSAL, code: 'website_team_limited' \}/);
    assert.match(src, /const SWITCH_LIMITED_REFUSAL = 'Can\u2019t be given to a member limited to some levels\.';/);
    assert.doesNotMatch(src, /people_team_limited/);
    assert.doesNotMatch(src, /\bmodule_people: \{ error/);
    assert.match(src, /LIMIT_BARRED_CAPS\.filter\(m => hasCapability\(resultingRole, resultingCaps, m\)\)/, 'the same both-ways check');
  });

  it('refuses a new Fields and permits grant for a league admin or registrar, and drops a stale one in the same write', () => {
    assert.match(src, /FIELDS_SWITCH_BARRED_ROLES as readonly string\[\]\)\.includes\(resultingRole\) && resultingCaps\?\.fields_permits === true/);
    assert.match(src, /code: 'fields_league_role'/);
    assert.match(src, /dropKeys\.push\('fields_permits'\)/);
  });

  it('clears runs_every_level when the member becomes limited or a role a limit can\u2019t narrow, and refuses a new one there', () => {
    assert.match(src, /GROUP_UNSCOPED_ROLES\.includes\(resultingRole\) \|\| resultingRole === 'coach' \|\| resultingRole === 'official'\s*\|\| \(hasRepGroupIdsUpdate \? bodyLimits : await limitedToSomeGroups\(memberId\)\)/);
    assert.match(src, /code: 'runs_every_level_barred'/);
    assert.match(src, /dropKeys\.push\('runs_every_level'\)/);
    assert.match(src, /resultingCaps = withoutKeys\(resultingCaps, dropKeys\);\s*update\.capabilities = resultingCaps;/);
  });

  it('writes capabilities_changed whenever a capabilities key moved, the new keys included, and leaves the write order alone', () => {
    assert.match(src, /'capabilities_changed', \{\s*before: target\.capabilities \?\? null, after: update\.capabilities \?\? null, role: resultingRole,/);
    assert.match(src, /const capsMoved = \[\.\.\.new Set\(\[\.\.\.Object\.keys\(storedCaps\), \.\.\.Object\.keys\(savedCaps\)\]\)\]/);
  });

  // Session 3B: the invite writes a choice's starting set (lib/invite-choices.ts), which tests/unit/invite-choices.test.ts runs
  // through LIMIT_BARRED_CAPS itself; the route still keeps no list of its own to drift.
  it('the invite route has no limit-barred list of its own to drift', () => {
    assert.doesNotMatch(readCode('app/api/admin/members/invite/route.ts'), /LIMIT_BARRED/);
  });
});

describe('Club seats 3A: no two-step status below Admin (the census, pinned)', () => {
  it('the Members list sends the two-step field to owners and admins only', () => {
    const list = readCode('app/api/admin/members/route.ts');
    assert.match(list, /const seesTwoStep = viewer\?\.role === 'owner' \|\| viewer\?\.role === 'admin';/);
    assert.match(list, /\.\.\.\(seesTwoStep \? \{ twoStep \} : \{\}\)/);
  });
  it('the Manage line\u2019s route refuses everyone but an owner or admin, and the dialog asks only them', () => {
    assert.match(readCode('app/api/admin/members/[memberId]/two-step/route.ts'), /if \(!\['owner', 'admin'\]\.includes\(ctx\.role\)\) return \{ response: forbidden\(\) \};/);
    assert.match(readCode('components/admin/kit/club/ManageMemberDialog.tsx'), /const seesTwoStep = \(viewerRole === 'owner' \|\| viewerRole === 'admin'\)/);
  });
});

describe('Club seats 3A: the Manage member dialog builds to the drawing', () => {
  const dlg = readCode('components/admin/kit/club/ManageMemberDialog.tsx');

  it('the words are the drawing\u2019s', () => {
    assert.equal(CS.fieldsRow, 'Change permits and venues, close a place, hand out field time in Schedules');
    assert.equal(CS.websiteRow, 'Edit the site\u2019s pages, look and notice, and email every family. Turning it on opens Public site and Communications for them. The web address and the on/off switch stay with the owner.');
    assert.equal(CS.limitedBar, 'Can\u2019t be given to a member limited to some levels.');
    assert.equal(CS.fieldsLimitedLine, 'It reaches every venue and every booking in the club.');
    assert.equal(CS.websiteLimitedLine, 'It emails every family in the club.');
    assert.equal(CS.commsWebsiteRow, 'Every family, through Website and announcements below');
    assert.equal(CS.commsRunsEveryRow, 'Every level\u2019s families and coaches');
    assert.equal(CS.filesLine, 'Each open is written on the owner\u2019s Audit log first.');
    assert.equal(CS.peopleLimitedRow(['Select']), 'Select\u2019s coaches only: the coaches of Select\u2019s teams, and their document dates');
    assert.equal(CS.peopleLimitedRow(['Select', 'Junior']), 'Coaches of Select and Junior only: the coaches of the teams in Select and Junior, and their document dates');
    assert.equal(LL.runsEveryLevel, 'Runs every level');
    for (const text of Object.values(CS).flatMap(v => (typeof v === 'string' ? [v] : [v(['Select', 'Junior'] as never), v(['Select'] as never)] as string[]))) {
      assert.doesNotMatch(String(text), /\bseats?\b/i, 'the product never says "seat" for a switch');
    }
  });

  it('People is no longer a barred row; the switches say why and stay where they are in the list', () => {
    assert.doesNotMatch(dlg, /module_people: PEOPLE_WORDS\.member\.limitedRow/);
    assert.match(dlg, /const barred = leagueBarred \|\| programBarredFor\(a\.module, role, draftLimited\);/);
    assert.match(dlg, /leagueBarred \? CS\.fieldsLeagueBar/);
    assert.match(dlg, /const isBarred = \(a: ProgramAccess\) => programBarredFor\(a\.module, role, true\) && !isSwitch\(a\.module\);/);
  });

  it('turning Website and announcements on turns Public site and Communications on in the draft', () => {
    assert.match(dlg, /if \(on && a\.module === 'website_announcements'\) \{\s*setCap\('module_public_site', true\);\s*setCap\('module_communications', true\);/);
  });

  it('Every level has the Run choice, saved as runs_every_level, and Only these levels clears it in the draft', () => {
    assert.match(dlg, /name="every-level-run" checked=\{runsEvery\} onChange=\{\(\) => setCap\('runs_every_level', true\)\}/);
    assert.match(dlg, /if \(draftLimited \|\| draftNeverLimited\) delete next\.runs_every_level;/);
    assert.match(dlg, /FIELDS_SWITCH_BARRED_ROLES as readonly string\[\]\)\.includes\(role\)\) delete next\.fields_permits;/);
  });

  it('the Members row says a runs-every-level member runs every level', () => {
    assert.match(readCode('components/admin/kit/club/MembersKit.tsx'), /runsEveryLevelGrant\(m\.role, m\.capabilities\)\) return LEVEL_LEAD_WORDS\.runsEveryLevel;/);
  });
});
