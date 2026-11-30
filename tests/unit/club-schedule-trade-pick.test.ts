import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PICK_LIST_WHOLE_MAX, pickPage, pickTeams, sortPickRows } from '../../lib/club-schedule-trade-pick.ts';
import { stepScheduleCursor } from '../../lib/coach-schedule-view.ts';

/** 6:00 p.m. Toronto (winter) on a day. */
const at = (day: string) => `${day}T23:00:00.000Z`;
const row = (day: string, teamName: string) => ({ startsAt: at(day), teamName });
/** `n` teams, each on the Monday of three weeks from Jan 11, 2027. */
const many = (n: number) => sortPickRows(['2027-01-11', '2027-01-18', '2027-01-25']
  .flatMap(day => Array.from({ length: n }, (_, i) => row(day, `${9 + i}U A`))));
const GIVE = at('2027-01-14'); // the Thursday of the first week

describe('the trade pick list at many teams (asks 1–3, owner 2026-11-30)', () => {
  it('orders by start time, then team name read as ages', () => {
    const rows = sortPickRows([row('2027-01-12', '9U A'), row('2027-01-11', '15U AAA'), row('2027-01-11', '9U A')]);
    assert.deepEqual(rows.map(r => `${r.startsAt.slice(0, 10)} ${r.teamName}`), ['2027-01-11 9U A', '2027-01-11 15U AAA', '2027-01-12 9U A']);
    assert.deepEqual(pickTeams(rows), ['9U A', '15U AAA']);
  });

  it('shows a list of 15 whole, whatever the week or team (ask 3)', () => {
    const rows = many(5);
    assert.equal(rows.length, PICK_LIST_WHOLE_MAX);
    const page = pickPage(rows, GIVE, null, '');
    assert.equal(page.long, false);
    assert.equal(page.byDay, false);
    assert.equal(page.rows.length, 15);
    assert.equal(page.canBack || page.canForward, false);
  });

  it('opens a longer list on the week of the coach’s practice (ask 1)', () => {
    const page = pickPage(many(6), GIVE, null, '');
    assert.equal(page.long, true);
    assert.equal(page.byDay, true);
    assert.equal(page.week, '2027-01-11');
    assert.equal(page.rows.length, 6);
    assert.equal(page.canBack, false);
    assert.equal(page.canForward, true);
  });

  it('stops the arrows at the last week with a time', () => {
    const last = pickPage(many(6), GIVE, stepScheduleCursor('week', stepScheduleCursor('week', '2027-01-11', 1), 1), '');
    assert.equal(last.week, '2027-01-25');
    assert.equal(last.canForward, false);
    assert.equal(last.canBack, true);
  });

  it('keeps the practice’s own week in range when no time falls in it, and says so with no rows', () => {
    const page = pickPage(many(6), at('2027-01-05'), null, '');
    assert.equal(page.week, '2027-01-04');
    assert.deepEqual(page.rows, []);
    assert.equal(page.canBack, false);
    assert.equal(page.canForward, true);
  });

  it('lists all of a picked team’s times, whatever the week (ask 2)', () => {
    const page = pickPage(many(6), GIVE, '2027-01-18', '9U A');
    assert.equal(page.byDay, false);
    assert.deepEqual(page.rows.map(r => r.startsAt.slice(0, 10)), ['2027-01-11', '2027-01-18', '2027-01-25']);
  });

  it('reads the week from the club’s clock, not the stored instant', () => {
    // 11:30 p.m. Sunday Jan 17 in Toronto is Monday Jan 18 in UTC: still the first week.
    const rows = sortPickRows([...many(6), { startsAt: '2027-01-18T04:30:00.000Z', teamName: '30U A' }]);
    assert.ok(pickPage(rows, GIVE, null, '').rows.some(r => r.teamName === '30U A'));
  });
});
