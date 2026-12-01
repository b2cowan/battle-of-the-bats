import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addBookingDefaults, divisionGameMinutes } from '../../lib/league-add-defaults.ts';
import { parseDateAhead } from '../../lib/date-field';
import { readCode } from './_source-code.ts';

/** WHAT ADD A GAME AND ADD A PRACTICE START FILLED IN WITH (owner 2026-12-01). */
const SEASON = { seasonStart: '2027-07-05', seasonEnd: '2027-08-27' };

describe('the date is today only inside the season', () => {
  it('before it: no date, the calendar opens on its first day, a series covers the season', () => {
    const d = addBookingDefaults({ ...SEASON, today: '2026-12-01' });
    assert.deepEqual([d.date, d.openOn, d.seriesFrom, d.seriesTo], ['', '2027-07-05', '2027-07-05', '2027-08-27']);
  });
  it('inside it, its first and last days included: today, and a series from today to the end', () => {
    for (const today of ['2027-07-05', '2027-07-20', '2027-08-27']) {
      const d = addBookingDefaults({ ...SEASON, today });
      assert.deepEqual([d.date, d.openOn, d.seriesFrom, d.seriesTo], [today, undefined, today, '2027-08-27']);
    }
  });
  it('past the end: nothing, and the calendar opens on today', () => {
    const d = addBookingDefaults({ ...SEASON, today: '2027-09-02' });
    assert.deepEqual([d.date, d.openOn, d.seriesFrom, d.seriesTo], ['', undefined, '', '']);
  });
  it('a season with no dates, or one end of them: today wherever the dates it has allow', () => {
    const none = addBookingDefaults({ seasonStart: null, seasonEnd: null, today: '2026-12-01' });
    assert.deepEqual([none.date, none.seriesFrom, none.seriesTo], ['2026-12-01', '2026-12-01', '2026-12-01']);
    const startOnly = addBookingDefaults({ seasonStart: '2027-07-05', seasonEnd: null, today: '2026-12-01' });
    assert.deepEqual([startOnly.date, startOnly.seriesFrom, startOnly.seriesTo], ['', '2027-07-05', '2027-07-05']);
  });
});

describe('the end is the start plus a length', () => {
  const end = (minutes?: number | null) => addBookingDefaults({ ...SEASON, today: '2027-07-20', minutes }).endTime;
  it('the division\'s own where one is set, else 90 minutes', () => {
    assert.equal(end(60), '19:00');
    assert.equal(end(120), '20:00');
    assert.equal(end(null), '19:30');
    assert.equal(end(undefined), '19:30');
  });
  it('never past the day', () => assert.equal(end(480), '23:59'));
});

describe('a division\'s game length', () => {
  const slot = (divisionId: string, startsAt: string, endsAt: string) => ({ divisionId, startsAt, endsAt });
  const now = Date.parse('2027-07-01T00:00:00Z');
  it('is the one length its time to come is cut into', () => {
    const slots = [
      slot('u8', '2027-07-05T22:00:00Z', '2027-07-05T23:00:00Z'),
      slot('u8', '2027-07-12T22:00:00Z', '2027-07-12T23:00:00Z'),
      slot('u8', '2027-06-01T22:00:00Z', '2027-06-02T01:00:00Z'),
      slot('u10', '2027-07-05T22:00:00Z', '2027-07-06T00:00:00Z'),
    ];
    assert.equal(divisionGameMinutes(slots, 'u8', now), 60);
    assert.equal(divisionGameMinutes(slots, 'u10', now), 120);
  });
  it('is nothing with no time, or with lengths that differ', () => {
    assert.equal(divisionGameMinutes([], 'u8', now), null);
    assert.equal(divisionGameMinutes([
      slot('u8', '2027-07-05T22:00:00Z', '2027-07-05T23:00:00Z'), slot('u8', '2027-07-12T22:00:00Z', '2027-07-12T23:30:00Z'),
    ], 'u8', now), null);
  });
});

describe('a date typed without a year, before a season', () => {
  it('is the next such day from today', () => {
    assert.equal(parseDateAhead('Dec 15', '2026-12-01'), '2026-12-15');
    assert.equal(parseDateAhead('Dec 1', '2026-12-01'), '2026-12-01');
    assert.equal(parseDateAhead('Jul 5', '2026-12-01'), '2027-07-05');
  });
  it('reads a leap day when it is next year that has one', () => {
    assert.equal(parseDateAhead('Feb 29', '2027-12-01'), '2028-02-29');
  });
  it('a typed year stands, and nonsense stays unreadable', () => {
    assert.equal(parseDateAhead('Jul 5, 2026', '2026-12-01'), '2026-07-05');
    assert.equal(parseDateAhead('soon', '2026-12-01'), null);
  });
});

describe('both Add windows read the one rule, and only Add does', () => {
  const PAGE = 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx';
  const PRACTICE = 'components/admin/kit/club/league/practices/PracticeFormWindow.tsx';
  it('a game', () => {
    assert.match(readCode(PAGE), /addDefaults=\{season \? addBookingDefaults\(/);
    assert.match(readCode('components/admin/kit/club/league/schedule/GameWindow.tsx'), /date: add\?\.date \?\? ''/);
  });
  it('a practice, in the kit\'s window; the pencil keeps the practice\'s own date and end', () => {
    const w = readCode(PRACTICE);
    assert.match(w, /addBookingDefaults\(\{ seasonStart, seasonEnd, today: tournamentToday\(\), minutes: practiceMinutes \}\)/);
    assert.match(w, /date: was \? start\?\.date \?\? '' : add\.date,/);
    assert.match(w, /endTime: was \? end\?\.time \?\? '' : add\.endTime,/);
    assert.match(w, /<KitDialog kind="form"/);
    assert.match(w, /disabled: saving \|\| blocked/, 'the pencil form\'s ✓ is held too');
    assert.match(w, /<DialogCancel>/, 'Cancel asks before it drops typed work');
    assert.match(w, /const placing = !editing \|\| dirty \|\| unlanded;/);
    assert.match(w, /error && error !== placingSaid &&/, 'a placing refusal is said once');
    for (const f of [w, readCode('components/admin/kit/club/league/schedule/GameWindow.tsx')]) {
      assert.match(f, /clearedStart\.current = v \? '' : was;/, 'an emptied start is remembered, so the end follows the next one');
    }
    assert.match(w, /if \(editing && !dirty && !unlanded\)/);
    assert.doesNotMatch(readCode(PAGE), /function PracticeModal\b/);
  });
});
