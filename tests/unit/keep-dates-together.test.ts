import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { keepDatesTogether } from '../../lib/utils';

/* A waiting sentence on a practice never breaks a date or a time across two lines (owner, 2026-12-01). */
describe('keepDatesTogether', () => {
  const glued = (s: string) => keepDatesTogether(s).replace(/\u00a0/g, '_');

  it('holds a weekday, date and time as one', () => {
    assert.equal(glued('The offer ends on Tue, Jan 12, 6:00 p.m.'), 'The offer ends on Tue,_Jan_12,_6:00_p.m.');
  });
  it('holds a short date, each end of a range, and a time on its own', () => {
    assert.equal(glued('On Dec 1, you asked for Mar 7 – Mar 28 at 9:00 a.m.'), 'On Dec_1, you asked for Mar_7 – Mar_28 at 9:00_a.m.');
  });
  it('leaves the rest of the sentence free to wrap', () => {
    assert.equal(keepDatesTogether('They haven’t answered yet. May we play 13U AAA?'), 'They haven’t answered yet. May we play 13U AAA?');
  });
});
