import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { PHONE_ALERT_BODY, PHONE_ALERT_TITLE, phoneAlertWords } from '../../lib/phone-alert-words';

/** Google can read a store-app alert, so notices that name a person show a plain line on the phone (owner 2026-12-16). */
describe('phone alert words', () => {
  it('a notice that names a person shows none of its own words', () => {
    for (const kind of ['house_league_registration_new', 'chat_mention', 'family_availability_response', 'card_disputed'] as const) {
      const out = phoneAlertWords(kind, 'New sign-up: Henry Doe', 'Jane Doe · Spring');
      assert.doesNotMatch(`${out.title} ${out.body}`, /Henry|Jane/);
      assert.equal(out.body, PHONE_ALERT_BODY);
    }
  });

  it('a notice with only team and event words keeps them', () => {
    assert.deepEqual(phoneAlertWords('playoffs_set', 'U13 playoffs are set', 'See the bracket'), { title: 'U13 playoffs are set', body: 'See the bracket' });
  });

  it('a kind nobody has decided is plain, never its own words', () => {
    assert.equal(phoneAlertWords('not_a_kind' as never, 'Henry Doe', 'x').title, 'New notice');
  });

  it('no plain title carries a figure or a placeholder', () => {
    for (const t of Object.values(PHONE_ALERT_TITLE)) if (t !== null) assert.doesNotMatch(t, /[$\d{}]/);
  });

  it('the staff send uses it, and a sender can hand the phone safer words', () => {
    assert.match(readFileSync('lib/notify.ts', 'utf8'), /opts\.phone \?\? phoneAlertWords\(opts\.eventType, opts\.title, opts\.body\)/);
    assert.match(readFileSync('lib/family-notify.ts', 'utf8'), /name: event\.eventType === 'practice' \? 'Practice'/);
  });
});
