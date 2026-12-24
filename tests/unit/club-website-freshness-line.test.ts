/**
 * Club Website loose ends, ask 7 — THE FRESHNESS LINE (owner ruling 2026-12-21, drawing
 * docs/projects/active/CLUB_WEBSITE_FRESHNESS_LINE_DRAWINGS.html; plan CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §9 3912).
 * A live public page says when it last got its scores ("Updated 3:42 p.m."), and in amber with one sentence from the
 * second failed check in a row. The shared tournament check's status listener is pinned in
 * club-website-stage6c-check.test.ts ("one shared check per tab"); this file holds the words, the rule and the two pages.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import * as React from 'react';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { readCode } from './_source-code.ts';
import { FRESHNESS_WORDS, freshnessView } from '../../lib/public-freshness.ts';
import * as timezone from '../../lib/timezone.ts';
import { formatTime } from '../../lib/utils.ts';
import type { ClubGameRow, ClubGamesRead } from '../../lib/club-games-read.ts';
import type { PublicTournamentPageData } from '../../lib/public-tournament-data.ts';

const DAY = '2026-12-21';
/** 3:42 p.m. on Dec 21, club time (Eastern, UTC−5 in December). */
const AFTERNOON = '2026-12-21T20:42:00.000Z';
/** 11:58 p.m. on Dec 21, club time — already Dec 22 in UTC. */
const LATE = '2026-12-22T04:58:00.000Z';
const SAY = 'Showing the last scores we received. We keep trying.';

describe('the words and the rule (lib/public-freshness.ts)', () => {
  it('all well: "Updated 3:42 p.m.", quiet, no sentence', () => {
    assert.deepEqual(freshnessView({ lastGoodAt: AFTERNOON, today: DAY, failures: 0 }),
      { text: 'Updated 3:42 p.m.', warn: false, say: null });
  });
  it('one failed check changes nothing (a single dropped answer never flashes amber)', () => {
    assert.deepEqual(freshnessView({ lastGoodAt: AFTERNOON, today: DAY, failures: 1 }),
      { text: 'Updated 3:42 p.m.', warn: false, say: null });
  });
  it('two or more failed checks in a row: the time in amber and the one sentence; the time stays the last good answer\'s', () => {
    for (const failures of [2, 3, 9]) {
      assert.deepEqual(freshnessView({ lastGoodAt: AFTERNOON, today: DAY, failures }),
        { text: 'Updated 3:42 p.m.', warn: true, say: SAY });
    }
    assert.equal(FRESHNESS_WORDS.say, SAY);
  });
  it('a time from another club day says the day too, so "11:58 p.m." is never read as tonight\'s', () => {
    assert.equal(freshnessView({ lastGoodAt: LATE, today: '2026-12-22', failures: 2 })?.text, 'Updated Mon, Dec 21 at 11:58 p.m.');
    assert.equal(freshnessView({ lastGoodAt: AFTERNOON, today: '2026-12-23', failures: 0 })?.text, 'Updated Mon, Dec 21 at 3:42 p.m.');
  });
  it('the club day, not the UTC day: 11:58 p.m. is still today; 12:01 a.m. is the new day', () => {
    assert.equal(freshnessView({ lastGoodAt: LATE, today: DAY, failures: 0 })?.text, 'Updated 11:58 p.m.');
    assert.equal(freshnessView({ lastGoodAt: '2026-12-22T05:01:00.000Z', today: '2026-12-22', failures: 0 })?.text, 'Updated 12:01 a.m.');
    assert.equal(freshnessView({ lastGoodAt: '2026-12-22T05:01:00.000Z', today: DAY, failures: 0 })?.text, 'Updated Tue, Dec 22 at 12:01 a.m.');
  });
  it('nothing to say before a time exists: the line never says "Updated" alone', () => {
    assert.equal(freshnessView({ lastGoodAt: null, today: DAY, failures: 5 }), null);
  });
  it('every time goes through the one clock (formatTime of the club wall-clock) and the words live once', () => {
    const code = readCode('lib/public-freshness.ts');
    assert.match(code, /formatTime\(utcToZonedInputs\(lastGoodAt, timeZone\)\.time\)/);
    assert.match(code, /orgDayKey\(lastGoodAt, timeZone\)/);
    assert.doesNotMatch(code, /toLocale(?:Time|Date)?String|Intl\.DateTimeFormat|getHours/);
    assert.equal(freshnessView({ lastGoodAt: AFTERNOON, today: DAY, failures: 0 })?.text,
      `Updated ${formatTime(timezone.utcToZonedInputs(AFTERNOON).time)}`);
    for (const page of ['components/public/PublicSchedule.tsx', 'components/public/ClubGamesPart.tsx']) {
      const src = readCode(page);
      assert.doesNotMatch(src, /Showing the last scores|'Updated /, `${page} keeps no copy of the words`);
      assert.match(src, /freshnessView\(/);
    }
    assert.doesNotMatch(code, /\d_000/, 'no timing number here: the rhythm stays lib/public-score-check.ts\'s');
  });
});

// ── The tournament Schedule, rendered with the real TSX ─────────────────────────────────────────────────────────────
describe('the tournament Schedule (components/public/PublicSchedule.tsx)', () => {
  const saved = ['window', 'document'].map(n => [n, Object.getOwnPropertyDescriptor(globalThis, n)] as const);
  afterEach(() => {
    for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete (globalThis as Record<string, unknown>)[n]; }
  });

  type Status = { lastGoodAt: number | null; failures: number };
  /** The page's after-paint steps (the first clock, the device picks) run inline during the render, as React allows a
   *  component to update itself while it renders; the shared check is stubbed, and tells the page `status` once. */
  function renderSchedule({ inProgress = true, isPreview = false, status, today = DAY }: {
    inProgress?: boolean; isPreview?: boolean; status?: Status; today?: string;
  }) {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: {
      location: { search: '', pathname: '/club/cup/schedule', hash: '' }, history: { state: null, replaceState() {} },
    } });
    // The pills' outside-click listeners run inline too.
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {
      visibilityState: 'visible', cookie: '', addEventListener() {}, removeEventListener() {},
    } });
    let told = false;
    const load = componentLoader({
      react: { ...React, useEffect: (effect: () => unknown) => { effect(); } },
      '@/lib/use-public-pathname': { useOrgHref: () => (path: string) => `/club${path}` },
      '@/lib/follow': { useFollowedTeam: () => ({ followedTeamId: null }), isTournamentInProgress: () => inProgress, readFollowedTeamId: () => null },
      '@/lib/device': { isStandalonePWA: () => false, useStandalonePWA: () => false },
      '@/lib/division-cookie': { getDivisionPref: () => null, setDivisionPref() {} },
      '@/lib/timezone': { ...timezone, tournamentToday: () => today },
      '@/lib/hooks/usePublicTournamentLive': { usePublicTournamentLive: (o: { enabled: boolean; onStatus?: (s: Status) => void }) => {
        if (o.enabled && status && !told) { told = true; o.onStatus?.(status); }
      } },
    });
    const Body = (load('components/public/PublicSchedule.tsx') as { default: ComponentType<{
      orgSlug: string; tournamentSlug: string; isPreview?: boolean; initialData: PublicTournamentPageData;
    }> }).default;
    const division = { id: 'd', name: 'U11', scheduleVisibility: 'published', pools: [] };
    const game = (id: string, date: string, time: string) => ({ id, divisionId: 'd', date, time, homeTeamId: 'a', awayTeamId: 'b',
      status: 'scheduled', homeScore: null, awayScore: null, isPlayoff: false });
    const data = {
      organization: { id: 'o', name: 'Club', slug: 'club', requireScoreFinalization: true },
      tournament: { id: 't', slug: 'cup', name: 'Cup', status: 'active', startDate: DAY, endDate: '2026-12-22', settings: { format: 'round_robin' } },
      pageEnabled: true, divisions: [division], venues: [], resources: [], rules: [], registrationFields: [], standingsByDivision: {},
      teams: [{ id: 'a', name: 'Milton Bats', divisionId: 'd' }, { id: 'b', name: 'Guelph Royals', divisionId: 'd' }],
      games: [game('g1', DAY, '15:30'), game('g2', '2026-12-22', '09:00')],
    } as unknown as PublicTournamentPageData;
    return renderToStaticMarkup(createElement(Body, { orgSlug: 'club', tournamentSlug: 'cup', isPreview, initialData: data }));
  }

  it('all well: "Updated 3:42 p.m." after the day buttons in the toolbar (a desk puts it on their row, at the right edge of the games), above the games', () => {
    const html = renderSchedule({ status: { lastGoodAt: Date.parse(AFTERNOON), failures: 0 } });
    const line = html.indexOf('data-public-freshness');
    assert.match(html, /<span class="fresh freshRow" data-public-freshness="true">Updated 3:42 p\.m\.<\/span>/);
    assert.ok(html.indexOf('aria-label="Game day"') < line, 'under the day buttons');
    assert.ok(line < html.indexOf('Milton Bats'), 'above the games');
    // The toolbar is one section: the line is its last row.
    const tools = html.indexOf('class="tools toolsGrid"');
    assert.ok(tools >= 0 && tools < line);
    assert.doesNotMatch(html, /role="status"/, 'no sentence while all is well');
    assert.doesNotMatch(html, /data-warn/);
  });
  it('one failure changes nothing; two in a row: the time in amber and the sentence under it, announced once', () => {
    assert.doesNotMatch(renderSchedule({ status: { lastGoodAt: Date.parse(AFTERNOON), failures: 1 } }), /data-warn|role="status"/);
    const html = renderSchedule({ status: { lastGoodAt: Date.parse(AFTERNOON), failures: 2 } });
    assert.match(html, /<span class="fresh freshRow" data-warn="true" data-public-freshness="true">Updated 3:42 p\.m\.<\/span><p class="freshSay" role="status">Showing the last scores we received\. We keep trying\.<\/p>/);
    assert.ok(html.indexOf('role="status"') < html.indexOf('Milton Bats'), 'the sentence sits above the games');
  });
  it('opened the next morning: the last good answer from yesterday says its day', () => {
    const html = renderSchedule({ today: '2026-12-22', status: { lastGoodAt: Date.parse(LATE), failures: 2 } });
    assert.match(html, />Updated Mon, Dec 21 at 11:58 p\.m\.</);
  });
  it('before the first check answers, the time is when the page\'s own data arrived: never an empty line', () => {
    const html = renderSchedule({ today: timezone.tournamentToday() });
    assert.match(html, /data-public-freshness="true">Updated \d{1,2}:\d{2} [ap]\.m\.<\/span>/);
  });
  it('a check that fails before its first good answer keeps the arrival time, in amber', () => {
    const html = renderSchedule({ today: timezone.tournamentToday(), status: { lastGoodAt: null, failures: 2 } });
    assert.match(html, /data-warn="true" data-public-freshness="true">Updated \d{1,2}:\d{2} [ap]\.m\.<\/span>/);
    assert.match(html, /role="status"/);
  });
  it('never in the admin preview, never outside the event\'s dates (a page that does not check)', () => {
    const status = { lastGoodAt: Date.parse(AFTERNOON), failures: 2 };
    for (const html of [renderSchedule({ isPreview: true, status }), renderSchedule({ inProgress: false, status })]) {
      assert.match(html, /aria-label="Game day"/, 'the page itself rendered');
      assert.doesNotMatch(html, /data-public-freshness|Updated|role="status"/);
    }
  });
  it('the page reads the shared check\'s status: no request of its own', () => {
    const code = readCode('components/public/PublicSchedule.tsx');
    assert.match(code, /onStatus: status => setCheckStatus\(/);
    assert.equal((code.match(/fetchPublicTournament\w*\(/g) ?? []).length, 1, 'the initial read alone, as before');
  });
});

// ── The club home's games, rendered with the real TSX ───────────────────────────────────────────────────────────────
describe('the club home\'s games (components/public/ClubGamesPart.tsx)', () => {
  const row: ClubGameRow = {
    key: 'r1', program: 'rep', day: DAY, startsAt: '2026-12-21T20:30:00.000Z', endsAt: '2026-12-21T22:30:00.000Z',
    group: 'U13 Rep', groupOrder: 0, home: 'Milton Bats U13', away: 'Oakville Royals', homeAway: 'home', place: null,
    address: null, state: 'live', score: { home: 4, away: 2 }, movedTo: null, closedPlace: null, path: '/teams/u13',
    seasonName: null, seasonSlug: null, decided: false,
  } as ClubGameRow;
  const read = (over: Partial<ClubGamesRead> = {}): ClubGamesRead => ({
    asOf: AFTERNOON, today: DAY, days: [DAY, '2026-12-20', '2026-12-19'], rows: [row], tournaments: [],
    checkWindow: { from: '2026-12-21T20:00:00.000Z', to: '2026-12-22T00:00:00.000Z' }, ...over,
  });
  function renderHome(initial: ClubGamesRead | null, { failures = 0, today = DAY } = {}) {
    const Part = (componentLoader({
      '@/lib/hooks/useClubGamesCheck': { useClubGamesCheck: () => ({ failures }), fetchClubGames: async () => null },
      '@/lib/timezone': { ...timezone, tournamentToday: () => today },
    })('components/public/ClubGamesPart.tsx') as { default: ComponentType<{
      orgSlug: string; ownHost: boolean; initial: ClubGamesRead | null; leagueHref: string | null;
    }> }).default;
    return renderToStaticMarkup(createElement(Part, { orgSlug: 'club', ownHost: false, initial, leagueHref: null }));
  }

  it('all well: the shown read\'s time at the games heading\'s right end, where a heading\'s link would sit', () => {
    const html = renderHome(read());
    assert.match(html, /<\/h2><span class="fresh" data-public-freshness="true">Updated 3:42 p\.m\.<\/span><\/div>/);
    assert.ok(html.indexOf('data-public-freshness') < html.indexOf('Milton Bats U13'));
    assert.doesNotMatch(html, /role="status"|data-warn/);
  });
  it('two failed checks in a row: amber, and the sentence between the heading and the list', () => {
    assert.doesNotMatch(renderHome(read(), { failures: 1 }), /data-warn|role="status"/);
    const html = renderHome(read(), { failures: 2 });
    assert.match(html, /<span class="fresh" data-warn="true" data-public-freshness="true">Updated 3:42 p\.m\.<\/span><\/div><p class="freshSay" role="status">Showing the last scores we received\. We keep trying\.<\/p><div class="list">/);
  });
  it('a read from before midnight, once the club day has turned, says its day', () => {
    assert.match(renderHome(read({ asOf: LATE }), { today: '2026-12-22', failures: 2 }), />Updated Mon, Dec 21 at 11:58 p\.m\.</);
  });
  it('only on a day that checks: a day with no window shows no line', () => {
    const html = renderHome(read({ checkWindow: null }), { failures: 3 });
    assert.match(html, /Milton Bats U13/, 'the games still render');
    assert.doesNotMatch(html, /data-public-freshness|Updated|role="status"/);
  });
  it('never on the failed-first-read face ("Games" and Try again)', () => {
    const html = renderHome(null, { failures: 4 });
    assert.match(html, /Try again/);
    assert.doesNotMatch(html, /data-public-freshness|Updated|role="status"/);
  });
  it('the check counts failed reads in a row and a good one resets it; the heading keeps its link as it was', () => {
    const code = readCode('lib/hooks/useClubGamesCheck.ts');
    assert.match(code, /if \(!read\) \{ setFailures\(count => count \+ 1\); return; \}\n\s*setFailures\(0\);/);
    assert.match(code, /return \{ failures \};/);
    assert.match(readCode('components/public/PublicSectionHead.tsx'),
      /\{link && <Link className=\{styles\.headLink\} href=\{link\.href\}>\{link\.label\}<\/Link>\}\n\s*\{!link && action\}/);
  });
});
