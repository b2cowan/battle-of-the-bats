import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Game } from '../../lib/types';
import { hasPoolResult, isSettledPoolGame } from '../../lib/playoff-feeds.ts';
import { lastPoolGameLine, playoffTeamsPutIn, roundRobinEndedBy, standingsSlotWaiting } from '../../lib/round-robin-end.ts';
import { GAME_WINDOW_WORDS, RAIN_DELAY_WORDS } from '../../lib/schedule-words.ts';

/**
 * Tournament follow-up A2 (owner ruling 2026-12-01, option C): a cancelled pool game counts as done, and the one game
 * whose cancel or delete ends a round robin says so before it is pressed.
 */

let n = 0;
const game = (over: Partial<Game>): Game => ({
  id: `g${++n}`, tournamentId: 't', divisionId: 'u11', date: '2026-06-13', time: '14:00:00', location: '',
  homeTeamId: '', awayTeamId: '', status: 'scheduled', isPlayoff: false, ...over,
} as Game);

const TEAMS = ['rapids', 'cyclones', 'marauders', 'sharks'].map(id => ({ id, name: id, divisionId: 'u11', status: 'accepted' }));
const rr = (away: string, home: string, as: number, hs: number) =>
  game({ status: 'completed', awayTeamId: away, homeTeamId: home, awayScore: as, homeScore: hs });
const played = [
  rr('rapids', 'sharks', 9, 1), rr('rapids', 'marauders', 6, 2), rr('rapids', 'cyclones', 5, 3),
  rr('cyclones', 'sharks', 7, 2), rr('marauders', 'sharks', 8, 4),
];
const last = game({ id: 'last', awayTeamId: 'cyclones', homeTeamId: 'marauders' });
const sf1 = game({ id: 'sf1', isPlayoff: true, bracketCode: 'SF1', awayPlaceholder: 'Seed #1', homePlaceholder: 'Seed #4' });
const sf2 = game({ id: 'sf2', isPlayoff: true, bracketCode: 'SF2', awayPlaceholder: 'Seed #2', homePlaceholder: 'Seed #3' });
const fin = game({ id: 'fin', isPlayoff: true, bracketCode: 'FIN', awayPlaceholder: 'Winner SF1', homePlaceholder: 'Winner SF2' });
const games = [...played, last, sf1, sf2, fin];

const U11 = { id: 'u11', name: 'U11', scheduleVisibility: 'published', playoffConfig: { tieBreakers: ['rd'] } as never };
const input = (over: Partial<Parameters<typeof lastPoolGameLine>[1]> = {}) =>
  ({ games, divisions: [U11], teams: TEAMS, canAlertFollowers: true, ...over });

describe('one rule for "the round robin is over" (Ask 2)', () => {
  test('final, forfeited and cancelled are settled; a pending score and a game to play are not', () => {
    assert.deepEqual(
      ['completed', 'forfeit', 'cancelled', 'submitted', 'scheduled', null].map(isSettledPoolGame),
      [true, true, true, false, false, false],
    );
  });
  test('a result is final or forfeited: a cancelled game counts nothing in the standings', () => {
    assert.deepEqual(['completed', 'forfeit', 'cancelled', 'submitted'].map(hasPoolResult), [true, true, false, false]);
  });
});

describe('the game whose going ends a round robin', () => {
  test('the last open pool game, while a playoff slot waits on the standings', () => {
    assert.deepEqual(roundRobinEndedBy(['last'], games), ['u11']);
  });
  test('not while another pool game is still to play, or waits for approval', () => {
    const open = game({ awayTeamId: 'sharks', homeTeamId: 'rapids' });
    assert.deepEqual(roundRobinEndedBy(['last'], [...games, open]), []);
    assert.deepEqual(roundRobinEndedBy(['last'], [...games, { ...open, status: 'submitted' }]), []);
    // …but both going at once (a rain delay cancelling the two) ends it.
    assert.deepEqual(roundRobinEndedBy(['last', open.id], [...games, open]), ['u11']);
  });
  test('a cancelled or forfeited pool game is already settled and holds nothing open', () => {
    const rainedOut = game({ status: 'cancelled', awayTeamId: 'sharks', homeTeamId: 'rapids' });
    const forfeit = game({ status: 'forfeit', awayTeamId: 'sharks', homeTeamId: 'cyclones' });
    assert.deepEqual(roundRobinEndedBy(['last'], [...games, rainedOut, forfeit]), ['u11']);
  });
  test('a game already settled ends nothing; a playoff game is never the one', () => {
    assert.deepEqual(roundRobinEndedBy([played[0].id], games), []);
    assert.deepEqual(roundRobinEndedBy(['sf1'], games), []);
  });
  test('nothing waits once every standings slot holds a team, or the only one waiting has started', () => {
    const filled = games.map(g => (g.id === 'sf1' || g.id === 'sf2' ? { ...g, homeTeamId: 'x', awayTeamId: 'y' } : g));
    assert.deepEqual(roundRobinEndedBy(['last'], filled), []);
    const started = filled.map(g => (g.id === 'sf2' ? { ...g, homeTeamId: '', status: 'submitted' } : g));
    assert.deepEqual(roundRobinEndedBy(['last'], started), []);
    // A bracket of Winner/Loser slots only (seeded by hand) never waits on the standings.
    assert.deepEqual(roundRobinEndedBy(['last'], [...played, last, fin]), []);
  });
  test('a pool slot ("2nd Pool A") waits the same as a seed', () => {
    const qf = game({ id: 'qf', isPlayoff: true, bracketCode: 'SF1', awayPlaceholder: '2nd Pool A', homePlaceholder: '1st Pool B' });
    assert.deepEqual(roundRobinEndedBy(['last'], [...played, last, qf]), ['u11']);
  });
  test('a round robin rained out whole ends nothing: no result decided any seed (review 2026-12-01)', () => {
    const rainedOut = played.map(g => ({ ...g, status: 'cancelled' as const }));
    assert.deepEqual(roundRobinEndedBy(['last'], [...rainedOut, last, sf1, sf2]), []);
    assert.equal(lastPoolGameLine(last, input({ games: [...rainedOut, last, sf1, sf2] })), null);
    // A rain delay cancelling every game still to play at once, with no result before it, ends nothing either.
    const unplayed = played.map(g => ({ ...g, status: 'scheduled' as const }));
    assert.deepEqual(roundRobinEndedBy([...unplayed.map(g => g.id), 'last'], [...unplayed, last, sf1, sf2]), []);
  });
  test('the cancel reply: is a standings slot still waiting after the fill?', () => {
    assert.equal(standingsSlotWaiting(games, 'u11'), true);
    const filled = games.map(g => (g.id === 'sf1' || g.id === 'sf2' ? { ...g, homeTeamId: 'x', awayTeamId: 'y' } : g));
    assert.equal(standingsSlotWaiting(filled, 'u11'), false);
  });
  test('another division is untouched', () => {
    const other = game({ id: 'o', divisionId: 'u13', awayTeamId: 'a', homeTeamId: 'b' });
    assert.deepEqual(roundRobinEndedBy(['last', 'o'], [...games, other]), ['u11']);
  });
});

describe('the window\'s line: its second half follows "Who sees it"', () => {
  test('a published division on a plan with alerts: staff and followers are told', () => {
    assert.deepEqual(lastPoolGameLine(last, input()), { divisionId: 'u11', tell: 'told' });
  });
  test('unpublished, without alerts, or already announced: nobody is told', () => {
    assert.equal(lastPoolGameLine(last, input({ divisions: [{ ...U11, scheduleVisibility: 'unpublished' }] }))?.tell, 'none');
    assert.equal(lastPoolGameLine(last, input({ canAlertFollowers: false }))?.tell, 'none');
    assert.equal(lastPoolGameLine(last, input({ divisions: [{ ...U11, playoffsAnnouncedAt: '2026-06-13T20:00:00Z' }] }))?.tell, 'none');
  });
  test('a tie the cancel leaves for a coin toss: told once the toss is recorded', () => {
    // Cyclones and Marauders finish 1–1 with the game between them cancelled: tied for 2nd, no head-to-head.
    const coin = { ...U11, playoffConfig: { tieBreakers: ['coin'] } as never };
    assert.equal(lastPoolGameLine(last, input({ divisions: [coin] }))?.tell, 'toldAfterToss');
  });
  test('no line on any other game, a cancelled one, or a playoff game', () => {
    assert.equal(lastPoolGameLine(played[0], input()), null);
    assert.equal(lastPoolGameLine({ ...last, status: 'cancelled' }, input()), null);
    assert.equal(lastPoolGameLine(sf1, input()), null);
    assert.equal(lastPoolGameLine(null, input()), null);
  });
  test('the words, as drawn', () => {
    const L = GAME_WINDOW_WORDS.lastPoolGame;
    assert.equal(L.lead, 'Last round-robin game still to play.');
    assert.equal(L.rest('U11', 'told'), " Cancelling or deleting it puts U11’s playoff teams in from the standings, and your staff and the teams' followers are told the playoffs are set.");
    assert.equal(L.rest('U11', 'none'), " Cancelling or deleting it puts U11’s playoff teams in from the standings.");
    assert.ok(L.rest('U11', 'toldAfterToss').endsWith('are told the playoffs are set once the coin toss is recorded.'));
    assert.equal(GAME_WINDOW_WORDS.playoffTeamsPutIn('U11'), "U11’s playoff teams were put in when this game was cancelled. If you reinstate it, they're worked out again once it's scored.");
    assert.equal(RAIN_DELAY_WORDS.endsRoundRobin('U11'), "This cancels U11’s last round-robin game, so U11’s playoff teams are put in from the standings.");
  });
});

describe('the line under Reinstate game', () => {
  const cancelled = { ...last, status: 'cancelled' as const };
  const filled = [...played, cancelled, { ...sf1, homeTeamId: 'sharks', awayTeamId: 'rapids' }, { ...sf2, homeTeamId: 'marauders', awayTeamId: 'cyclones' }, fin];
  test('while a playoff game it filled is still to play', () => {
    assert.equal(playoffTeamsPutIn('u11', filled), true);
  });
  test('not once every filled game has started, nor while the round robin is open again', () => {
    const started = filled.map(g => (g.id === 'sf1' || g.id === 'sf2' ? { ...g, status: 'completed' as const } : g));
    assert.equal(playoffTeamsPutIn('u11', started), false);
    const reopened = filled.map(g => (g.id === 'last' ? { ...g, status: 'scheduled' as const } : g));
    assert.equal(playoffTeamsPutIn('u11', reopened), false);
    assert.equal(playoffTeamsPutIn(null, filled), false);
  });
});
