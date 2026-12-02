import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  feedMismatches,
  feedOutcome,
  feedSidesOf,
  feedWrites,
  isPlayedStatus,
  playedFeedConflicts,
  sameOutcome,
  type FeedGame,
} from '../../lib/playoff-feeds.ts';

// A four-team bracket: SF1 (Thunder v Hawks), SF2 (Storm v Bolts), the Final and the 3rd Place game.
const g = (over: Partial<FeedGame> & { id: string }): FeedGame => ({
  divisionId: 'u13', bracketId: 'b1', isPlayoff: true, status: 'scheduled', ...over,
});
const sf1 = g({ id: 'sf1', bracketCode: 'SF1', awayTeamId: 'thunder', homeTeamId: 'hawks', awayScore: 4, homeScore: 6, status: 'completed' });
const sf2 = g({ id: 'sf2', bracketCode: 'SF2', awayTeamId: 'storm', homeTeamId: 'bolts', awayScore: 2, homeScore: 5, status: 'completed' });
const fin = g({ id: 'fin', bracketCode: 'FIN', homePlaceholder: 'Winner SF1', awayPlaceholder: 'Winner SF2', homeTeamId: 'hawks', awayTeamId: 'bolts', homeScore: 3, awayScore: 2, status: 'completed' });
const p3 = g({ id: 'p3', bracketCode: '3RD', homePlaceholder: 'Loser SF1', awayPlaceholder: 'Loser SF2', homeTeamId: 'thunder', awayTeamId: 'storm', homeScore: 7, awayScore: 1, status: 'completed' });
const bracket = [sf1, sf2, fin, p3];
// SF1 re-scored: Thunder now win 6–4.
const sf1Flipped: FeedGame = { ...sf1, awayScore: 6, homeScore: 4 };

describe('feedSidesOf', () => {
  it('finds winner and loser sides, read loosely (A4)', () => {
    const loose = g({ id: 'x', bracketCode: 'FIN', homePlaceholder: '  winner   sf1 ', awayPlaceholder: 'LOSER SF1' });
    const sides = feedSidesOf(sf1, [sf1, loose]).map(s => `${s.game.id}:${s.side}:${s.kind}`);
    assert.deepEqual(sides, ['x:home:winner', 'x:away:loser']);
  });

  it('never crosses a division or a different bracket, and keeps a game with no bracket id in scope', () => {
    const otherDivision = g({ id: 'a', divisionId: 'u15', homePlaceholder: 'Winner SF1' });
    const otherBracket = g({ id: 'b', bracketId: 'b2', homePlaceholder: 'Winner SF1' });
    const noBracket = g({ id: 'c', bracketId: null, homePlaceholder: 'Winner SF1' });
    assert.deepEqual(feedSidesOf(sf1, [otherDivision, otherBracket, noBracket]).map(s => s.game.id), ['c']);
  });

  it('a pool game feeds nothing', () => {
    assert.deepEqual(feedSidesOf({ ...sf1, isPlayoff: false }, bracket), []);
  });
});

describe('feedOutcome', () => {
  it('is null for a tie, an undecided game or a missing team', () => {
    assert.equal(feedOutcome({ ...sf1, homeScore: 5, awayScore: 5 }), null);
    assert.equal(feedOutcome({ ...sf1, status: 'submitted' }), null);
    assert.equal(feedOutcome({ ...sf1, homeTeamId: null }), null);
    assert.deepEqual(feedOutcome(sf1Flipped), { winner: 'thunder', loser: 'hawks' });
  });
});

describe('playedFeedConflicts', () => {
  it('lists each played game the new result would re-point', () => {
    const c = playedFeedConflicts(sf1Flipped, bracket).map(x => `${x.game.id}:${x.side}:${x.current}>${x.expected}`);
    assert.deepEqual(c, ['fin:home:hawks>thunder', 'p3:home:thunder>hawks']);
  });

  it('is empty when the winner does not change, or the next games are unplayed', () => {
    assert.deepEqual(playedFeedConflicts(sf1, bracket), []);
    const unplayed = [sf1, sf2, { ...fin, status: 'scheduled' }, { ...p3, status: 'scheduled' }];
    assert.deepEqual(playedFeedConflicts(sf1Flipped, unplayed), []);
  });

  it('lists the later played games a "move" carries the change into, in the order it reaches them', () => {
    const qf1 = g({ id: 'qf1', bracketCode: 'QF1', awayTeamId: 'thunder', homeTeamId: 'kings', awayScore: 4, homeScore: 2, status: 'completed' });
    const sfA = g({ id: 'sfA', bracketCode: 'SF1', homePlaceholder: 'Winner QF1', awayPlaceholder: 'Winner QF2', homeTeamId: 'kings', awayTeamId: 'storm', homeScore: 5, awayScore: 1, status: 'completed' });
    const finA = g({ id: 'finA', bracketCode: 'FIN', homePlaceholder: 'Winner SF1', awayPlaceholder: 'Winner SF2', homeTeamId: 'kings', awayTeamId: 'bolts', homeScore: 3, awayScore: 2, status: 'completed' });
    const c = playedFeedConflicts(qf1, [qf1, sfA, finA]).map(x => `${x.game.id}:${x.current}>${x.expected}`);
    assert.deepEqual(c, ['sfA:kings>thunder', 'finA:kings>thunder']);
  });

  it('stops on a malformed bracket that feeds itself', () => {
    const a = g({ id: 'a', bracketCode: 'A', homePlaceholder: 'Winner B', awayTeamId: 'y', homeTeamId: 'x', homeScore: 2, awayScore: 1, status: 'completed' });
    const b = g({ id: 'b', bracketCode: 'B', homePlaceholder: 'Winner A', awayTeamId: 'z', homeTeamId: 'w', homeScore: 2, awayScore: 1, status: 'completed' });
    assert.ok(playedFeedConflicts(a, [a, b]).length <= 2);
  });

  it('a game fed on both sides (a Grand Final reset) lists both sides', () => {
    const gf = g({ id: 'gf', bracketCode: 'GF', homeTeamId: 'wb', awayTeamId: 'lb', homeScore: 2, awayScore: 5, status: 'completed' });
    const gf2 = g({ id: 'gf2', bracketCode: 'GF2', homePlaceholder: 'Winner GF', awayPlaceholder: 'Loser GF', homeTeamId: 'wb', awayTeamId: 'lb', homeScore: 1, awayScore: 0, status: 'completed' });
    const c = playedFeedConflicts(gf, [gf, gf2]).map(x => `${x.side}:${x.kind}`);
    assert.deepEqual(c, ['home:winner', 'away:loser']);
  });

  it('counts a pending score as played, and asks nothing for a played side still empty', () => {
    assert.equal(playedFeedConflicts(sf1Flipped, [sf1, { ...fin, status: 'submitted' }]).length, 1);
    assert.deepEqual(playedFeedConflicts(sf1Flipped, [sf1, { ...fin, homeTeamId: null }]), []);
  });
});

describe('feedWrites (the advancer)', () => {
  it('unplayed games follow the new winner, as before', () => {
    const unplayed = [sf1, { ...fin, status: 'scheduled' }, { ...p3, status: 'scheduled' }];
    const w = feedWrites(sf1Flipped, unplayed, 'thunder', 'hawks').map(x => [x.game.id, x.homeTeamId, x.played]);
    assert.deepEqual(w, [['fin', 'thunder', false], ['p3', 'hawks', false]]);
  });

  it('never rewrites a played game without an answer, or with "keep" (A1)', () => {
    assert.deepEqual(feedWrites(sf1Flipped, bracket, 'thunder', 'hawks'), []);
    assert.deepEqual(feedWrites(sf1Flipped, bracket, 'thunder', 'hawks', 'keep'), []);
  });

  it('"move" swaps the teams in the played games, winner and loser sides', () => {
    const w = feedWrites(sf1Flipped, bracket, 'thunder', 'hawks', 'move').map(x => [x.game.id, x.homeTeamId, x.played]);
    assert.deepEqual(w, [['fin', 'thunder', true], ['p3', 'hawks', true]]);
  });

  it('fills an empty side of a played game, and writes nothing when the team is already right', () => {
    const w = feedWrites(sf1, [sf1, { ...fin, homeTeamId: null }], 'hawks', 'thunder');
    assert.deepEqual(w.map(x => [x.game.id, x.homeTeamId]), [['fin', 'hawks']]);
    assert.deepEqual(feedWrites(sf1, bracket, 'hawks', 'thunder'), []);
  });

  it('"move" carries through two rounds when re-run from the moved game', () => {
    const qf1 = g({ id: 'qf1', bracketCode: 'QF1', awayTeamId: 'thunder', homeTeamId: 'kings', awayScore: 2, homeScore: 4, status: 'completed' });
    const sfA = g({ id: 'sfA', bracketCode: 'SF1', homePlaceholder: 'Winner QF1', awayPlaceholder: 'Winner QF2', homeTeamId: 'kings', awayTeamId: 'storm', homeScore: 5, awayScore: 1, status: 'completed' });
    const finA = g({ id: 'finA', bracketCode: 'FIN', homePlaceholder: 'Winner SF1', awayPlaceholder: 'Winner SF2', homeTeamId: 'kings', awayTeamId: 'bolts', homeScore: 3, awayScore: 2, status: 'completed' });
    const games = [qf1, sfA, finA];
    // QF1 re-scored so Thunder won; the organizer says the later games were entered under the wrong team.
    const first = feedWrites({ ...qf1, awayScore: 4, homeScore: 2 }, games, 'thunder', 'kings', 'move');
    assert.deepEqual(first.map(x => [x.game.id, x.homeTeamId]), [['sfA', 'thunder']]);
    // The advancer then re-runs from the moved Semifinal, whose winner is now Thunder.
    const sfMoved = { ...sfA, homeTeamId: 'thunder' };
    const out = feedOutcome(sfMoved)!;
    const second = feedWrites(sfMoved, [qf1, sfMoved, finA], out.winner, out.loser, 'move');
    assert.deepEqual(second.map(x => [x.game.id, x.homeTeamId]), [['finA', 'thunder']]);
  });
});

describe('feedMismatches (the organizer’s note)', () => {
  it('names the game that fed a kept played game', () => {
    const kept = [{ ...sf1Flipped }, sf2, fin, p3];
    const m = feedMismatches(kept);
    assert.deepEqual([...m.keys()].sort(), ['fin', 'p3']);
    assert.equal(m.get('fin')![0].id, 'sf1');
  });

  it('is empty for a bracket that agrees, an unplayed game, or a source reverted to scheduled', () => {
    assert.equal(feedMismatches(bracket).size, 0);
    assert.equal(feedMismatches([sf1Flipped, { ...fin, status: 'scheduled' }]).size, 0);
    assert.equal(feedMismatches([{ ...sf1, status: 'scheduled', homeScore: null, awayScore: null }, fin]).size, 0);
  });

  it('leaves a code that could mean more than one game alone', () => {
    const twin = g({ id: 'sf1b', bracketId: null, bracketCode: 'SF1', awayTeamId: 'x', homeTeamId: 'y', awayScore: 1, homeScore: 0, status: 'completed' });
    const finNoBracket = { ...fin, bracketId: null };
    assert.equal(feedMismatches([sf1Flipped, twin, finNoBracket]).size, 0);
  });
});

describe('sameOutcome', () => {
  it('a margin fix keeps the outcome; a flip, a tie or an unscored game does not', () => {
    assert.equal(sameOutcome(sf1, { ...sf1, homeScore: 9 }), true);
    assert.equal(sameOutcome(sf1, sf1Flipped), false);
    assert.equal(sameOutcome(sf1, { ...sf1, homeScore: 4, awayScore: 4 }), false);
    assert.equal(sameOutcome({ ...sf1, status: 'scheduled' }, sf1), false);
  });
});

describe('feedWrites with a missing team', () => {
  it('never clears or fills a side with nothing', () => {
    assert.deepEqual(feedWrites(sf1, [sf1, { ...fin, status: 'scheduled' }], '', ''), []);
  });
});

describe('isPlayedStatus', () => {
  it('pending, final and forfeit are played; scheduled and cancelled are not', () => {
    assert.deepEqual(['submitted', 'completed', 'forfeit', 'scheduled', 'cancelled'].map(isPlayedStatus), [true, true, true, false, false]);
  });
});
