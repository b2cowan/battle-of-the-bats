/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK ON ITS PUBLIC PAGES (Club time zone plan, Stage 2, sub-stage 2A).
 *
 * The club home, News, Teams, Tournaments, the trophy case, the directory and the libraries under them read the CLUB's day
 * and clock, not Toronto's. Nothing is visible while every club is Eastern, so this file proves the two halves that matter:
 *   (a) a read that names no zone (every caller not yet converted) reads exactly what it read before: Toronto;
 *   (b) a late-evening instant is a DIFFERENT day (or clock) in a zone behind or ahead of Toronto.
 * And a source guard: every file 2A registered in `scripts/.org-time-zone-converted.json` calls no helper without a zone.
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readSource } from './_source-code.ts';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { gameHeadTime, movedLine } from '../../lib/club-games-home.ts';
import { leagueCheckWindow } from '../../lib/club-game-live.ts';
import { clubOpenNowRows } from '../../lib/club-open-now.ts';
import { zoneLessCalls } from '../../scripts/lib/org-time-zone-core.mjs';

const TORONTO = 'America/Toronto';
/** The games read's pure window helper, loaded with its four database-backed neighbours stubbed (it reads no table). */
const { clubGamesWindow } = componentLoader({
  './league-game-changes-server': {}, './public-team-schedule': {}, './public-tournament-data': {}, './public-club-access': {},
})('lib/club-games-read.ts') as { clubGamesWindow: (today: string, timeZone?: string) => { fromIso: string; toIso: string; days: string[] } };
/** 01:00 on 15 January in Toronto — still 14 January, 23:00, in Vancouver (UTC−7). */
const AFTER_MIDNIGHT_EAST = '2027-01-15T06:00:00.000Z';
/** 23:30 on 14 January in Toronto — already 15 January, 00:30, in Halifax (UTC−4). */
const BEFORE_MIDNIGHT_EAST = '2027-01-15T04:30:00.000Z';

describe('2A: the games window is the club day, in the club zone', () => {
  it('no zone reads Toronto; Vancouver and Halifax open and close the window at their own midnight', () => {
    assert.deepEqual(clubGamesWindow('2027-01-15'), clubGamesWindow('2027-01-15', TORONTO));
    const east = clubGamesWindow('2027-01-15', TORONTO);
    const west = clubGamesWindow('2027-01-15', 'America/Vancouver');
    const atlantic = clubGamesWindow('2027-01-15', 'America/Halifax');
    // The same three club days, the instants differ by the zones' own offsets.
    assert.deepEqual(east.days, west.days);
    assert.equal(east.fromIso, '2027-01-13T05:00:00.000Z');
    assert.equal(west.fromIso, '2027-01-13T07:00:00.000Z');
    assert.equal(atlantic.fromIso, '2027-01-13T04:00:00.000Z');
    assert.equal(west.toIso, '2027-01-16T07:00:00.000Z');
  });
});

describe('2A: the club home\'s games part reads the club\'s clock', () => {
  const moved = { movedTo: AFTER_MIDNIGHT_EAST };
  it('a moved game\'s new day: no zone = Toronto; Vancouver says the day before', () => {
    assert.equal(movedLine(moved), movedLine(moved, TORONTO));
    assert.equal(movedLine(moved, TORONTO), 'Moved to Fri, Jan 15');
    assert.equal(movedLine(moved, 'America/Vancouver'), 'Moved to Thu, Jan 14');
    assert.equal(movedLine({ movedTo: BEFORE_MIDNIGHT_EAST }, 'America/Halifax'), 'Moved to Fri, Jan 15');
    assert.equal(movedLine({ movedTo: BEFORE_MIDNIGHT_EAST }, TORONTO), 'Moved to Thu, Jan 14');
  });
  it('a game today shows its clock in the club zone', () => {
    const row = { day: '2027-01-15', startsAt: AFTER_MIDNIGHT_EAST };
    assert.equal(gameHeadTime(row, '2027-01-15'), gameHeadTime(row, '2027-01-15', TORONTO));
    assert.equal(gameHeadTime(row, '2027-01-15', TORONTO), '1:00 a.m.');
    assert.equal(gameHeadTime(row, '2027-01-15', 'America/Vancouver'), '11:00 p.m.');
  });
});

describe('2A: the check-window helper follows the club\'s day (the house league pages that call it are converted in 2C)', () => {
  // 09:00 in Toronto on 15 January (07:00 in Vancouver); "now" is 01:00 Toronto — the 15th there, the 14th in Vancouver.
  const games = [{ scheduledAt: '2027-01-15T14:00:00.000Z', endsAt: '2027-01-15T15:00:00.000Z', status: 'scheduled', homeScore: null, awayScore: null }];
  const now = Date.parse(AFTER_MIDNIGHT_EAST);
  it('no zone = Toronto: the game is today', () => {
    assert.deepEqual(leagueCheckWindow(games, now), leagueCheckWindow(games, now, TORONTO));
    assert.ok(leagueCheckWindow(games, now, TORONTO), 'today in Toronto, so it checks');
  });
  it('in Vancouver it is still the 14th: no game today, no check', () => {
    assert.equal(leagueCheckWindow(games, now, 'America/Vancouver'), null);
  });
});

describe('2A: a tab left open turns over at the club\'s own midnight', () => {
  const { nextClubDayMs } = componentLoader({})('lib/hooks/useClubGamesCheck.ts') as {
    nextClubDayMs: (today: string, timeZone?: string) => number | null;
  };
  it('no zone = Toronto: the 16th starts at 05:00 UTC in January', () => {
    assert.equal(nextClubDayMs('2027-01-15'), nextClubDayMs('2027-01-15', TORONTO));
    assert.equal(nextClubDayMs('2027-01-15', TORONTO), Date.parse('2027-01-16T05:00:00.000Z'));
  });
  it('Vancouver and Halifax turn the day at their own midnight', () => {
    assert.equal(nextClubDayMs('2027-01-15', 'America/Vancouver'), Date.parse('2027-01-16T07:00:00.000Z'));
    assert.equal(nextClubDayMs('2027-01-15', 'America/Halifax'), Date.parse('2027-01-16T04:00:00.000Z'));
  });
});

describe('2A: Open now passes the club zone to its day words without changing a date-only deadline', () => {
  const rows = (zone?: string) => clubOpenNowRows([], { teams: [], groups: [] }, '2027-01-10', p => p, [
    { id: 'e1', name: 'Skills night', path: '/events/skills', byDay: '2027-01-15' } as never,
  ], zone);
  it('a deadline typed as a day reads that day in every zone (it is not an instant)', () => {
    assert.equal(JSON.stringify(rows()), JSON.stringify(rows(TORONTO)));
    assert.equal(JSON.stringify(rows('America/Vancouver')), JSON.stringify(rows(TORONTO)));
    assert.match(JSON.stringify(rows('America/Vancouver')), /Sign up by Jan 15/);
  });
});

describe('2A: the files it converted stay converted', () => {
  const registered: string[] = JSON.parse(readSource('scripts/.org-time-zone-converted.json')).files;
  const TWO_A = [
    'app/[orgSlug]/page.tsx', 'app/[orgSlug]/news/page.tsx', 'app/[orgSlug]/news/[postId]/page.tsx',
    'app/[orgSlug]/teams/page.tsx', 'app/[orgSlug]/teams/[teamSlug]/page.tsx', 'app/[orgSlug]/teams/[teamSlug]/tryouts/page.tsx',
    'app/[orgSlug]/tournaments/page.tsx', 'app/[orgSlug]/trophy-case/page.tsx', 'app/[orgSlug]/opengraph-image.tsx',
    'lib/club-shortcut.ts', 'lib/club-home-data.ts', 'lib/club-site-home.ts', 'lib/club-public-teams.ts',
    'lib/org-section-availability.ts', 'lib/club-open-now.ts', 'lib/club-games-home.ts', 'lib/club-games-read.ts',
    'lib/club-game-live.ts', 'lib/club-news-server.ts', 'lib/club-news-instagram-server.ts', 'lib/club-photo-words.ts',
    'lib/preview-ended.ts', 'lib/directory.ts', 'lib/hooks/useClubGamesCheck.ts',
    'components/public/ClubGamesPart.tsx', 'components/public/PublicPostList.tsx',
  ];
  it('every 2A file is registered, and none calls a time helper without a zone', () => {
    for (const file of TWO_A) {
      assert.ok(registered.includes(file), `${file} is not in scripts/.org-time-zone-converted.json`);
      const found = zoneLessCalls(readSource(file), file);
      assert.deepEqual(found.map((c: { line: number; name: string }) => `${c.name}:${c.line}`), [], `${file} has a zone-less call`);
    }
  });
  it('the directory works each club\'s day from that club\'s own row', () => {
    const code = readSource('lib/directory.ts');
    assert.match(code, /select\('id, name, slug, logo_url, time_zone'\)/, 'the tournament listing reads each club\'s zone');
    assert.match(code, /enabled_addons, account_kind, time_zone'\)/, 'the sitemap reads each club\'s zone');
    assert.match(code, /read\(ids, todayOfZone\(zone\), zone\)/, 'each zone group is asked with that zone\'s own day');
    assert.match(readSource('lib/org-section-availability.ts'), /const today = tournamentToday\(undefined, orgTimeZone\(org\)\)/, 'the tab asks the club\'s own day');
  });
  it('the games part and its check read the zone from the club layout\'s provider', () => {
    assert.match(readSource('components/public/ClubGamesPart.tsx'), /useOrgTimeZone\(\)/);
    assert.match(readSource('lib/hooks/useClubGamesCheck.ts'), /nextClubDayMs\(today, zone\)/);
    const part = readSource('components/public/ClubGamesPart.tsx');
    assert.match(part, /homeGamesView\(read, Date\.parse\(read\.asOf\), zone\)/);
    assert.match(part, /movedLine\(row, zone\)/);
    assert.match(part, /gameHeadTime\(row, today, zone\)/);
  });
});
