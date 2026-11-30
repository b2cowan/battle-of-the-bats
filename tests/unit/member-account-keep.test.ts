import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ACCOUNT_GUARDED_LINKS, ACCOUNT_RECORD_LINKS, accountKeptReason, isInvitationToOwnAccount } from '../../lib/member-account-keep.ts';

/** Remove member's one decision (Stage 13 fix-now 2, F-A5-10): the account is deleted only when it has no other use. */
describe('is a removed member\'s account kept?', () => {
  const none = { otherOrgCount: 0, basicCoachTeamCount: 0, familyLinkCount: 0 };
  it('no other use: deleted', () => assert.equal(accountKeptReason(none), null));
  it('another organization: kept', () => assert.equal(accountKeptReason({ ...none, otherOrgCount: 2 }), 'other_org'));
  it('a free Coaches Portal team: kept', () => assert.equal(accountKeptReason({ ...none, basicCoachTeamCount: 1 }), 'basic_coach_portal'));
  it('a parent connected to a child\'s team: kept (F-A5-10)', () => assert.equal(accountKeptReason({ ...none, familyLinkCount: 1 }), 'family_link'));
  it('several reasons: the first that holds is the one recorded', () => {
    assert.equal(accountKeptReason({ otherOrgCount: 1, basicCoachTeamCount: 1, familyLinkCount: 1 }), 'other_org');
    assert.equal(accountKeptReason({ ...none, basicCoachTeamCount: 1, familyLinkCount: 3 }), 'basic_coach_portal');
  });
  it('a pending invitation to an account its owner already had: kept (trust close-out 13)', () =>
    assert.equal(accountKeptReason({ ...none, invitedOwnAccount: true }), 'invited_own_account'));
  it('records that name them: kept', () => assert.equal(accountKeptReason({ ...none, hasRecords: true }), 'recorded_history'));
});

/** A new "who did this" link with no delete action would bring back "Database error deleting user". */
describe('the record links that block an account\'s deletion match the schema', () => {
  type Row = { table_name: string; column_name: string; constraint_type: string; foreign_table: string | null; delete_rule: string | null };
  const listed = ACCOUNT_RECORD_LINKS.map(([t, c]) => `${t}.${c}`).sort();
  const foreignKeys = (env: 'dev' | 'prod') => (JSON.parse(readFileSync(
    new URL(`../../docs/agents/db/schema-snapshots/schema-dump-constraints-${env}.json`, import.meta.url), 'utf8')) as Row[])
    .filter(r => r.constraint_type === 'FOREIGN KEY');
  const blocks = (r: Row) => r.delete_rule === 'NO ACTION' || r.delete_rule === 'RESTRICT';
  // The snapshots leave foreign_table null for a target outside `public` — here, auth.users.
  const direct = (env: 'dev' | 'prod') => foreignKeys(env)
    .filter(r => r.foreign_table === null && blocks(r)).map(r => `${r.table_name}.${r.column_name}`).sort();

  it('dev: every blocking link is listed, and nothing else', () => assert.deepEqual(listed, direct('dev')));

  it('prod: has every table the removal checks (a missing one would refuse every removal)', () => {
    const prod = new Set(direct('prod'));
    assert.deepEqual(listed.filter(l => !prod.has(l)), []);
  });

  it('each guard-refused link is a real delete-sets-null account link, on dev and prod', () => {
    for (const env of ['dev', 'prod'] as const) {
      const setsNull = new Set(foreignKeys(env)
        .filter(r => r.foreign_table === null && r.delete_rule === 'SET NULL').map(r => `${r.table_name}.${r.column_name}`));
      assert.deepEqual(ACCOUNT_GUARDED_LINKS.map(([t, c]) => `${t}.${c}`).filter(l => !setsNull.has(l)), [], env);
    }
  });

  it('nothing blocks further down: no blocking link to a table an account delete cascades into', () => {
    const fks = foreignKeys('dev');
    const goes = new Set(fks.filter(r => r.foreign_table === null && r.delete_rule === 'CASCADE').map(r => r.table_name));
    for (let size = -1; size !== goes.size;) {
      size = goes.size;
      for (const r of fks) if (r.delete_rule === 'CASCADE' && r.foreign_table && goes.has(r.foreign_table)) goes.add(r.table_name);
    }
    assert.deepEqual(fks.filter(r => blocks(r) && r.foreign_table && goes.has(r.foreign_table)).map(r => `${r.table_name}.${r.column_name}`), []);
  });
});

describe('the record check is asked, fails closed, and comes before anything permanent', () => {
  const source = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

  it('reads both lists, and a count that fails or comes back empty throws', () => {
    const helper = source('lib/member-account-keep-server.ts');
    assert.match(helper, /\[\.\.\.ACCOUNT_RECORD_LINKS, \.\.\.ACCOUNT_GUARDED_LINKS\]\.map/);
    assert.match(helper, /if \(error\) throw error;\s*if \(count == null\) throw new Error/);
    assert.match(helper, /facts\.hasRecords = await accountHasRecords\(userId\);/);
  });

  it('staff "Delete this person" checks before the permanent coach-team clean-up', () => {
    const route = source('app/api/platform-admin/users/[id]/delete/route.ts');
    const check = route.indexOf('await accountHasRecords(id)');
    assert.ok(check > 0 && check < route.indexOf('await cleanupBasicCoachTeamsForUserDeletion(id)'));
  });
});

describe('is a pending row an invitation to the person\'s OWN account? (trust close-out 13)', () => {
  const at = '2026-11-18T12:00:00Z';
  it('the invite route\'s existing-account row (no invited_email): yes', () =>
    assert.equal(isInvitationToOwnAccount({ status: 'invited', invited_email: null }, at), true));
  it('a self-made account (no auth invited_at), whatever the row says: yes', () =>
    assert.equal(isInvitationToOwnAccount({ status: 'invited', invited_email: 'a@b.ca' }, null), true));
  it('an account this invitation created for a new person: no — it goes with its invitation', () =>
    assert.equal(isInvitationToOwnAccount({ status: 'invited', invited_email: 'a@b.ca' }, at), false));
  it('a joined member is not an invitation at all', () =>
    assert.equal(isInvitationToOwnAccount({ status: 'active', invited_email: null }, null), false));
});
