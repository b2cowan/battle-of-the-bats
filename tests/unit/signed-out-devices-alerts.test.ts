import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { phonesToRemove } from '../../lib/alert-addresses-to-remove';
import { ACCOUNT_ALERT_ADDRESS_TABLES } from '../../lib/account-close-plan.ts';
import { readCode } from './_source-code.ts';

/** Signed out means no alerts (owner 2026-12-16): the person's other devices lose their alert addresses; this one keeps its own. */
const phone = (id: string, token: string, inst: string | null) => ({ id, registration_token: token, installation_id: inst });

describe('signing other devices out removes their alerts', () => {
  it('every phone but the one asking goes', () => {
    const out = phonesToRemove([phone('1', 'mine', 'a'), phone('2', 'lost', 'b'), phone('3', 'old', null)], 'mine');
    assert.deepEqual(out, { rowIds: ['2', '3'], installationIds: ['b'] });
  });

  it('never deletes the installation the kept phone is using', () => {
    const out = phonesToRemove([phone('1', 'mine', 'a'), phone('2', 'mine-old', 'a')], 'mine');
    assert.deepEqual(out, { rowIds: ['2'], installationIds: [] });
  });

  it('a device with no address of its own removes them all', () => {
    assert.deepEqual(phonesToRemove([phone('1', 't', 'a')], null), { rowIds: ['1'], installationIds: ['a'] });
  });

  it('covers every table an account is alerted through', () => {
    const src = readCode('lib/account-alert-addresses.ts');
    const fn = src.slice(src.indexOf('function removeOtherAlertAddresses'));
    for (const { table } of ACCOUNT_ALERT_ADDRESS_TABLES) assert.ok(fn.includes(`from('${table}')`), table);
  });

  it('the doors that end every session remove every device\'s alerts', () => {
    assert.match(readCode('lib/two-step-reset.ts'), /await removeOtherAlertAddresses\(userId, null\)/); // support sign-out, two-step resets
    assert.match(readCode('lib/auth.ts'), /if \(!opts\.scope\) await raceTimeout\(detachAllAccountPush\(\)/); // "Sign out"
    assert.match(readCode('app/api/platform-admin/users/[id]/ban/route.ts'), /signOutEverywhere\(id\)/);
    assert.match(readCode('app/api/notifications/push/unsubscribe/route.ts'), /if \(all\) \{\s*await removeOtherAlertAddresses\(user\.id, null\)/);
  });

  it('every door that ends other sessions calls it', () => {
    for (const route of ['sign-out-others', 'password', 'password-reset-notice', 'two-step/reset-password']) {
      assert.match(readCode(`app/api/auth/${route}/route.ts`), /removeOtherAlertAddresses\(/, route);
    }
  });
});
