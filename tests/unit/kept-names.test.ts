import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  KEPT_NAMES_KEY, closedPlaceholderEmail, isClosedPlaceholderEmail, keptNameFor, keptNamesOf, recordPersonName, shownEmail, withKeptNames,
} from '../../lib/kept-names.ts';
import { functionBody, readCode } from './_source-code.ts';

/**
 * Close my account §6.4 (⚖ owner 2026-12-14): a club's records show the last name the club knew a person by — never their
 * email address — for a closed account and a removed member alike. The rule is `recordPersonName`; this file holds it, holds
 * every record reader the Stage 2 census found to it, and holds the two removals to keeping the name BEFORE the row goes.
 */

describe('the one rule for a record\'s "who" (§6.4)', () => {
  it('a member: the club\'s name, else their own account name', () => {
    assert.equal(recordPersonName({ isMember: true, clubName: 'Coach Rob', keptName: 'Old', accountName: 'Rob Cowan' }), 'Coach Rob');
    assert.equal(recordPersonName({ isMember: true, clubName: '  ', keptName: null, accountName: 'Rob Cowan' }), 'Rob Cowan');
  });

  it('no member row: the name the club last knew them by, else null — NEVER an address, NOR the self-written account name', () => {
    assert.equal(recordPersonName({ isMember: false, clubName: null, keptName: 'Coach Rob', accountName: 'Rob Cowan' }), 'Coach Rob');
    // user_metadata is the person's own to rewrite: a removed person must not choose what the club's records call them.
    assert.equal(recordPersonName({ isMember: false, clubName: null, keptName: null, accountName: 'Rob Cowan' }), null);
    assert.equal(recordPersonName({ isMember: false, clubName: null, keptName: null, accountName: null }), null);
  });

  it('no resolver prints an address for a person with no membership: every input that could be one never comes back', () => {
    // The rule takes no email at all; a name field that somehow holds an address is still only a name field. What a caller
    // could leak is the placeholder: shownEmail never hands it back.
    assert.equal(shownEmail(closedPlaceholderEmail('abc')), null);
    assert.equal(shownEmail('pat@example.com'), 'pat@example.com');
    assert.ok(isClosedPlaceholderEmail('closed-1@CLOSED.INVALID'));
  });

  it('kept names are cleaned (control and bidi characters, 60 characters) and never erased by a blank', () => {
    const md = { [KEPT_NAMES_KEY]: { 'org-a': 'Coach‮ Rob', 'org-b': 42 } };
    assert.deepEqual(keptNamesOf(md), { 'org-a': 'Coach Rob' });
    const next = withKeptNames(md, { 'org-a': '', 'org-c': 'x'.repeat(80) });
    assert.equal(next['org-a'], 'Coach Rob', 'a blank never erases a kept name (a resumed wipe cannot lose one)');
    assert.equal(next['org-c'].length, 60);
    assert.equal(keptNameFor({}, 'org-a'), null);
  });
});

describe('every record reader the census found follows the rule (Stage 2 name census)', () => {
  it('resolveCoachUserIdentities / resolvePersonNamer: a non-member never falls back to the email', () => {
    const db = readCode('lib/db.ts');
    const identities = functionBody(db, 'resolveCoachUserIdentities');
    assert.match(identities, /recordPersonName\(/);
    assert.match(identities, /keptNameFor\(/);
    assert.match(identities, /email: shownEmail\(/);
    const namer = functionBody(db, 'resolvePersonNamer');
    assert.match(namer, /isMember \? shownEmail\(found\.email\) : null/, 'only a CURRENT member reads as an address');
    assert.doesNotMatch(namer, /\?\? identities\.get\(id\)\?\.email/);
  });

  it('getOrgMemberDisplayNames reads the kept name for someone with no row', () => {
    const body = functionBody(readCode('lib/db.ts'), 'getOrgMemberDisplayNames');
    assert.match(body, /recordPersonName\(/);
    assert.match(body, /getAccountDisplayNames\(lookups, orgId\)/);
  });

  it('memberDisplayName: a non-member gets the rule, never getUserDisplayName (which ends in the email)', () => {
    const body = functionBody(readCode('lib/member-names.ts'), 'memberDisplayName');
    assert.match(body, /if \(!member\)/);
    assert.match(body, /recordPersonName\(/);
    assert.doesNotMatch(body, /getUserDisplayName/);
  });

  // The smaller readers: each names a person on a club record who may have left. None may fall back to `.email`.
  const READERS: Record<string, RegExp> = {
    'app/api/admin/members/audit/route.ts': /recordPersonName\(/,
    'app/api/admin/payouts/route.ts': /memberDisplayName\(orgId, userId\)/,
    'app/api/admin/payouts/list/route.ts': /memberDisplayName\(ctx\.org\.id, answererId\)/,
    'app/api/admin/house-league/seasons/[seasonId]/publish/route.ts': /memberDisplayName\(ctx!\.org\.id, result\.published_by\)/,
    'app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/coaches/route.ts': /getOrgMemberDisplayNames\(/,
    'lib/chat-service.ts': /shownEmail\(data\?\.user\?\.email\)/,
  };
  for (const [file, pattern] of Object.entries(READERS)) {
    it(`${file} names a former member by the rule`, () => {
      const code = readCode(file);
      assert.match(code, pattern);
      assert.doesNotMatch(code, /full_name as string \| undefined\) \?\? \w+\?*\.?\w*\??\.email/, 'a full_name ?? email fallback is back');
    });
  }
});

describe('a removal keeps the club\'s name BEFORE the row goes (§6.4, the owner\'s ruling on removed members)', () => {
  it('Remove member (the member route\'s DELETE, account kept) and Leave the club, through the one helper', () => {
    // Club seats Stage 3C: the membership-only removal moved to one helper both doors call.
    const helper = readCode('lib/member-removal-server.ts');
    const keep = helper.indexOf('keepClubNameBeforeRemoval(userId, org.id)');
    const del = helper.indexOf(".from('organization_members')\n    .delete()");
    assert.ok(keep > 0 && del > 0 && keep < del, 'the name is kept before the membership row is deleted');
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'), /removeMembershipKeepAccount\(org, memberId, target\.user_id/);
    assert.match(readCode('app/api/admin/members/step-down/route.ts'), /removeMembershipKeepAccount\(/);
  });

  it('the coach clean-up that deletes a guest coach\'s club row', () => {
    const body = functionBody(readCode('lib/coach-membership.ts'), 'cleanupOrphanedGuestOrgMembership');
    const keep = body.indexOf('keepClubNameBeforeRemoval(userId, orgId)');
    const del = body.indexOf('.delete()');
    assert.ok(keep > 0 && del > 0 && keep < del);
  });

  it('the kept names live in app_metadata (the person cannot rewrite them), never user_metadata', () => {
    const server = readCode('lib/kept-names-server.ts');
    assert.match(server, /updateUserById\(userId, \{ app_metadata: \{ \[KEPT_NAMES_KEY\]: after \} \}\)/);
    assert.doesNotMatch(server, /user_metadata: \{/);
  });
});
