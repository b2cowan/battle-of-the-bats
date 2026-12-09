import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  audienceOptions, playerAudienceCodes, effectiveAudience, isForPlayer, audienceLabel, audienceWords,
} from '../../lib/test-audience.ts';
import { coverageDenominator } from '../../lib/development-report.ts';
import { readMeasurableTypeInput } from '../../lib/development-input.ts';

/**
 * "Who is it for?" (owner, 2026-12-08): a test or skill can be kept to positions, so a catching test
 * is not "not yet recorded" on a player who does not catch. Positions only, never named players.
 */

const options = audienceOptions('softball');
const player = (over: object) => ({ primaryPosition: null, secondaryPosition: null, lineupProfile: null, ...over }) as never;

describe('which positions a player counts for', () => {
  it('counts Best positions of any rank, and pitching from its own switch', () => {
    assert.deepEqual(playerAudienceCodes(player({ primaryPosition: 'C' }), 'softball'), ['C']);
    assert.deepEqual(playerAudienceCodes(player({ primaryPosition: 'SS', secondaryPosition: 'C' }), 'softball'), ['SS', 'C']);
    assert.deepEqual(playerAudienceCodes(player({ lineupProfile: { pitcher: { maxInnings: 3 } } }), 'softball'), ['P']);
  });
  it('a player with no positions is counted for everyone-metrics only', () => {
    assert.equal(isForPlayer([], []), true);
    assert.equal(isForPlayer(['C'], []), false);
    assert.equal(isForPlayer(['C', 'P'], ['P']), true);
  });
});

describe('what the stored list means', () => {
  it('keeps known codes only, in field order', () => {
    assert.deepEqual(effectiveAudience(['C', 'nonsense', 'P'], options), ['P', 'C']);
    assert.deepEqual(effectiveAudience(null, options), []);
  });
  it('a sport without positions offers nothing to limit to', () => {
    assert.deepEqual(audienceOptions('other'), []);
    assert.deepEqual(effectiveAudience(['C'], audienceOptions('other')), []);
  });
  it('reads as Everyone, up to three names, then a number', () => {
    assert.equal(audienceLabel([], options), 'Everyone');
    assert.equal(audienceLabel(['C'], options), 'Catcher');
    assert.equal(audienceLabel(['P', 'C', '1B', '2B'], options), '4 positions');
  });
  it('names the denominator plainly', () => {
    assert.equal(audienceWords([], options, 12), 'players');
    assert.equal(audienceWords(['C'], options, 2), 'catchers');
    assert.equal(audienceWords(['C'], options, 1), 'catcher');
    assert.equal(audienceWords(['C', 'P'], options, 5), 'players it is for');
    assert.equal(audienceWords(['1B'], options, 1), 'player it is for');
  });
});

describe('the count line and the saved field', () => {
  const popTime = { name: 'Pop time', kind: 'test' } as never;
  it('counts out of the players it is for', () => {
    assert.equal(coverageDenominator(1, 2, popTime, 'catchers'), '1 of 2 catchers has a Pop time result this season');
    assert.equal(coverageDenominator(0, 0, popTime, 'catchers'), 'No one on this season’s roster plays a position Pop time is for');
  });
  it('a new definition is for everyone unless it says otherwise, and the list must be a list', () => {
    const create = (over: object) => readMeasurableTypeInput({ name: 'Pop time', kind: 'test', unit: 'seconds', aim: 'lower', ...over }, 'create');
    const plain = create({});
    assert.ok('fields' in plain);
    assert.deepEqual(plain.fields.forPositions, []);
    assert.ok('error' in create({ forPositions: 'C' }));
  });
});
