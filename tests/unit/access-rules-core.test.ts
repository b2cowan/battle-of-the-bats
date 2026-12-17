import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  diffPolicies, judgeDatabase, policyDriftItems, shapePolicies, tablesSwitchedOff, toAccepted,
} from '../../scripts/lib/access-rules-core.mjs';

/**
 * ACCESS RULES STAY ON EVERY TABLE (Release process hardening, Stage 3, owner ruling 2026-12-16: "All three").
 * 282 of 373 tables hold their rules switched on with no rule at all (server-only, deliberate), so the check cannot be
 * "every table has a rule". It fails on a table switched off, on any rule added, removed or changed without being
 * accepted, and on dev and production differing.
 */
const rule = (t: string, n: string, over: Record<string, unknown> = {}) => ({
  table_name: t, policy_name: n, cmd: 'SELECT', permissive: 'PERMISSIVE', roles: '{authenticated}',
  using_expr: 'is_member(org_id)', check_expr: null, ...over,
});
const base = [rule('games', 'members read'), rule('teams', 'members read'), rule('teams', 'members write', { cmd: 'INSERT', using_expr: null, check_expr: 'is_admin(org_id)' })];
const accepted = toAccepted(base);
const allOn = [{ table_name: 'games', detail: 'ENABLED' }, { table_name: 'teams', detail: 'ENABLED' }, { table_name: 'payments', detail: 'ENABLED' }];

describe('the three ways a database can go wrong', () => {
  it('matching the accepted list, all switched on: passes', () => {
    const v = judgeDatabase({ env: 'prod', rlsRows: allOn, policies: base, accepted, held: true });
    assert.equal(v.ok, true);
    assert.deepEqual(v.lines, []);
  });

  it('a table with NO rule but switched on is fine (server-only is the tightest setting)', () => {
    assert.deepEqual(tablesSwitchedOff(allOn), []);
  });

  it('1. a table switched off fails, even where the rule list is not held', () => {
    const rls = [...allOn.slice(0, 2), { table_name: 'payments', detail: 'DISABLED' }];
    const v = judgeDatabase({ env: 'prod', rlsRows: rls, policies: base, accepted, held: false });
    assert.equal(v.ok, false);
    assert.deepEqual(v.off, ['payments']);
  });

  it('2a. a LOST rule fails', () => {
    const v = judgeDatabase({ env: 'prod', rlsRows: allOn, policies: base.slice(1), accepted, held: true });
    assert.equal(v.ok, false);
    assert.deepEqual(v.diff?.removed, ['games.members read']);
  });

  it('2b. an ADDED rule fails until accepted', () => {
    const v = judgeDatabase({ env: 'dev', rlsRows: allOn, policies: [...base, rule('payments', 'anyone reads', { roles: '{anon}', using_expr: 'true' })], accepted, held: true });
    assert.equal(v.ok, false);
    assert.deepEqual(v.diff?.added, ['payments.anyone reads']);
  });

  it('2c. a WIDENED rule under the same name fails (a name says nothing about what it admits)', () => {
    const widened = base.map((p) => (p.table_name === 'games' ? { ...p, roles: '{anon}', using_expr: 'true' } : p));
    const d = diffPolicies(widened, accepted);
    assert.deepEqual(d.changed.map((c) => c.key), ['games.members read']);
  });

  it('a database the list does not hold (production while authoring) is reported, not failed', () => {
    const v = judgeDatabase({ env: 'prod', rlsRows: allOn, policies: base.slice(1), accepted, held: false });
    assert.equal(v.ok, true);
    assert.equal(v.lines.length, 1);
  });

  it('3. dev and production differing becomes a drift item for the parity check', () => {
    const items = policyDriftItems(base, [...base.slice(1), rule('games', 'members read', { using_expr: 'true' })]);
    assert.deepEqual(items.map((i: { key: string }) => i.key), ['policy:changed:games.members read']);
    assert.deepEqual(policyDriftItems(base, base), []);
  });

  it('the shape is stable whatever order the database returns rules in', () => {
    assert.deepEqual(shapePolicies([...base].reverse()), shapePolicies(base));
  });

  // Review 2026-12-17: an empty answer read "every table switched on".
  it('an answer with no tables, or no list of rules, is "cannot verify" and fails, held or not', () => {
    for (const v of [
      judgeDatabase({ env: 'prod', rlsRows: [], policies: base, accepted, held: true }),
      judgeDatabase({ env: 'prod', rlsRows: undefined as unknown as [], policies: base, accepted, held: false }),
      judgeDatabase({ env: 'prod', rlsRows: allOn, policies: null as unknown as [], accepted, held: true }),
    ]) {
      assert.equal(v.ok, false);
      assert.equal(v.unreadable, true);
      assert.match(v.lines[0], /cannot verify/);
    }
  });
});

describe('the check is wired where the ruling says', () => {
  it('runs with the everyday checks', () => {
    assert.match(JSON.parse(readFileSync('package.json', 'utf8')).scripts['verify:changed'], /check-access-rules\.mjs/);
  });
  it('is a release gate step reading production itself', () => {
    const src = readFileSync('scripts/release-gate.mjs', 'utf8');
    assert.match(src, /id: 'access-rules'[\s\S]{0,400}check-access-rules\.mjs --live=prod/);
  });
  it('the daily stack health check reads both databases\' rules live', () => {
    const src = readFileSync('scripts/stack-health.mjs', 'utf8');
    assert.match(src, /checkAccessRules\(env\)/);
    assert.match(src, /acceptedRules\('origin\/master'\)/);
    // A release in progress reads amber, not a red email (review 2026-12-17).
    assert.match(src, /for \(const ref of \['origin\/dev', null\]\)/);
    assert.match(src, /if \(v\.unreadable\) return unknown/);
  });
  it('sends nothing but its two schema reads', () => {
    assert.match(readFileSync('scripts/check-access-rules.mjs', 'utf8'), /sql !== POLICIES_SQL && sql !== RLS_STATE_SQL/);
  });
  it('is on the shared-automation watch-list', () => {
    const src = readFileSync('scripts/check-agent-automation.mjs', 'utf8');
    assert.match(src, /'scripts\/check-access-rules\.mjs'/);
    assert.match(src, /'scripts\/lib\/access-rules-core\.mjs'/);
  });
});
