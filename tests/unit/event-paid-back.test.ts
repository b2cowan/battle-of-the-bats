/**
 * Back from "You're signed up" goes to the event page (owner 2026-12-16, One app Android session 3 walk, call 1):
 * the decision the sign-up page makes, and that both pages carry their half.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { spentFormMove } from '../../lib/event-paid-back.ts';

const eventPath = '/club/events/banquet';
const read = (f: string) => readFileSync(f, 'utf8');

describe('the sign-up form after paying', () => {
  it('reached by Back with the paid note, it steps back to the event page behind it', () => {
    assert.equal(spentFormMove({ noted: true, byBack: true, previousPath: eventPath, eventPath }), 'back');
  });

  it('with no event page behind, it is replaced by the event page', () => {
    assert.equal(spentFormMove({ noted: true, byBack: true, previousPath: '/club', eventPath }), 'replace');
    assert.equal(spentFormMove({ noted: true, byBack: true, previousPath: null, eventPath }), 'replace');
  });

  it('opened on purpose, or with nothing paid, it stays', () => {
    assert.equal(spentFormMove({ noted: true, byBack: false, previousPath: eventPath, eventPath }), null);
    assert.equal(spentFormMove({ noted: false, byBack: true, previousPath: eventPath, eventPath }), null);
  });

  it('the paid page leaves the note and both bodies of the sign-up page read it', () => {
    assert.match(read('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx'), /<EventPaidNote /);
    assert.equal(read('app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx').split('<LeaveSpentSignupForm ').length - 1, 2);
  });
});
