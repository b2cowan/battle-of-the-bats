/**
 * Club Website loose ends, Session B, ask 3 (owner 2026-12-21): the calendar feeds carry the closure mark. A closed place's
 * rep game leads with the SCREENS' word and keeps its time; a house league game postponed by a closure keeps "Postponed · "
 * and says which place closed. The words are the screens' own (`MARK_WORDS`), never a second spelling.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { teamFeedEntries, CLOSED_LEAD, type FeedTeamEvent } from '../../lib/export/team-feed-words.ts';
import { MARK_WORDS } from '../../lib/place-closures.ts';
import { leagueEntries } from '../../lib/family-league-entries.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

function ev(over: Partial<FeedTeamEvent> = {}): FeedTeamEvent {
  return {
    id: 'g1', name: 'vs Oakridge Hawks', eventType: 'league_game', opponent: 'Oakridge Hawks', homeAway: 'home',
    startsAt: '2026-10-15T22:30:00.000Z', endsAt: null, arrivalTime: null,
    location: 'Lions Park', locationAddress: null, fieldNumber: null, status: 'scheduled', ...over,
  };
}
const one = (reader: 'coach' | 'family', e: FeedTeamEvent) => teamFeedEntries({ teamName: '13U AAA', sport: null, reader, events: [e] })[0];

describe('a rep game at a closed place', () => {
  it('leads with the screens\' word for each reader, and keeps its time', () => {
    const marked = ev({ mark: { place: 'Lions Park' } });
    const coach = one('coach', marked);
    const family = one('family', marked);
    assert.equal(coach.title, `${MARK_WORDS.coachPill} · 13U AAA vs Oakridge Hawks`);
    assert.equal(family.title, `${MARK_WORDS.pill} · 13U AAA vs Oakridge Hawks`);
    assert.equal(CLOSED_LEAD.coach, 'Needs a new date · ');
    assert.equal(CLOSED_LEAD.family, 'Place closed · ');
    assert.equal(coach.startsAtIso, marked.startsAt, 'the time stays until someone moves the game');
    assert.equal(coach.cancelled, false, 'it is not free time: the game may still be played');
  });
  it('an unmarked game, and a game already called off, read as they did', () => {
    assert.equal(one('coach', ev()).title, '13U AAA vs Oakridge Hawks');
    assert.equal(one('family', ev({ mark: null })).title, '13U AAA vs Oakridge Hawks');
    assert.equal(one('coach', ev({ mark: { place: 'Lions Park' }, status: 'cancelled' })).title, 'Cancelled · 13U AAA vs Oakridge Hawks');
  });
});

describe('a house league game postponed because the club closed its place', () => {
  const postponed = ev({ status: 'postponed', closedPlace: 'Lions Park' });
  it('keeps "Postponed · " and names the place in the screens\' sentence, for a coach and a family', () => {
    for (const reader of ['coach', 'family'] as const) {
      const e = one(reader, postponed);
      assert.equal(e.title, 'Postponed · 13U AAA vs Oakridge Hawks');
      assert.match(e.description ?? '', new RegExp(MARK_WORDS.line({ place: 'Lions Park' })));
      assert.equal(e.cancelled, true);
    }
  });
  it('says nothing of a closure for a game postponed for another reason, or one given a date since', () => {
    assert.equal(one('coach', ev({ status: 'postponed' })).description, undefined);
    assert.equal(one('family', ev({ status: 'scheduled', closedPlace: 'Lions Park' })).description, undefined);
  });
  it('reaches the family\'s feed row through the house league entries', () => {
    const [row] = leagueEntries([postponed], Date.parse('2026-10-01T00:00:00Z'));
    assert.equal(row.closedPlace, 'Lions Park');
    assert.equal(row.mark, null, 'the screens still show a house league game as postponed itself');
  });
});

describe('where the feeds read it', () => {
  it('the rep coach\'s feed reads the marks once, by ids, and merges them on', () => {
    const feed = read('lib/coach-calendar-feed.ts');
    assert.match(feed, /repMarkWords\(org\.id, events\.map\(e => e\.id\)\)/);
    assert.match(feed, /marks\[e\.id\] \? \{ \.\.\.e, mark: marks\[e\.id\] \} : e/);
  });
  it('the house league reader asks only about games that are postponed now, and a failed read is no reason', () => {
    const src = read('lib/house-league-coach.ts');
    assert.match(src, /g\.status === 'postponed'\)\.map\(g => g\.id\)/);
    assert.match(src, /leagueClosureReasons\(p\.orgId, postponed\)\.catch\(\(\) => null\)/);
  });
  it('the family and public feeds hand their entries straight in, so the mark the screens carry is the mark the feed carries', () => {
    assert.match(read('lib/family-calendar.ts'), /events: s\.entries\.filter\(e => e\.eventType !== CLUB_EVENT_ENTRY_TYPE\)/);
    assert.match(read('app/[orgSlug]/teams/[teamSlug]/calendar/route.ts'), /events: view\.entries,/);
  });
});

describe('the coach\'s downloaded file speaks the feed\'s words, closure mark included (review finding 1, 2026-12-22)', () => {
  const game = {
    id: 'g1', name: 'vs Oakridge Hawks', eventType: 'league_game', isScrimmage: false, opponent: 'Oakridge Hawks', homeAway: 'home',
    startsAt: '2026-10-15T22:30:00.000Z', endsAt: null, arrivalTime: null, uniform: null, description: null,
    location: 'Lions Park', locationAddress: null, fieldNumber: null, status: 'scheduled',
  } as const;
  it('a game the screen marks leads with "Needs a new date", and keeps its time', async () => {
    const { coachScheduleCalendarEntries } = await import('../../lib/export/schedule-calendar.ts');
    const [marked, plain] = coachScheduleCalendarEntries([game, { ...game, id: 'g2' }], {
      teamName: '13U AAA', sport: 'softball', closureMarks: { g1: { place: 'Lions Park' } },
    });
    assert.equal(marked.title, `${MARK_WORDS.coachPill} · 13U AAA vs Oakridge Hawks`);
    assert.equal(marked.startsAtIso, game.startsAt);
    assert.equal(plain.title, '13U AAA vs Oakridge Hawks', 'a game with no mark reads as it did');
  });
  it('the Schedule screen hands its marks to the file', () => {
    const page = read('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx');
    const call = page.slice(page.indexOf('coachScheduleCalendarEntries(events, {'));
    assert.match(call.slice(0, 400), /closureMarks,/);
  });
});
