import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { describeOverrideChange } from '../../lib/member-audit.ts';
import { runsEveryLevelGrant, LIMIT_BARRED_CAPS, LIMIT_BARRED_PROGRAMS } from '../../lib/member-access.ts';
import { runsEveryLevel, mayChangeClubTeam } from '../../lib/club-team-access.ts';
import { looksAfterFields, looksAfterWebsite, switchOfferedTo } from '../../lib/club-switches.ts';

/**
 * CLUB SEATS STAGE 3, SESSION 3A — the core rules (owner rulings 2026-12-21, plan CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 3).
 * The doors that read them are pinned in club-seats-fields-switch, club-seats-website-switch, club-seats-people-scope and
 * club-seats-manage; this file holds the shared answers they all ask.
 */
describe('the two switches: owner and admin by role, a grant for anyone else, never a limited member', () => {
  it('Fields and permits', () => {
    assert.equal(looksAfterFields({ role: 'owner', capabilities: null }), true);
    assert.equal(looksAfterFields({ role: 'admin', capabilities: { fields_permits: false } }), true, 'an admin keeps every door, whatever an override says');
    assert.equal(looksAfterFields({ role: 'staff', capabilities: null }), false);
    assert.equal(looksAfterFields({ role: 'staff', capabilities: { fields_permits: true } }), true);
    assert.equal(looksAfterFields({ role: 'staff', capabilities: { fields_permits: true }, limited: true }), false, 'barred for a limited member');
    assert.equal(looksAfterFields({ role: 'league_admin', capabilities: { fields_permits: true } }), false, 'owner 2026-12-21: never a league admin');
    assert.equal(looksAfterFields({ role: 'league_registrar', capabilities: { fields_permits: true } }), false);
    assert.equal(looksAfterFields({ role: 'coach', capabilities: { fields_permits: true } }), false);
  });
  it('Website and announcements', () => {
    assert.equal(looksAfterWebsite({ role: 'staff', capabilities: { website_announcements: true } }), true);
    assert.equal(looksAfterWebsite({ role: 'league_admin', capabilities: { website_announcements: true } }), true, 'the league bar is the fields switch only');
    assert.equal(looksAfterWebsite({ role: 'staff', capabilities: { website_announcements: true }, limited: true }), false);
    assert.equal(switchOfferedTo('admin', 'website_announcements'), false, 'an admin holds it by role; Manage offers no row');
  });
  it('both are on the limited bar; People and its files are not (ruling 2)', () => {
    assert.ok(LIMIT_BARRED_PROGRAMS.includes('fields_permits') && LIMIT_BARRED_PROGRAMS.includes('website_announcements'));
    assert.ok(!LIMIT_BARRED_CAPS.includes('module_people') && !LIMIT_BARRED_CAPS.includes('people_files'));
  });
});

describe('runs every level (owner 3A ruling 2026-12-21: in access, no database change)', () => {
  it('only an unlimited member below the board seats, with Rep teams', () => {
    assert.equal(runsEveryLevelGrant('staff', { runs_every_level: true, module_rep_teams: true }), true);
    assert.equal(runsEveryLevelGrant('staff', { runs_every_level: true }), false, 'needs Rep teams');
    assert.equal(runsEveryLevelGrant('treasurer', { runs_every_level: true, module_rep_teams: true }), false, 'a treasurer never writes a team');
    assert.equal(runsEveryLevelGrant('admin', { runs_every_level: true }), false, 'an admin runs by role, not by this key');
    assert.equal(runsEveryLevelGrant('coach', { runs_every_level: true, module_rep_teams: true }), false);
  });
  it('the team rule reads it only with no level limit', () => {
    assert.equal(runsEveryLevel({ role: 'staff', repGroupIds: null, runsRepGroups: true }), true);
    assert.equal(runsEveryLevel({ role: 'staff', repGroupIds: ['g1'], runsRepGroups: true }), false, 'a limited member runs their own levels only');
    assert.equal(mayChangeClubTeam({ role: 'staff', repGroupIds: ['g1'], runsRepGroups: true }, 'g2'), false);
  });
});

describe('the owner’s Audit log names the new keys (the walk trace found them filed as "tournament controls")', () => {
  it('Open saved files and Run the teams at every level', () => {
    assert.deepEqual(describeOverrideChange({}, { people_files: true }), ['Open saved files turned on']);
    assert.deepEqual(describeOverrideChange({ runs_every_level: true }, {}), ['Run the teams at every level back to the role’s default']);
    assert.deepEqual(describeOverrideChange({}, { fields_permits: true }), ['Fields and permits turned on']);
    assert.deepEqual(describeOverrideChange({}, { website_announcements: false }), ['Website and announcements turned off']);
  });
});

describe('/review 2026-12-21: never a volunteer, never a role the product does not know', () => {
  it('the switches and "every level" are inert for a volunteer (Manage offers them no programs)', () => {
    assert.equal(switchOfferedTo('official', 'website_announcements'), false);
    assert.equal(switchOfferedTo('official', 'fields_permits'), false);
    assert.equal(looksAfterWebsite({ role: 'official', capabilities: { website_announcements: true } }), false);
    assert.equal(looksAfterFields({ role: 'official', capabilities: { fields_permits: true } }), false);
    assert.equal(runsEveryLevelGrant('official', { runs_every_level: true, module_rep_teams: true }), false);
  });
  it('an unknown role string answers no instead of throwing', () => {
    assert.equal(looksAfterFields({ role: 'stranger', capabilities: null }), false);
    assert.equal(looksAfterWebsite({ role: 'stranger', capabilities: { website_announcements: true } }), false);
    assert.equal(runsEveryLevelGrant('stranger' as never, { runs_every_level: true, module_rep_teams: true }), false);
  });
});
