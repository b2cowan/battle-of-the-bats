import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSponsorPage, buildSponsorReport, pageLabel, type CountTotal, type ReportInput, type ReportSponsor } from '../../lib/club-sponsor-report.ts';
import { SPONSORSHIPS_WORDS as W } from '../../lib/club-sponsorships-words.ts';
import type { PlaceTargets } from '../../lib/club-sponsorships.ts';

/**
 * THE SPONSOR REPORT'S READ (Club Website Enhancements Stage 5, Session 5C; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"; drawing tabs 6, 7 and 9). The database sums (mig 593, its own SQL fixture); these hold what the report
 * makes of the sums: the two groups (S9), "Counting since" (S7), the shared flag, the dash's reasons (S6), the fiscal
 * year (S10), the states of tab 9 and the sponsor's one page (S12).
 */

const targets: PlaceTargets = {
  divisions: [{ id: 'div-u9', name: 'U9 Rookie', seasonId: 's', seasonName: '2027', live: true }],
  teams: [],
  tournaments: [{ id: 'tour-spring', name: 'Spring Classic', live: true }],
  events: [{ id: 'ev-banquet', name: 'Year-end banquet', live: true }],
};
const YEAR = { key: '2026-09-01', name: '2026–27', firstDay: '2026-09-01', lastDay: '2027-08-31', current: true };
const BEGAN = '2026-12-14';
const TODAY = '2027-03-22';

const sponsor = (id: string, position: number, places: ReportSponsor['places']): ReportSponsor =>
  ({ id, name: id, logoUrl: null, position, hasLink: true, places });
const total = (sponsorId: string, surface: CountTotal['surface'], targetId: string | null, opens: number, clicks: number, shared = false, firstDay = BEGAN): CountTotal =>
  ({ sponsorId, surface, targetId, opens, clicks, firstDay, lastDay: TODAY, shared });

function input(over: Partial<ReportInput> = {}): ReportInput {
  return { year: YEAR, today: TODAY, beganOn: BEGAN, sponsors: [], totals: [], targets, tournamentsShow: true, ...over };
}

describe('the two groups and their rows (S9, S6, S7)', () => {
  const sponsors = [
    sponsor('garden', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2026-10-01' }]),
    sponsor('miller', 2, [
      { kind: 'club', targetId: null, endsOn: null, madeOn: '2026-10-01' },
      { kind: 'tournament', targetId: 'tour-spring', endsOn: null, madeOn: '2027-02-02' },
    ]),
    sponsor('dental', 3, [{ kind: 'division', targetId: 'div-u9', endsOn: null, madeOn: '2026-11-01' }]),
    sponsor('harbour', 4, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2027-03-15' }]),
    sponsor('hardware', 5, [{ kind: 'club', targetId: null, endsOn: '2026-11-21', madeOn: '2026-09-05' }]),
    sponsor('pizza', 6, [{ kind: 'club', targetId: null, endsOn: '2027-01-31', madeOn: '2026-09-05' }]),
  ];
  const totals = [
    total('garden', 'home', null, 912, 10, true), total('garden', 'about', null, 304, 4, true),
    total('miller', 'home', null, 912, 12, true), total('miller', 'about', null, 304, 4, true), total('miller', 'tournament', 'tour-spring', 296, 7, false, '2027-02-02'),
    total('dental', 'division', 'div-u9', 492, 2), total('dental', 'about', null, 0, 0, true),
    total('pizza', 'home', null, 700, 9, true), total('pizza', 'about', null, 140, 0, true),
  ];
  const r = buildSponsorReport(input({ sponsors, totals }));
  const row = (id: string) => [...r.counted, ...r.notCounted].find(x => x.sponsorId === id)!;

  it('Counted holds every sponsor counting could reach; Not counted the one that ended before it began', () => {
    assert.deepEqual(r.counted.map(x => x.sponsorId), ['garden', 'miller', 'dental', 'harbour', 'pizza']);
    assert.deepEqual(r.notCounted.map(x => x.sponsorId), ['hardware']);
    assert.equal(r.state, 'report');
  });
  it('a sponsor\'s own opens across its own pages add up; clicks are its own', () => {
    assert.equal(row('miller').opens, 1512);
    assert.equal(row('miller').clicks, 23);
  });
  it('a row says when its opens are shared, and not when it is alone on its page', () => {
    assert.equal(row('garden').shared, true);
    assert.equal(row('dental').shared, true, 'About was shared even with no opens of its own there');
    assert.equal(buildSponsorReport(input({ sponsors, totals: [total('dental', 'division', 'div-u9', 492, 2)] })).counted.find(x => x.sponsorId === 'dental')!.shared, false);
  });
  it('"Shows on" names one place, counts two or more (never wraps)', () => {
    assert.equal(row('garden').showsOn, 'The club');
    assert.equal(row('miller').showsOn, W.placeSaid.count(2));
    assert.equal(row('dental').showsOn, 'U9 Rookie division');
  });
  it('"Counting since" is the later of the place\'s made day and the club\'s start (S7)', () => {
    assert.equal(row('garden').since, BEGAN);
    assert.equal(row('miller').since, BEGAN, 'its earliest counted place');
    assert.equal(row('harbour').since, '2027-03-15');
    assert.equal(row('hardware').since, null);
  });
  it('a dash always carries its reason; never a bare zero (S6)', () => {
    assert.equal(row('harbour').opens, 0);
    assert.equal(row('harbour').reason, 'no_opens_yet');
    assert.equal(row('hardware').reason, 'ended_before_counting');
    assert.equal(row('garden').reason, null);
  });
  it('an ended placement stays for the year with what it counted, dimmed, with its last day', () => {
    assert.equal(row('pizza').ended, true);
    assert.equal(row('pizza').lastDay, '2027-01-31');
    assert.equal(row('pizza').opens, 840);
    assert.equal(row('hardware').ended, true);
    assert.equal(row('hardware').lastDay, '2026-11-21');
    assert.equal(row('garden').ended, false);
  });
  it('the figures: clicks add across sponsors; sponsors counted of those showing today; no page-open total', () => {
    assert.equal(r.figures.clicks, 10 + 4 + 23 + 2 + 9);
    assert.equal(r.figures.counted, 4);
    assert.equal(r.figures.showing, 4);
    assert.equal('opens' in r.figures, false, 'opens belong to the page: never added across sponsors');
  });
});

describe('a tournament place on a plan without sponsors on tournament pages (tab 9, S16)', () => {
  const sponsors = [sponsor('oak', 1, [{ kind: 'tournament', targetId: 'tour-spring', endsOn: null, madeOn: '2026-10-01' }])];
  it('is Not counted, "Not showing anywhere yet", not dimmed, and not "showing"', () => {
    const r = buildSponsorReport(input({ sponsors, tournamentsShow: false }));
    assert.equal(r.counted.length, 0);
    assert.equal(r.notCounted[0].reason, 'not_showing');
    assert.equal(r.notCounted[0].ended, false);
    assert.equal(r.figures.showing, 0);
  });
  it('is Counted when the plan shows it', () => {
    assert.equal(buildSponsorReport(input({ sponsors })).counted.length, 1);
  });
});

describe('the states of tab 9', () => {
  const garden = sponsor('garden', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2026-10-01' }]);
  it('no sponsor in the year: "No sponsors showing yet"', () => {
    assert.equal(buildSponsorReport(input()).state, 'no_sponsors');
    assert.equal(buildSponsorReport(input({ beganOn: null })).state, 'no_sponsors');
  });
  it('a sponsor, but counting has not begun: not started', () => {
    assert.equal(buildSponsorReport(input({ beganOn: null, sponsors: [garden] })).state, 'not_started');
  });
  it('a fiscal year that ended before counting began: nothing counted, whatever showed then', () => {
    const past = { key: '2025-09-01', name: '2025–26', firstDay: '2025-09-01', lastDay: '2026-08-31', current: false };
    assert.equal(buildSponsorReport(input({ year: past, sponsors: [garden] })).state, 'nothing_counted');
  });
  it('a past year after counting began reads its own counts; its figure has no "of N showing"', () => {
    const past = { ...YEAR, current: false };
    const r = buildSponsorReport(input({ year: past, sponsors: [garden], totals: [total('garden', 'home', null, 5, 1)] }));
    assert.equal(r.state, 'report');
    assert.equal(r.figures.counted, 1);
    assert.equal(r.figures.showing, null);
  });
  it('a sponsor whose places are all gone keeps its counted row (counts are per sponsor)', () => {
    const r = buildSponsorReport(input({ sponsors: [sponsor('gone', 1, [])], totals: [total('gone', 'division', 'div-u9', 30, 2)] }));
    assert.equal(r.counted[0].showsOn, 'U9 Rookie division');
    assert.equal(r.counted[0].ended, true);
    assert.equal(r.counted[0].since, BEGAN);
  });
});

describe('the sponsor\'s one page (tab 7, S12)', () => {
  const mine = [
    total('miller', 'tournament', 'tour-spring', 296, 7), total('miller', 'about', null, 304, 4), total('miller', 'home', null, 912, 12),
  ];
  it('its own pages, home first, with a total', () => {
    const p = buildSponsorPage({ since: BEGAN, ended: false, lastDay: null }, mine, targets, YEAR, TODAY);
    assert.deepEqual(p.lines.map(l => l.label), [W.sponsorPage.home, W.sponsorPage.about, W.sponsorPage.tournament('Spring Classic')]);
    assert.deepEqual(p.total, { opens: 1512, clicks: 23 });
    assert.equal(p.from, BEGAN);
    assert.equal(p.to, TODAY);
    assert.equal(p.empty, false);
  });
  it('nothing to report: Print is off', () => {
    assert.equal(buildSponsorPage({ since: '2027-03-15', ended: false, lastDay: null }, [], targets, YEAR, TODAY).empty, true);
  });
  it('"Counted from" never runs before the year; "to" never past it', () => {
    const later = { ...YEAR, firstDay: '2027-01-01', lastDay: '2027-02-28' };
    const p = buildSponsorPage({ since: BEGAN, ended: false, lastDay: null }, mine, targets, later, TODAY);
    assert.equal(p.from, '2027-01-01');
    assert.equal(p.to, '2027-02-28');
  });
  it('a page whose division or tournament has gone is named as removed, never dropped', () => {
    assert.equal(pageLabel({ surface: 'division', targetId: 'gone' }, targets), W.sponsorPage.divisionGone);
    assert.equal(pageLabel({ surface: 'tournament', targetId: 'gone' }, targets), W.sponsorPage.tournamentGone);
  });
});

describe('the /review 5C fixes', () => {
  it('a remade place never moves "Counting since" past the first day it was really counted', () => {
    // A deal's place deleted and made again on Mar 1: its counts from Dec stay with the sponsor.
    const remade = sponsor('deal', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2027-03-01' }]);
    const r = buildSponsorReport(input({ sponsors: [remade], totals: [total('deal', 'home', null, 40, 3, false, '2026-12-20')] }));
    assert.equal(r.counted[0].since, '2026-12-20');
    assert.equal(buildSponsorPage(r.counted[0], [total('deal', 'home', null, 40, 3)], targets, YEAR, TODAY).from, '2026-12-20');
  });
  it('a year still to come says nothing was counted, never "Ended before counting began"', () => {
    const next = { key: '2027-09-01', name: '2027–28', firstDay: '2027-09-01', lastDay: '2028-08-31', current: false };
    const open = sponsor('open', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2026-10-01' }]);
    assert.equal(buildSponsorReport(input({ year: next, sponsors: [open] })).state, 'nothing_counted');
  });
  it('a finished year where nothing was counted says so, never a dash without a reason', () => {
    const past = { ...YEAR, current: false };
    const before = sponsor('before', 1, [{ kind: 'club', targetId: null, endsOn: '2026-11-01', madeOn: '2026-09-05' }]);
    assert.equal(buildSponsorReport(input({ year: past, sponsors: [before] })).state, 'nothing_counted');
  });
  it('"yet" only while more can come', () => {
    const ended = sponsor('ended', 1, [{ kind: 'club', targetId: null, endsOn: '2027-01-31', madeOn: '2026-12-20' }]);
    assert.equal(buildSponsorReport(input({ sponsors: [ended] })).counted[0].reason, 'no_opens');
    const clicksOnly = sponsor('clicks', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2026-10-01' }]);
    const r = buildSponsorReport(input({ sponsors: [clicksOnly], totals: [total('clicks', 'home', null, 0, 2)] }));
    assert.equal(r.counted[0].reason, 'no_opens');
    const fresh = sponsor('fresh', 1, [{ kind: 'club', targetId: null, endsOn: null, madeOn: '2027-03-15' }]);
    assert.equal(buildSponsorReport(input({ sponsors: [fresh] })).counted[0].reason, 'no_opens_yet');
  });
  it('"Ended before counting began" only when every place really ended before it', () => {
    const gated = sponsor('gated', 1, [{ kind: 'tournament', targetId: 'tour-spring', endsOn: '2027-01-31', madeOn: '2026-10-01' }]);
    assert.equal(buildSponsorReport(input({ sponsors: [gated], tournamentsShow: false })).notCounted[0].reason, 'not_showing');
  });
  it('an ended placement\'s page is counted to its last day, never to today', () => {
    const p = buildSponsorPage({ since: BEGAN, ended: true, lastDay: '2027-01-31' }, [total('pizza', 'home', null, 9, 1)], targets, YEAR, TODAY);
    assert.equal(p.to, '2027-01-31');
  });
  it('two removed pages that read alike are still two lines', () => {
    const p = buildSponsorPage({ since: BEGAN, ended: false, lastDay: null },
      [total('x', 'division', 'gone-1', 3, 0), total('x', 'division', 'gone-2', 4, 0)], targets, YEAR, TODAY);
    assert.equal(new Set(p.lines.map(l => l.key)).size, 2);
  });
});
