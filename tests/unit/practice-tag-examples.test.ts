import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { practiceTagHints } from '../../lib/practice-tag-examples.ts';

// Practice plans Stage 1, ruling 18 (2026-12-30): the empty tag box names example words for the team's own sport.
describe('practiceTagHints', () => {
  it('names three focus words and three equipment words for the sport', () => {
    const hints = practiceTagHints('softball');
    assert.match(hints.focus, /^No tags yet\. .*Hitting, Fielding or Baserunning\.$/);
    assert.match(hints.equipment, /^No equipment yet\. .*Cones, Pinnies or Tees\.$/);
  });
  it('gives a sport it does not know, or none, words any team can use', () => {
    assert.deepEqual(practiceTagHints('curling'), practiceTagHints(null));
    assert.match(practiceTagHints(null).focus, /Skills, Teamwork or Conditioning\.$/);
  });
  it('says "pinnies", the word a coach here uses', () => {
    for (const sport of ['softball', 'baseball', 'basketball', 'soccer', 'hockey', 'volleyball', 'lacrosse', null]) {
      assert.doesNotMatch(practiceTagHints(sport).equipment, /bibs/i);
    }
  });
});
