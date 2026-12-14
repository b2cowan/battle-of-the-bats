/**
 * FAMILIES ARE TOLD ONLY FOR REAL CHANGES, AND THE COACH CHOOSES (Scheduling simplicity pass §6b, owner 2026-12-11).
 *
 * "I don't want emails going to parents when a coach changes things like attendance or notes, only for real changes to events
 * like dates, times, cancellations, etc." and "if I cancel a game I can cancel and notify or cancel and not notify".
 * Reverses walk §657 call 3 ("a series save notifies on a notes-only change", as built) and rules call 4.
 *
 * One rule (`lib/coach-event-real-change.ts`) on the event before and after the save, shared by the events PATCH (one date and
 * a series) and the pencil's tick; `notifyFamilies: false` tells no one; absent is on.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { realChange, movesWhere, shouldTellFamilies, type EventWhenWhere } from '../../lib/coach-event-real-change.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const NOW = Date.parse('2027-01-10T12:00:00Z');

// A stored event as the PATCH reads it (UTC instants), with the fields the rule must NOT read alongside.
const stored = {
  status: 'scheduled', eventType: 'practice',
  startsAt: '2027-01-20T23:00:00.000Z', endsAt: '2027-01-21T00:30:00.000Z',
  location: 'Lions Park', locationAddress: '12 Main St', fieldNumber: 'Diamond 2',
  placeId: null, orgVenueId: null, orgVenueFacilityId: null,
  description: 'Bring water', arrivalTime: '17:45', uniform: 'Blue', opponent: null as string | null,
  teamScore: null as number | null, opponentScore: null as number | null, tagIds: [] as string[],
};
const after = (o: Partial<typeof stored>) => ({ ...stored, ...o });

describe('the rule: what a save tells families about (single date)', () => {
  it('notes, arrival time, uniform, tags, opponent and a score tell nobody; nor does an unchanged re-save', () => {
    for (const o of [
      { description: 'Bring water and a hat' }, { arrivalTime: '17:30' }, { uniform: 'White' }, { tagIds: ['t1'] },
      { opponent: 'Guelph Royals 15U' }, { teamScore: 4, opponentScore: 2 }, {},
    ]) assert.equal(realChange(stored, after(o), NOW), null, JSON.stringify(o));
  });
  it('a start time, an end time alone, a date and a place each tell once', () => {
    assert.equal(realChange(stored, after({ startsAt: '2027-01-20T23:30:00.000Z' }), NOW), 'schedule_change');
    // Found 2026-12-11: an end-time-only change told nobody (the old check read start and place only).
    assert.equal(realChange(stored, after({ endsAt: '2027-01-21T01:00:00.000Z' }), NOW), 'schedule_change');
    assert.equal(realChange(stored, after({ startsAt: '2027-01-21T23:00:00.000Z', endsAt: '2027-01-22T00:30:00.000Z' }), NOW), 'schedule_change');
    assert.equal(realChange(stored, after({ location: 'Riverside Park' }), NOW), 'schedule_change');
  });
  it('a cancel and a put-back each tell once; nothing more is said of an event that stays off', () => {
    assert.equal(realChange(stored, after({ status: 'cancelled' }), NOW), 'cancelled');
    assert.equal(realChange(after({ status: 'cancelled' }), stored, NOW), 'reinstated');
    assert.equal(realChange(after({ status: 'cancelled' }), after({ status: 'cancelled', startsAt: '2027-01-21T23:00:00.000Z' }), NOW), null);
  });
  it('a date re-sent in another text form (the same instant) is not a change', () => {
    // The form sends the org's wall clock ("2027-01-20T18:00", Toronto); the database holds the UTC instant.
    assert.equal(realChange(stored, after({ startsAt: '2027-01-20T18:00', endsAt: '2027-01-20T19:30' }), NOW), null);
    assert.equal(realChange(stored, after({ startsAt: '2027-01-20T23:00:00+00:00' }), NOW), null);
    assert.equal(realChange(stored, after({ startsAt: '2027-01-20T18:30' }), NOW), 'schedule_change');
  });
});

describe('the place: links where there are links, words where there are none', () => {
  const venue: EventWhenWhere = { orgVenueId: 'v1', orgVenueFacilityId: 'f1', location: 'Lions Park', fieldNumber: 'Diamond 2' };
  it('a club venue: the venue or its facility moves it; a rename of the same venue does not', () => {
    assert.equal(movesWhere(venue, { ...venue, location: 'Lions Community Park' }), false);
    assert.equal(movesWhere(venue, { ...venue, orgVenueFacilityId: 'f2', fieldNumber: 'Diamond 1' }), true);
    assert.equal(movesWhere(venue, { ...venue, orgVenueId: 'v2' }), true);
  });
  it('the team\'s own place: the place or the field within it', () => {
    const place: EventWhenWhere = { placeId: 'p1', location: 'Home field', fieldNumber: '' };
    assert.equal(movesWhere(place, { ...place, location: 'Home Field' }), false);
    assert.equal(movesWhere(place, { ...place, placeId: 'p2' }), true);
    assert.equal(movesWhere(place, { ...place, fieldNumber: 'North' }), true);
  });
  it('typed words: a different place, address or field; spacing and blanks are not a move; gaining a link is', () => {
    const typed: EventWhenWhere = { location: 'Riverside Gym', locationAddress: null, fieldNumber: null };
    assert.equal(movesWhere(typed, { ...typed, location: ' Riverside  Gym ' }), false);
    assert.equal(movesWhere(typed, { ...typed, locationAddress: '' }), false);
    assert.equal(movesWhere(typed, { ...typed, location: 'Central Gym' }), true);
    assert.equal(movesWhere(typed, { ...typed, locationAddress: '4 Elm St' }), true);
    assert.equal(movesWhere(typed, { ...typed, orgVenueId: 'v1' }), true);
  });
});

describe('what is on the club\'s time', () => {
  const practice: EventWhenWhere = { status: 'scheduled', eventType: 'practice', startsAt: '2027-01-20T23:00:00.000Z' };
  it('a practice made a home game, and back, is told; never for a date already past', () => {
    assert.equal(realChange(practice, { ...practice, eventType: 'league_game' }, NOW), 'now_game');
    assert.equal(realChange({ ...practice, eventType: 'league_game' }, practice, NOW), 'now_practice');
    assert.equal(realChange(practice, { ...practice, eventType: 'league_game' }, Date.parse('2027-02-01T00:00:00Z')), null);
  });
});

describe('the choice: notifyFamilies', () => {
  it('false tells no one, on every real change; absent behaves as on; on over no real change sends nothing', () => {
    for (const c of ['cancelled', 'reinstated', 'schedule_change', 'now_game', 'now_practice'] as const) {
      assert.equal(shouldTellFamilies(c, { notifyFamilies: false }), false, c);
      assert.equal(shouldTellFamilies(c, {}), true, `${c}: absent = on (an older tab)`);
      assert.equal(shouldTellFamilies(c, { notifyFamilies: true }), true, c);
    }
    assert.equal(shouldTellFamilies(null, { notifyFamilies: true }), false);
  });
});

describe('one definition, read by the route and the form', () => {
  const route = read('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts');
  const form = read('components/coaches/ScheduleEventForm.tsx');
  const sheet = read('components/coaches/ScheduleEventSheet.tsx');
  it('both import the rule from the one module', () => {
    assert.match(route, /import \{ realChange, shouldTellFamilies \} from '@\/lib\/coach-event-real-change';/);
    assert.match(form, /import \{ realChange \} from '@\/lib\/coach-event-real-change';/);
  });
  it('the single save decides on the event before and after, never on the body; then the choice', () => {
    assert.match(route, /const familyUpdateKind = realChange\(event, updated, Date\.now\(\)\);/);
    assert.match(route, /if \(shouldTellFamilies\(familyUpdateKind, body\)\) \{/);
    assert.doesNotMatch(route, /const changed = </, 'the field-by-field text compare is gone');
  });
  it('a series tells once, only when a date really moved, compared before and after the write (walk §657 call 3 reversed)', () => {
    // ⚖ It told families whenever the body carried a time or place (`seriesMoved`), which the form always sends.
    assert.doesNotMatch(route, /seriesMoved/);
    assert.match(route, /const \{ before, written \} = await updateRepTeamEventSeries\(/);
    assert.match(route, /realChange\(b, after, nowMs\) === 'schedule_change'/);
    assert.match(route, /if \(shouldTellFamilies\(seriesChange, body\)\) \{\s*await notifyFamiliesOfGameUpdate\(\{\s*eventId,\s*kind: seriesChange,/);
    // The series write hands back each date as it stood before, whole.
    const db = read('lib/db.ts');
    const fn = db.slice(db.indexOf('export async function updateRepTeamEventSeries('), db.indexOf('export async function deleteRepTeamEvent('));
    assert.match(fn, /\.select\(REP_EVENT_SELECT\)[\s\S]*const before = \(rows \?\? \[\]\)\.map\(mapRepTeamEvent\);/);
    assert.match(fn, /return \{ before, written \};/);
  });
  it('a series of notes-only saves compares equal date by date (each date keeps its own day and clock)', () => {
    const dates = ['2027-01-20', '2027-01-27', '2027-02-03'].map((d, i) => ({ ...stored, id: `e${i}`, startsAt: `${d}T23:00:00.000Z`, endsAt: `${d}T00:30:00.000Z` }));
    const written = dates.map(d => ({ ...d, description: 'New note' }));
    assert.ok(dates.every((b, i) => realChange(b, written[i], NOW) === null));
    const moved = dates.map(d => ({ ...d, startsAt: d.startsAt.replace('T23:00', 'T23:30') }));
    assert.ok(dates.some((b, i) => realChange(b, moved[i], NOW) === 'schedule_change'));
  });
  it('the form sends the choice: the tick where it shows, off where it found no real change', () => {
    assert.match(form, /const notifyFamilies = formChange !== null && tellFamilies;/);
    assert.match(form, /body: JSON\.stringify\(\{ \.\.\.payload, notifyFamilies, \.\.\.extra \}\)/);
    assert.match(sheet, /body: JSON\.stringify\(\{ status: nextStatus, notifyFamilies: tellFamilies \}\)/);
  });
  it('the tick shows only where someone can be told; Cancel is red on both kinds (calls 6, 8)', () => {
    // Owner 2026-12-12: the team's own pencil keeps the tick but drops the sentence under it; only the club-slot form keeps one.
    assert.match(form, /const showTick = formChange !== null && !saveRefused && typeof tickReach === 'number' && tickReach > 0\s*&& \(footSentence !== null \|\| \(!!editingEventId && !restricted\)\);/);
    assert.match(sheet, /const canTell = typeof reached === 'number' && reached > 0;/);
    assert.match(sheet, /\{canTell && <TellFamiliesTick /);
    const cancels = sheet.match(/go: (CLUB_TIME_WORDS\.cancelGo\(clubNoun\)|`Cancel \$\{word\}`), goClass: styles\.(\w+)/g) ?? [];
    assert.equal(cancels.length, 2);
    for (const c of cancels) assert.match(c, /goClass: styles\.btnDanger/);
    // The tick is Hand back's own control, at the 44 px floor (drawing call 8; the drawing drew it 32).
    const tick = read('components/coaches/TellFamiliesTick.tsx');
    assert.match(tick, /className=\{`\$\{own\.money\} \$\{own\.tell\}`\}/);
    assert.match(read('components/coaches/ClubSlot.module.css'), /\.money \{[^}]*min-height: var\(--tap-min, 44px\)/);
  });
});
