import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { gameIsAsked, gameStartOrPlaceMoved, practiceDatesAsked, practiceMoved, type BookedAt } from '../../lib/league-booking-moved.ts';
import { readCode } from './_source-code.ts';

/**
 * A PLACING REFUSAL IS SAID ONCE (owner 2026-12-01): red under Venue with Create or ✓ greyed. Because the line now holds
 * the button, it may only speak where the save would refuse — one rule of "moved" for the saves and the live check.
 */
const WAS: BookedAt = {
  startsAt: '2027-07-13T22:00:00+00:00', endsAt: '2027-07-13T23:30:00+00:00',
  orgVenueId: 'park', orgVenueFacilityId: 'd2', location: 'Generate Walk Park, Diamond 2',
};
const SAME = { ...WAS, startsAt: '2027-07-13T22:00:00.000Z', endsAt: '2027-07-13T23:30:00.000Z' };

describe('what moves a booking', () => {
  it('a game: its start, venue or facility — never its end time', () => {
    assert.equal(gameStartOrPlaceMoved(WAS, SAME), false);
    assert.equal(gameStartOrPlaceMoved(WAS, { ...SAME, startsAt: '2027-07-14T22:00:00.000Z' }), true);
    assert.equal(gameStartOrPlaceMoved(WAS, { ...SAME, orgVenueId: 'school' }), true);
    assert.equal(gameStartOrPlaceMoved(WAS, { ...SAME, orgVenueFacilityId: 'd1' }), true);
    const longer = { ...SAME, endsAt: '2027-07-14T00:00:00.000Z' };
    assert.equal(gameStartOrPlaceMoved(WAS, longer), false);
    // A start that isn't a time is never "left where it was": an undated game sent one is still asked where it may go.
    assert.equal(gameStartOrPlaceMoved({ ...WAS, startsAt: null }, { ...SAME, startsAt: '' }), true);
  });
  it('a practice: its start, end or place; a renamed venue moves nothing, a retyped place does', () => {
    assert.equal(practiceMoved(WAS, SAME), false);
    assert.equal(practiceMoved(WAS, { ...SAME, endsAt: '2027-07-14T00:00:00.000Z' }), true);
    assert.equal(practiceMoved(WAS, { ...SAME, location: 'Renamed Park, Diamond 2' }), false);
    const typed = { ...WAS, orgVenueId: null, orgVenueFacilityId: null, location: 'The back field ' };
    assert.equal(practiceMoved(typed, { ...typed, location: 'The back field' }), false);
    assert.equal(practiceMoved(typed, { ...typed, location: 'The front field' }), true);
  });
});

describe('what the live check asks, so it never holds a save the server would take', () => {
  it('a game: a new one, one coming back on, or one moved; never one left where it was, or one that couldn\'t be read', () => {
    const on = { ...WAS, status: 'scheduled' };
    assert.equal(gameIsAsked(false, null, SAME), true);
    assert.equal(gameIsAsked(true, null, SAME), false);
    assert.equal(gameIsAsked(true, on, SAME), false);
    assert.equal(gameIsAsked(true, { ...on, status: 'completed' }, SAME), false);
    assert.equal(gameIsAsked(true, on, { ...SAME, orgVenueFacilityId: 'd1' }), true);
    assert.equal(gameIsAsked(true, { ...on, status: 'postponed' }, SAME), true);
    assert.equal(gameIsAsked(true, { ...on, status: 'cancelled' }, SAME), true);
  });
  const place = { orgVenueId: 'park', orgVenueFacilityId: 'd2', location: 'Generate Walk Park, Diamond 2' };
  const first = { startsAt: SAME.startsAt, endsAt: SAME.endsAt };
  const second = { startsAt: '2027-07-20T22:00:00.000Z', endsAt: '2027-07-20T23:30:00.000Z' };
  const standing = [{ ...WAS, id: 'a' }, { ...WAS, ...second, id: 'b' }];
  it('a new practice or series: every date that has a start', () => {
    assert.deepEqual(practiceDatesAsked([first, { startsAt: null, endsAt: null }, second], [], [], place), [first, second]);
  });
  it('an edit: only the dates it moves, each held against its own practice by id', () => {
    assert.deepEqual(practiceDatesAsked([first, second], ['a', 'b'], standing, place), []);
    const later = { ...second, endsAt: '2027-07-21T00:00:00.000Z' };
    assert.deepEqual(practiceDatesAsked([first, later], ['a', 'b'], standing, place), [later]);
    // Another admin moved "a" to another day: it is still held against itself, so its old date reads as a move.
    assert.deepEqual(practiceDatesAsked([first], ['b'], standing, place), [first]);
    assert.deepEqual(practiceDatesAsked([first, second], ['a', 'b'], standing, { ...place, orgVenueFacilityId: 'd1' }), [first, second]);
  });
  it('an edit whose practices couldn\'t be read asks nothing', () => {
    assert.deepEqual(practiceDatesAsked([first], ['a'], [], place), []);
  });
});

describe('the saves and the live line read that one rule', () => {
  const API = 'app/api/admin/house-league/seasons/[seasonId]';
  it('both saves and the venue check ask it', () => {
    assert.match(readCode(`${API}/schedule/[gameId]/route.ts`), /const moved = slotRevived \|\| gameStartOrPlaceMoved\(/);
    assert.match(readCode(`${API}/practices/[practiceId]/route.ts`), /return practiceMoved\(/);
    const check = readCode(`${API}/venue-check/route.ts`);
    assert.match(check, /&& gameIsAsked\(editedIds\.length > 0, editing && \{ \.\.\.standingAt\(editing\), status: editing\.status \},/);
    assert.match(check, /occurrences: practiceDatesAsked\(slots, excludePracticeIds, standing\.map\(/);
    // A team that couldn't be read never greys a button on a guess.
    assert.match(check, /const placed = !divisionId \? null :/);
  });
  it('the placing answer holds the button, in red, and the window doesn\'t repeat it', () => {
    const hook = readCode('components/admin/kit/club/league/schedule/useLeagueLine.tsx');
    assert.match(hook, /refused: !!refusal \|\| !!placing,/);
    assert.match(hook, /\{placing && <WhereLine tone="refuse" rest=\{placing\.words\}/);
    assert.match(readCode('components/admin/kit/club/league/schedule/GameWindow.tsx'), /const errorLine = error && error !== placingSaid &&/);
  });
  it('the permit\'s quiet line is left out under the placing refusal', () => {
    // The club's-time line since the Scheduling simplicity pass (Session A): still left out under the placing refusal.
    assert.match(readCode('components/admin/kit/club/league/schedule/useLeagueLine.tsx'), /\{timeSaid && !placing && \(\s*<ClubTimeLine line=\{timeSaid\}/);
  });
  it('the button is held until the line has answered, and a check that can\'t answer lets go', () => {
    assert.match(readCode('components/admin/kit/club/league/schedule/useLeagueLine.tsx'), /checking: checking \|\| pending,/);
    const check = readCode('components/venue/useClashCheck.ts');
    assert.match(check, /const pending = key !== null && state\?\.key !== key && unanswered !== key;/);
    assert.match(check, /\.catch\(\(\) => \{ if \(live\) setUnanswered\(key\); \}\);/);
    assert.match(check, /setTimeout\(\(\) => setUnanswered\(key\), GIVE_UP_MS\)/);
    // Back on a question that failed before, the button is held again.
    assert.match(check, /if \(asked !== key\) \{ setAsked\(key\); setUnanswered\(null\); \}/);
    assert.match(readCode('components/admin/kit/club/league/practices/PracticeFormWindow.tsx'), /const blocked = refused \|\| checking \|\|/);
  });
});
