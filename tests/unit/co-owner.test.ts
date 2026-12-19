/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CLUB OWNER MAKES AN ADMIN A CO-OWNER — Close my account, Stage 3 A (CLOSE_MY_ACCOUNT_PLAN.md §2 ruling 1, §6.1; §10
 * test 7, the co-owner half; the engine's half — the last owner refused with both ways out, and the re-count — is in
 * tests/unit/account-close.test.ts).
 *
 * The rule is pure (lib/co-owner.ts); the route (app/api/admin/members/[memberId]/co-owner/route.ts) is held by its source:
 * owner-only from the auth context's ACTIVE membership, the target read by id AND this organization (a non-member reads as
 * not found), the account checks (an open closure; an unreachable account) and the two-step code all before the one
 * conditional write, which never demotes the caller.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CO_OWNER_REFUSAL, CO_OWNER_STATUS, coOwnerCallerRefusal, coOwnerTargetRefusal, type CoOwnerTarget,
} from '../../lib/co-owner.ts';

const ROUTE = 'app/api/admin/members/[memberId]/co-owner/route.ts';
const read = (p: string) => readFileSync(p, 'utf8');
const CALLER = 'owner-1';
const row = (over: Partial<NonNullable<CoOwnerTarget>>): CoOwnerTarget => ({ role: 'admin', status: 'active', user_id: 'admin-1', ...over });

describe('test 7 · only an owner, only of a club', () => {
  it('a caller who is not an owner is refused (owner-only); an admin never promotes anyone', () => {
    for (const role of ['admin', 'treasurer', 'staff', 'coach', 'official', null]) {
      assert.equal(coOwnerCallerRefusal(role, false), 'owner_only', String(role));
    }
    assert.equal(coOwnerCallerRefusal('owner', false), null);
    assert.equal(CO_OWNER_STATUS.owner_only, 403);
  });

  it('a coach team\'s own organization has no co-owners (its owner hands the team over instead, §6.2)', () => {
    assert.equal(coOwnerCallerRefusal('owner', true), 'not_a_club');
  });
});

describe('test 7 · only an active admin of the same club', () => {
  it('an active admin is accepted', () => {
    assert.equal(coOwnerTargetRefusal(row({}), CALLER), null);
  });

  it('a non-member is refused: a row from another club reads as null (read by id AND organization), as does a row with no account', () => {
    assert.equal(coOwnerTargetRefusal(null, CALLER), 'not_a_member');
    assert.equal(coOwnerTargetRefusal(row({ user_id: null }), CALLER), 'not_a_member');
    assert.equal(CO_OWNER_STATUS.not_a_member, 404);
  });

  it('anyone but an active admin is refused, each in its own words', () => {
    assert.equal(coOwnerTargetRefusal(row({ role: 'coach' }), CALLER), 'not_an_admin');
    for (const role of ['treasurer', 'staff', 'official', 'league_admin', 'league_registrar']) {
      assert.equal(coOwnerTargetRefusal(row({ role }), CALLER), 'not_an_admin', role);
    }
    assert.equal(coOwnerTargetRefusal(row({ status: 'invited' }), CALLER), 'invited');
    assert.equal(coOwnerTargetRefusal(row({ status: 'suspended' }), CALLER), 'suspended');
    assert.equal(coOwnerTargetRefusal(row({ role: 'owner' }), CALLER), 'already_owner');
    assert.equal(coOwnerTargetRefusal(row({ user_id: CALLER, role: 'owner' }), CALLER), 'self');
  });

  it('every refusal has words and a status', () => {
    for (const key of Object.keys(CO_OWNER_REFUSAL) as Array<keyof typeof CO_OWNER_REFUSAL>) {
      assert.ok(CO_OWNER_REFUSAL[key].length > 0, key);
      assert.ok(CO_OWNER_STATUS[key] >= 400, key);
    }
  });
});

describe('test 7 · the route, by its source', () => {
  const code = read(ROUTE);
  const at = (s: string) => {
    const i = code.indexOf(s);
    assert.ok(i > 0, `anchor moved: ${s}`);
    return i;
  };

  it('reads the caller from the auth context of THIS club, and refuses before reading anyone', () => {
    assert.match(code, /getAuthContextWithRole\(\{ orgSlug, requireOrgSlug: true \}\)/);
    assert.ok(at('coOwnerCallerRefusal(ctx.role') < at(".from('organization_members')"));
  });

  it('reads the target by id AND this organization, so another club\'s member is not found', () => {
    assert.match(code, /\.eq\('id', memberId\)\s*\.eq\('organization_id', org\.id\)/);
  });

  it('checks an open closure and an unreachable account, then asks for the code, all before the write', () => {
    const write = at(".update({ role: 'owner'");
    assert.ok(at('hasOpenClosure(userId)') < write);
    assert.ok(at('reachableEmail(account.user)') < write);
    assert.ok(at('requireFreshCode()') < write);
    assert.ok(at('hasOpenClosure(userId)') < at('requireFreshCode()'), 'nobody types a code only to be refused');
  });

  it('the write is conditional on the row still being an active admin of this club, and clears what an owner cannot hold', () => {
    assert.match(code, /\.update\(\{ role: 'owner', \.\.\.WAITING_ROLE_CLEARED, \.\.\.LEVEL_LIMIT_CLEARED, \.\.\.TOURNAMENT_LIMIT_CLEARED \}\)\s*\.eq\('id', target!\.id\)\s*\.eq\('organization_id', org\.id\)\s*\.eq\('role', 'admin'\)\s*\.eq\('status', 'active'\)/);
  });

  it('never demotes the caller: the only role it writes is the new owner\'s', () => {
    assert.equal((code.match(/\.update\(/g) ?? []).length, 1);
    assert.doesNotMatch(code, /role: 'admin'/);
  });

  it('writes the club audit line and awaits the email (13c) through the reachable-account check', () => {
    assert.match(code, /await writeOrgAudit\(org\.id, ctx\.user\.id, userId, 'role_changed', \{[^}]*coOwner: true/);
    assert.match(code, /await sendEmail\(\s*to,/);
    assert.match(code, /kind: 'org_co_owner_made'/);
  });
});

describe('the Members route around it (Stage 3 review, 2026-12-14)', () => {
  const members = read('app/api/admin/members/[memberId]/route.ts');

  it('the last-owner guards count ACTIVE owners: a closing owner (suspended for 14 days) never lets the last active one go', () => {
    assert.match(members, /async function ownerCount[\s\S]{0,700}\.eq\('role', 'owner'\)\s*\.eq\('status', 'active'\);/);
  });

  it('a save from a Manage window opened before the promotion never suspends or re-roles the new owner', () => {
    assert.match(members, /\.update\(update\)\s*\.eq\('id', memberId\)\s*\.eq\('organization_id', org\.id\)\s*\.eq\('role', target\.role\)\s*\.select\('id'\)/);
    assert.match(members, /\.update\(cols\)\.eq\('id', memberId\)\.eq\('organization_id', org\.id\)\.eq\('role', target\.role\)/);
  });
});

describe('the invite route still never creates an owner', () => {
  it('its comment names the one owner-only action, and the route offers no owner role', () => {
    const invite = read('app/api/admin/members/invite/route.ts');
    assert.match(invite, /An invitation never creates an owner, and an admin never promotes anyone/);
    assert.doesNotMatch(invite, /role === 'owner'/);
  });
});
