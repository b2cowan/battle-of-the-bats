import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { leagueLine, LEAGUE_LINE_WORDS } from '../../lib/club-schedule-league-line.ts';

/** SCHEDULING END TO END, STAGE 7 (S7·4): the club schedule's one quiet line about house league — a fact in slots. */

const NOW = Date.parse('2027-05-27T12:00:00Z');
const later = (n: number) => new Date(NOW + n * 86_400_000).toISOString();
const held = (days: number, use: string | null = null) => ({ startsAt: later(days), houseLeague: { use } });
const rep = (days: number) => ({ startsAt: later(days), houseLeague: null });

describe('the club schedule’s house league line', () => {
  it('no house league time still to come: no line', () => {
    assert.equal(leagueLine([], NOW), null);
    assert.equal(leagueLine([rep(3), rep(4)], NOW), null);
  });
  it('none divided: says so, in slots', () => {
    const l = leagueLine([held(3), held(4), held(5)], NOW)!;
    assert.deepEqual([l.held, l.divided, l.notGiven], [3, 0, 3]);
    assert.equal(l.words, 'House league holds 3 slots. None is divided into games or practices yet.');
  });
  it('part divided: holds, divided, and not given to a division yet', () => {
    const l = leagueLine([held(3, 'U12 games'), held(4, 'U12 practice time'), held(5), held(6)], NOW)!;
    assert.deepEqual([l.held, l.divided, l.notGiven], [4, 2, 2]);
    assert.equal(l.words, 'House league holds 4 slots. 2 are divided into games or practices; 2 are not given to a division yet.');
  });
  it('one of each reads singular', () => {
    assert.equal(leagueLine([held(3, 'U12 games'), held(4)], NOW)!.words,
      'House league holds 2 slots. 1 is divided into games or practices; 1 is not given to a division yet.');
  });
  it('all divided', () => {
    assert.equal(leagueLine([held(3, 'U12 games'), held(4, 'U10 games')], NOW)!.words, LEAGUE_LINE_WORDS.all(2));
    assert.equal(LEAGUE_LINE_WORDS.all(1), 'House league holds 1 slot. It is divided into games or practices.');
  });
  it('a slot that has started is history: it is not counted, and a past-only schedule has no line', () => {
    const l = leagueLine([held(-2, 'U12 games'), held(-1), held(3)], NOW)!;
    assert.deepEqual([l.held, l.divided, l.notGiven], [1, 0, 1]);
    assert.equal(leagueLine([held(-2), held(-1)], NOW), null);
  });
  it('a rep team’s slot is not house league’s, so it is left out of every figure', () => {
    assert.equal(leagueLine([held(3), rep(4), rep(5)], NOW)!.held, 1);
  });
  it('says no colour, deadline or waiting: only slots', () => {
    const all = [LEAGUE_LINE_WORDS.none(5), LEAGUE_LINE_WORDS.part(5, 2, 3), LEAGUE_LINE_WORDS.all(5)].join(' ');
    assert.doesNotMatch(all, /overdue|deadline|waiting|notified|by /i);
  });
});
