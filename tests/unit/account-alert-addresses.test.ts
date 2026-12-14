import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ACCOUNT_ALERT_ADDRESS_TABLES, NOT_ACCOUNT_ALERT_ADDRESSES, linksWithVerdict } from '../../lib/account-close-plan.ts';
import { readCode } from './_source-code.ts';

/**
 * Close my account §9.3 (§10 test 9): `removeAccountAlertAddresses` removes EVERY address alerts reach a person's device
 * through. A table with an alert-address-shaped column that is not named in ACCOUNT_ALERT_ADDRESS_TABLES (or, with its
 * reason, NOT_ACCOUNT_ALERT_ADDRESSES) fails the build — so One App session 2's FCM token or Firebase installation id cannot
 * land without the close (and sign-out) removing it.
 */

type Column = { table_name: string; column_name: string };
const columns = (env: 'dev' | 'prod') =>
  JSON.parse(readFileSync(new URL(`../../docs/agents/db/schema-snapshots/schema-dump-columns-${env}.json`, import.meta.url), 'utf8')) as Column[];

/** Alert-address-shaped: a push endpoint, a device or installation id, an FCM/APNs token, or a RAW token (a stored
 *  `…_hash` is a one-way hash of a link's token, never an address). */
const ALERT_SHAPE = /(^|_)(endpoint|device_token|device_id|installation|installation_id|fcm|fcm_token|apns|apns_token|push_token|registration_token|token)$/;

describe('every alert address of an account is removed at close (§9.3, test 9)', () => {
  for (const env of ['dev', 'prod'] as const) {
    it(`${env}: every table with an alert-address-shaped column is named, with or without an account`, () => {
      const cols = columns(env);
      assert.ok(cols.length > 1000, 'the snapshot looks empty: the check would pass vacuously');
      const shaped = new Set(cols.filter(c => ALERT_SHAPE.test(c.column_name)).map(c => c.table_name));
      const named = new Set([...ACCOUNT_ALERT_ADDRESS_TABLES.map(t => t.table), ...Object.keys(NOT_ACCOUNT_ALERT_ADDRESSES)]);
      assert.deepEqual([...shaped].filter(t => !named.has(t)).sort(), [], 'add the table to ACCOUNT_ALERT_ADDRESS_TABLES (and the close) or say why not');
    });
  }

  it('the shape catches today\'s addresses (a guard that matches nothing proves nothing)', () => {
    const shaped = new Set(columns('dev').filter(c => ALERT_SHAPE.test(c.column_name)).map(c => c.table_name));
    assert.ok(shaped.has('push_subscriptions'));
    assert.ok(shaped.has('fan_push_subscriptions'));
    assert.ok(ALERT_SHAPE.test('fcm_token') && ALERT_SHAPE.test('installation_id') && !ALERT_SHAPE.test('claim_token_hash'));
  });

  it('each named table really is keyed by the account, and push_subscriptions is a delete-at-close link', () => {
    const cols = columns('dev');
    for (const { table, byColumn } of ACCOUNT_ALERT_ADDRESS_TABLES) {
      assert.ok(cols.some(c => c.table_name === table && c.column_name === byColumn), `${table}.${byColumn} exists`);
      assert.ok(linksWithVerdict('delete-at-close').includes(`${table}.${byColumn}`), `${table} goes at close`);
    }
    // A table excused as "no account" must truly have no account column.
    for (const table of Object.keys(NOT_ACCOUNT_ALERT_ADDRESSES)) {
      assert.ok(!cols.some(c => c.table_name === table && /(^|_)user_id$/.test(c.column_name)), `${table} has an account column: name it`);
    }
  });

  it('the remover walks the list (nothing hand-listed beside it), and the close calls it', () => {
    const remover = readCode('lib/account-alert-addresses.ts');
    assert.match(remover, /for \(const \{ table, byColumn \} of ACCOUNT_ALERT_ADDRESS_TABLES\)/);
    const server = readCode('lib/account-close-server.ts');
    assert.match(server, /removeAlertAddresses: removeAccountAlertAddresses/);
  });
});
