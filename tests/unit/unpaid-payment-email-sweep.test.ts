import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readCode, readSource } from './_source-code.ts';

// Migration 606: the email address a club event's payment page was opened with is emptied 90 days later when nobody paid.
// The privacy sentence "deleted 90 days after the page was opened" is true only while this holds, so the rules are pinned here.
const MIG = filesUnder('supabase/migrations', '.sql').find(f => /\/606_an_unpaid_pages_email_goes_after_90_days\.sql$/.test(f));

describe('the unpaid payment page email clean-up (mig 606)', () => {
  test('the migration exists', () => assert.ok(MIG, 'migration 606 is missing'));

  const sql = MIG ? readCode(MIG) : '';

  test('it clears only an event payment that never took money, 90 days after the page opened', () => {
    assert.match(sql, /update online_payments o\s+set payer_email = null/i);
    assert.match(sql, /p\.flow = 'event'/i, 'another flow keeps its payer (receipts and disputes read it)');
    assert.match(sql, /p\.status in \('open', 'expired'\)/i, 'never clearing, paid, returned, refunded or reversed');
    assert.match(sql, /p\.paid_at is null/i);
    assert.match(sql, /p\.stripe_payment_intent_id is null/i);
    assert.match(sql, /p\.created_at <= now\(\) - interval '90 days'/i);
  });

  test('it never reaches a money status (a paid, cleared or refunded record keeps its payer)', () => {
    const statuses = /p\.status in \(([^)]*)\)/i.exec(sql)?.[1] ?? '';
    for (const s of ['clearing', 'paid', 'returned', 'partly_refunded', 'refunded', 'reversed']) {
      assert.ok(!statuses.includes(`'${s}'`), `status ${s} must not be cleared`);
    }
  });

  test('it has a WHERE (safeupdate refuses a bare UPDATE, SQLSTATE 21000) and is closed to the browser', () => {
    assert.match(sql, /where o\.payer_email is not null\s+and o\.id in/i);
    assert.match(sql, /revoke all on function public\.club_event_unpaid_email_sweep\(\) from public, anon, authenticated/i);
    assert.match(sql, /grant execute on function public\.club_event_unpaid_email_sweep\(\) to service_role/i);
    assert.match(sql, /security definer set search_path = public, pg_temp/i);
  });

  test('it touches nothing but the address (the guard trigger watches money and links, not this)', () => {
    const update = /update online_payments o([\s\S]*?)where o\.payer_email/i.exec(sql)?.[1] ?? '';
    assert.equal(update.replace(/\s+/g, ' ').trim().toLowerCase(), 'set payer_email = null, updated_at = now()');
  });

  test('the six-hourly job runs it as its own step, named in the audit row', () => {
    const route = readCode('app/api/platform-admin/club-form-files-sweep/route.ts');
    assert.match(route, /runUnpaidEmailSweep\(\)/);
    assert.match(route, /miss\('unpaid-email-cleanup', e\)/);
    assert.match(route, /writePlatformAuditLog\([^)]*unpaidEmails/);
    const wrapper = readCode('lib/club-event-signup-server.ts');
    assert.match(wrapper, /rpc\('club_event_unpaid_email_sweep'\)/);
  });

  test('the dictionary and the production steps carry it', () => {
    assert.match(readSource('docs/agents/db/DATA_DICTIONARY.md'), /club_event_unpaid_email_sweep\(\)` \(mig 606\)/);
    const steps = JSON.parse(readSource('supabase/migrations/MANUAL_PROD_STEPS.json'));
    const entry = Object.keys(steps.migrations ?? steps).find(k => k.startsWith('606_'));
    assert.ok(entry, 'MANUAL_PROD_STEPS has no entry for 606');
  });
});
