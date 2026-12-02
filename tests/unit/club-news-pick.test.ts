import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NEWS_PICK_NO_TEAM, NEWS_PICK_PAGE, pickDetail, pickPage, type NewsPickRow } from '../../lib/club-news-pick';
import { pickChosen, pickShowMore } from '../../lib/club-news-words';

/** Add from Photos as one searchable grid (owner 2026-12-02, asks A1–A6): the words a tile shows are the words Search reads. */
describe('Add from Photos: the second caption line (A5)', () => {
  it('a game reads "Lakeside game, Nov 30"', () => {
    assert.equal(pickDetail({ kind: 'game', label: 'Lakeside game', on: '2026-11-30' }), 'Lakeside game, Nov 30');
  });
  it('a tournament reads its name and the day', () => {
    assert.equal(pickDetail({ kind: 'tournament', label: 'Fall Classic', on: '2026-11-30' }), 'Fall Classic, Nov 30');
  });
  it('a photo with no game says only its date, never "No game"', () => {
    const line = pickDetail({ kind: 'none', label: 'No game', on: '2026-12-01' });
    assert.equal(line, 'Dec 1');
    assert.ok(!/no game/i.test(line));
  });
});

const row = (id: string, team: string | null, on: string, o: Partial<NewsPickRow> = {}): NewsPickRow => ({
  id, teamId: team ? `t-${team}` : null, team, kind: 'game', label: `${team ?? 'Club'} game`, on, eventId: null, ...o,
});
const NONE = { q: '', teamIds: new Set<string>(), skip: new Set<string>(), firstEventId: null, offset: 0, noTeam: 'No team' };
const ids = (r: { page: NewsPickRow[] }) => r.page.map(p => p.id);

describe('Add from Photos: the page', () => {
  const rows = [
    row('a', 'Martens', '2026-11-30'), row('b', 'Falcons', '2026-12-02'), row('c', 'Martens', '2026-12-02'),
    row('d', null, '2026-12-01', { kind: 'none', label: '' }), row('e', 'Otters', '2026-11-20'),
  ];

  it('lists newest day first, and a tie keeps the order the photos arrived in', () => {
    assert.deepEqual(ids(pickPage(rows, NONE)), ['b', 'c', 'd', 'a', 'e']);
  });

  it('Search finds a team, a game or a date, in any case, every word typed', () => {
    assert.deepEqual(ids(pickPage(rows, { ...NONE, q: 'MARTENS' })), ['c', 'a']);
    assert.deepEqual(ids(pickPage(rows, { ...NONE, q: 'nov 30' })), ['a']);
    assert.deepEqual(ids(pickPage(rows, { ...NONE, q: 'martens dec' })), ['c']);
    assert.deepEqual(ids(pickPage(rows, { ...NONE, q: 'martens falcons' })), []);
  });

  it('a photo with no team is found as "No team"', () => {
    assert.deepEqual(ids(pickPage(rows, { ...NONE, q: 'no team' })), ['d']);
  });

  it('the Team pill narrows to the teams ticked, and "no team" has its own id', () => {
    assert.deepEqual(ids(pickPage(rows, { ...NONE, teamIds: new Set(['t-Martens', 't-Otters']) })), ['c', 'a', 'e']);
    assert.deepEqual(ids(pickPage(rows, { ...NONE, teamIds: new Set([NEWS_PICK_NO_TEAM]) })), ['d']);
  });

  it('options come from the records, counts from the rows: a team a search empties stays, at 0', () => {
    const r = pickPage(rows, { ...NONE, q: 'falcons' });
    assert.deepEqual(r.teams.map(t => `${t.name}:${t.count}`), ['Falcons:1', 'Martens:0', 'Otters:0', 'No team:0']);
  });

  it('a team ticked does not change the counts (they are over what Search admits)', () => {
    const r = pickPage(rows, { ...NONE, teamIds: new Set(['t-Otters']) });
    assert.equal(r.total, 1);
    assert.deepEqual(r.teams.map(t => `${t.name}:${t.count}`), ['Falcons:1', 'Martens:2', 'Otters:1', 'No team:1']);
  });

  it('what the post already holds is left out, of the list and of the counts', () => {
    const r = pickPage(rows, { ...NONE, skip: new Set(['c']) });
    assert.deepEqual(ids(r), ['b', 'd', 'a', 'e']);
    assert.equal(r.teams.find(t => t.id === 't-Martens')!.count, 1);
  });

  it('a photo whose team is gone is the one "No team" option, not a second one', () => {
    const r = pickPage([...rows, row('g', null, '2026-11-01', { teamId: 't-deleted', kind: 'none', label: '' })], NONE);
    assert.equal(r.teams.filter(t => t.name === 'No team').length, 1);
    assert.equal(r.teams.find(t => t.id === NEWS_PICK_NO_TEAM)!.count, 2);
    assert.deepEqual(ids(pickPage([...rows, row('g', null, '2026-11-01', { teamId: 't-deleted', kind: 'none', label: '' })], { ...NONE, teamIds: new Set([NEWS_PICK_NO_TEAM]) })), ['d', 'g']);
  });

  it('the game a win is for leads, then newest first', () => {
    const r = pickPage([...rows, row('f', 'Otters', '2026-10-01', { eventId: 'win' })], { ...NONE, firstEventId: 'win' });
    assert.deepEqual(ids(r), ['f', 'b', 'c', 'd', 'a', 'e']);
  });
});

describe('Add from Photos: paging and the foot', () => {
  const many = Array.from({ length: 1386 }, (_, i) => row(`p${i}`, `Team ${i % 31}`, `2026-11-${String(1 + (i % 28)).padStart(2, '0')}`));

  it('a page is 40 photos, the total says how many there are, and Show more continues from where it stopped', () => {
    assert.equal(NEWS_PICK_PAGE, 40);
    const first = pickPage(many, NONE);
    const second = pickPage(many, { ...NONE, offset: 40 });
    assert.equal(first.page.length, 40);
    assert.equal(first.total, 1386);
    assert.equal(first.teams.length, 31);
    assert.equal(second.page.length, 40);
    assert.ok(first.page.every(p => !second.page.some(q => q.id === p.id)));
    assert.equal(pickPage(many, { ...NONE, offset: 1380 }).page.length, 6);
    assert.equal(pickPage(many, { ...NONE, offset: 5000 }).page.length, 0);
  });
  it('Show more says how many are shown of how many', () => {
    assert.equal(pickShowMore(40, 1386), 'Show more · 40 of 1,386 shown');
  });
  it('the foot says what is chosen out of what the post has room for', () => {
    assert.equal(pickChosen(0, 6), 'Choose up to 6');
    assert.equal(pickChosen(2, 6), '2 of 6 chosen');
    assert.equal(pickChosen(6, 6), '6 of 6 chosen, the most this post can hold');
    assert.equal(pickChosen(4, 4), '4 of 4 chosen, the most this post can hold');
  });
});
