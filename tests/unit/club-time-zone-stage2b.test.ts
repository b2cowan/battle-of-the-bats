/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK ON ITS PUBLIC TOURNAMENT PAGES (Club time zone plan, Stage 2, sub-stage 2B).
 *
 * A tournament game is stored as a naive date + time (a wall clock); its instant, "today", "finished" and "underway" are the
 * CLUB's. 2B moves the public tournament pages, their share images and the one shared rule file (`lib/game-status.ts`) onto the
 * club's zone while every caller that names no zone reads exactly what it read before: Toronto. Nothing is visible while every
 * club is Eastern, so this file proves the two halves that matter:
 *   (a) a read that names no zone reads the same as one that names Toronto (and the day words are byte-for-byte the ones the
 *       pages always printed);
 *   (b) at an instant where Toronto and a club in another zone disagree on the calendar day or the hour, the zone chosen wins.
 * Note for this machine's tz data: America/Vancouver is UTC−7 ALL YEAR from 2026 (BC's permanent daylight time), so the January
 * expectations for Vancouver use −7, Winnipeg −6 and Toronto −5.
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import { readSource } from './_source-code.ts';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { zoneLessCalls } from '../../scripts/lib/org-time-zone-core.mjs';
import {
  gameStartMs, isGameLive, isGameUpcoming, publicGameState, selectTeamGames,
} from '../../lib/game-status.ts';
import { tournamentCheckMs, tournamentDaySpans, LIVE_MS, IDLE_MS } from '../../lib/public-score-check.ts';
import { gameDayLists } from '../../lib/public-overview.ts';
import { freshnessView } from '../../lib/public-freshness.ts';
import { teamRowLine } from '../../lib/public-teams.ts';
import { isTournamentInProgress, isWithinEventDates } from '../../lib/tournament-phase.ts';
import { tournamentFinished } from '../../lib/club-site-home.ts';
import {
  longWeekdayDay, shareEventRange, shareGameDay, shortMonthDay, shortMonthDayYear,
} from '../../lib/public-date-words.ts';
import type { Division, Game, Team } from '../../lib/types.ts';

/** The registration rule imports through the `@/` alias, which the plain test resolver does not map: the loader does. */
const { getRegistrationState } = componentLoader({})('lib/registration-state.ts') as {
  getRegistrationState: (t: unknown, d: Division[], r: Team[], timeZone?: string) => { state: string; cta: string | null; detail: string };
};

const TORONTO = 'America/Toronto';
const VANCOUVER = 'America/Vancouver';
const WINNIPEG = 'America/Winnipeg';

/** A 20:00 game on Fri 15 Jan 2027, one hour long: 01:00Z in Toronto (−5), 02:00Z in Winnipeg (−6), 03:00Z in Vancouver (−7). */
const GAME = { status: 'scheduled', date: '2027-01-15', time: '20:00' };
const AT_TORONTO = Date.parse('2027-01-16T01:00:00.000Z');
const AT_WINNIPEG = Date.parse('2027-01-16T02:00:00.000Z');
const AT_VANCOUVER = Date.parse('2027-01-16T03:00:00.000Z');
/** 20:30 in Toronto (game on); 18:30 in Vancouver (still an hour to go). */
const TORONTO_EVENING = new Date('2027-01-16T01:30:00.000Z');
/** 22:30 in Toronto (game over); 20:30 in Vancouver (game on). */
const VANCOUVER_EVENING = new Date('2027-01-16T03:30:00.000Z');
/** 01:00 on the 16th in Toronto; still 23:00 on the 15th in Vancouver. */
const AFTER_MIDNIGHT_EAST = new Date('2027-01-16T06:00:00.000Z');

describe('2B: the runtime\'s tz data is the version these expectations are written for', () => {
  it('Vancouver is UTC−7 in January 2027 (BC permanent daylight time; older tz data says −8 and fails here, not below)', () => {
    const hour = new Intl.DateTimeFormat('en-CA', { timeZone: VANCOUVER, hour: '2-digit', hourCycle: 'h23' })
      .format(new Date('2027-01-16T03:00:00.000Z'));
    assert.equal(hour, '20', 'this runtime\'s tz data predates BC\'s permanent −7: the Vancouver cases below would fail for that reason alone');
  });
});

describe('2B: a game\'s start instant is its wall clock in the club\'s zone', () => {
  it('no zone = Toronto; Winnipeg and Vancouver start at their own clocks', () => {
    assert.equal(gameStartMs(GAME), gameStartMs(GAME, TORONTO));
    assert.equal(gameStartMs(GAME, TORONTO), AT_TORONTO);
    assert.equal(gameStartMs(GAME, WINNIPEG), AT_WINNIPEG);
    assert.equal(gameStartMs(GAME, VANCOUVER), AT_VANCOUVER);
    assert.equal(gameStartMs({ date: null, time: '20:00' }, VANCOUVER), null);
  });
  it('live, upcoming and the one public state follow the zone', () => {
    assert.equal(isGameLive(GAME, 60, TORONTO_EVENING), isGameLive(GAME, 60, TORONTO_EVENING, TORONTO));
    assert.equal(isGameLive(GAME, 60, TORONTO_EVENING, TORONTO), true);
    assert.equal(isGameLive(GAME, 60, TORONTO_EVENING, VANCOUVER), false, 'an hour before kickoff in Vancouver');
    assert.equal(isGameLive(GAME, 60, VANCOUVER_EVENING, TORONTO), false, 'over in Toronto');
    assert.equal(isGameLive(GAME, 60, VANCOUVER_EVENING, VANCOUVER), true);
    assert.equal(isGameUpcoming(GAME, TORONTO_EVENING), isGameUpcoming(GAME, TORONTO_EVENING, TORONTO));
    assert.equal(isGameUpcoming(GAME, TORONTO_EVENING, TORONTO), false);
    assert.equal(isGameUpcoming(GAME, TORONTO_EVENING, VANCOUVER), true);
    assert.equal(publicGameState(GAME, true, TORONTO_EVENING), publicGameState(GAME, true, TORONTO_EVENING, TORONTO));
    assert.equal(publicGameState(GAME, true, TORONTO_EVENING, TORONTO), 'live');
    assert.equal(publicGameState(GAME, true, TORONTO_EVENING, VANCOUVER), 'upcoming');
    assert.equal(publicGameState({ ...GAME, status: 'submitted' }, true, VANCOUVER_EVENING, VANCOUVER), 'live', 'the clock beats the score state');
    assert.equal(publicGameState({ ...GAME, status: 'submitted' }, true, VANCOUVER_EVENING, TORONTO), 'unofficial');
  });
  it('a team\'s next game is picked by the club\'s clock', () => {
    const game = { ...GAME, id: 'g1', homeTeamId: 'a', awayTeamId: 'b', divisionId: 'd', status: 'scheduled', homeScore: null, awayScore: null, durationMinutes: 60 } as unknown as Game;
    const pick = (zone?: string) => selectTeamGames([game], 'a', '2027-01-15', TORONTO_EVENING, zone);
    assert.equal(JSON.stringify(pick()), JSON.stringify(pick(TORONTO)));
    assert.equal(pick(TORONTO).live?.id, 'g1');
    assert.equal(pick(VANCOUVER).live, null);
    assert.equal(pick(VANCOUVER).next?.id, 'g1');
  });
});

describe('2B: the live check\'s day spans and pace are the club\'s', () => {
  const games = [{ date: '2027-01-15', time: '20:00', status: 'completed', durationMinutes: 60 }];
  it('tournamentDaySpans: no zone = Toronto; a Vancouver game starts two hours later', () => {
    assert.deepEqual(tournamentDaySpans(games, '2027-01-15'), tournamentDaySpans(games, '2027-01-15', TORONTO));
    assert.equal(tournamentDaySpans(games, '2027-01-15', TORONTO)[0].startMs, AT_TORONTO);
    assert.equal(tournamentDaySpans(games, '2027-01-15', VANCOUVER)[0].startMs, AT_VANCOUVER);
  });
  it('tournamentCheckMs: the same evening is live in Vancouver and idle in Toronto', () => {
    const data = { games, tournament: { startDate: '2027-01-15', endDate: '2027-01-15' } };
    const at = VANCOUVER_EVENING.getTime();
    assert.equal(tournamentCheckMs(data, '2027-01-15', at), tournamentCheckMs(data, '2027-01-15', at, TORONTO));
    assert.equal(tournamentCheckMs(data, '2027-01-15', at, TORONTO), IDLE_MS);
    assert.equal(tournamentCheckMs(data, '2027-01-15', at, VANCOUVER), LIVE_MS);
  });
});

describe('2B: the game-day lists and the Teams line read the club\'s day', () => {
  const game = { id: 'g1', divisionId: 'd', homeTeamId: 'a', awayTeamId: 'b', homeScore: null, awayScore: null,
    ...GAME, durationMinutes: 60 } as unknown as Game;
  it('gameDayLists: Live now in Vancouver, nothing live in Toronto', () => {
    const lists = (zone?: string) => gameDayLists([game], '2027-01-15', VANCOUVER_EVENING, zone);
    assert.equal(JSON.stringify(lists()), JSON.stringify(lists(TORONTO)));
    assert.equal(lists(TORONTO).live.length, 0);
    assert.equal(lists(VANCOUVER).live.length, 1);
  });
  it('teamRowLine: a game on the 16th is "tomorrow" in Vancouver and today (unsaid) in Toronto', () => {
    const moment = { kind: 'upcoming' as const, game: { ...game, date: '2027-01-16' } as Game, opponent: 'B' };
    const now = AFTER_MIDNIGHT_EAST;
    const line = (zone?: string) => teamRowLine(undefined, null, moment, now, true, false, zone);
    assert.equal(line(), line(TORONTO));
    assert.doesNotMatch(line(TORONTO), /tomorrow/);
    assert.match(line(VANCOUVER), /next tomorrow/);
  });
});

describe('2B: the freshness line says the club\'s clock', () => {
  const lastGoodAt = '2027-01-16T01:00:00.000Z';
  it('no zone = Toronto 8:00 p.m.; Vancouver 6:00 p.m.', () => {
    const say = (zone?: string) => freshnessView({ lastGoodAt, today: '2027-01-15', failures: 0, timeZone: zone })?.text;
    assert.equal(say(), say(TORONTO));
    assert.equal(say(TORONTO), 'Updated 8:00 p.m.');
    assert.equal(say(VANCOUVER), 'Updated 6:00 p.m.');
  });
});

describe('2B: "today", "underway" and "finished" are the club\'s own day (the clock is pinned at 01:00 Toronto, 23:00 Vancouver)', () => {
  afterEach(() => mock.timers.reset());
  const pin = () => mock.timers.enable({ apis: ['Date'], now: AFTER_MIDNIGHT_EAST.getTime() });
  const divisions = [{ id: 'd1', isClosed: false, capacity: 0 }] as unknown as Division[];
  const tournament = { status: 'active' as const, startDate: '2027-01-16', endDate: '2027-01-17', championsCrownedAt: null, playLeftAfterCrown: false };

  it('getRegistrationState: underway (closed) in Toronto, still open in Vancouver; no zone = Toronto', () => {
    pin();
    const ask = (zone?: string) => getRegistrationState(tournament, divisions, [] as Team[], zone);
    assert.equal(JSON.stringify(ask()), JSON.stringify(ask(TORONTO)));
    assert.equal(ask(TORONTO).state, 'closed');
    assert.equal(ask(TORONTO).cta, null);
    assert.equal(ask(VANCOUVER).state, 'open');
    assert.equal(ask(VANCOUVER).cta, 'register');
  });
  it('tournamentFinished: a tournament that ended on the 15th is over in Toronto, not yet in Vancouver', () => {
    pin();
    const ended = { status: 'active', startDate: '2027-01-14', endDate: '2027-01-15', championsCrownedAt: null, playLeftAfterCrown: false };
    assert.equal(tournamentFinished(ended), tournamentFinished(ended, undefined, TORONTO));
    assert.equal(tournamentFinished(ended, undefined, TORONTO), true);
    assert.equal(tournamentFinished(ended, undefined, VANCOUVER), false);
    // …and the registration rule that asks it: closed as "finished" in Toronto, closed as "underway" in Vancouver.
    assert.match(getRegistrationState(ended, divisions, [], TORONTO).detail, /finished/);
    assert.match(getRegistrationState(ended, divisions, [], VANCOUVER).detail, /underway/);
  });
  it('isWithinEventDates and isTournamentInProgress: the 16th has begun in Toronto only', () => {
    pin();
    assert.equal(isWithinEventDates('2027-01-16', '2027-01-17'), isWithinEventDates('2027-01-16', '2027-01-17', undefined, TORONTO));
    assert.equal(isWithinEventDates('2027-01-16', '2027-01-17', undefined, TORONTO), true);
    assert.equal(isWithinEventDates('2027-01-16', '2027-01-17', undefined, VANCOUVER), false);
    assert.equal(isWithinEventDates('2027-01-16', '2027-01-17', '2027-01-16', VANCOUVER), true, 'a caller\'s own day wins');
    assert.equal(isTournamentInProgress(tournament), isTournamentInProgress(tournament, TORONTO));
    assert.equal(isTournamentInProgress(tournament, TORONTO), true);
    assert.equal(isTournamentInProgress(tournament, VANCOUVER), false);
  });
});

describe('2B: the day words are the ones the pages always printed, in every zone', () => {
  // The old construction: a noon date in the runtime's own zone, formatted in it.
  const legacy = (day: string, opts: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00`).toLocaleDateString('en-CA', opts);
  const DAYS = ['2026-12-31', '2027-01-01', '2027-02-28', '2027-03-14', '2027-07-04', '2027-11-07'];
  it('every word helper reads the same calendar day in Toronto, Winnipeg and Vancouver, and matches the old spelling', () => {
    for (const day of DAYS) {
      for (const zone of [TORONTO, WINNIPEG, VANCOUVER]) {
        assert.equal(shortMonthDay(day, zone), legacy(day, { month: 'short', day: 'numeric' }));
        assert.equal(shortMonthDayYear(day, zone), legacy(day, { month: 'short', day: 'numeric', year: 'numeric' }));
        assert.equal(shareGameDay(day, zone), legacy(day, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }));
        assert.equal(longWeekdayDay(day, zone), legacy(day, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
        assert.equal(longWeekdayDay(`${day}T23:30:00.000Z`, zone), longWeekdayDay(day, zone), 'a stamp reads its stored day');
      }
    }
    assert.equal(shareGameDay('', TORONTO), '');
    assert.equal(longWeekdayDay('', TORONTO), '');
  });
  it('the event range keeps its three shapes', () => {
    for (const zone of [TORONTO, VANCOUVER]) {
      assert.equal(shareEventRange('2027-08-14', undefined, zone), 'Aug 14, 2027');
      assert.equal(shareEventRange('2027-08-14', '2027-08-14', zone), 'Aug 14, 2027');
      assert.equal(shareEventRange('2027-08-14', '2027-08-16', zone), 'Aug 14–16, 2027');
      assert.equal(shareEventRange('2027-08-30', '2027-09-01', zone), 'Aug 30 – Sep 1, 2027');
      assert.equal(shareEventRange(undefined, undefined, zone), '');
    }
  });
});

describe('2B: the files it converted stay converted', () => {
  const registered: string[] = JSON.parse(readSource('scripts/.org-time-zone-converted.json')).files;
  const TWO_B = [
    'app/[orgSlug]/[tournamentSlug]/champions/page.tsx', 'app/[orgSlug]/[tournamentSlug]/layout.tsx', 'app/[orgSlug]/[tournamentSlug]/news/page.tsx',
    'app/[orgSlug]/[tournamentSlug]/opengraph-image.tsx', 'app/[orgSlug]/[tournamentSlug]/rules/page.tsx',
    'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]/opengraph-image.tsx', 'app/[orgSlug]/[tournamentSlug]/schedule/[gameId]/page.tsx',
    'app/api/public/team-profile/route.ts', 'components/bracket/PublicBracket.tsx', 'components/public/DesktopMyTeamRailCard.tsx',
    'components/public/GameDetailLiveRefresher.tsx', 'components/public/MyTeamDock.tsx', 'components/public/NewsContent.tsx',
    'components/public/PublicGameDetails.tsx', 'components/public/PublicPlayoffs.tsx', 'components/public/PublicSchedule.tsx',
    'components/public/PublicStandings.tsx', 'components/public/PublicTeamPage.tsx', 'components/public/PublicTeams.tsx',
    'components/public/RegisterContent.tsx', 'components/public/TodaysResultsLine.tsx', 'components/public/TournamentHomeContent.tsx',
    'components/public/TournamentOverview.tsx', 'components/public/TournamentScoresRefresher.tsx', 'lib/game-status.ts',
    'lib/hooks/usePublicTournamentLive.ts', 'lib/hooks/useTodaysTournamentGames.ts', 'lib/playoff-picture.ts', 'lib/public-date-words.ts',
    'lib/public-freshness.ts', 'lib/public-frame-server.ts', 'lib/public-game-detail.ts', 'lib/public-overview.ts', 'lib/public-playoffs.ts',
    'lib/public-schedule.ts', 'lib/public-score-check.ts', 'lib/public-site-editor-facts.ts', 'lib/public-standings.ts',
    'lib/public-team-profile.ts', 'lib/public-teams.ts', 'lib/registration-state.ts', 'lib/tournament-phase.ts',
  ];
  it('every 2B file is registered, and none calls a time helper without a zone', () => {
    for (const file of TWO_B) {
      assert.ok(registered.includes(file), `${file} is not in scripts/.org-time-zone-converted.json`);
      const found = zoneLessCalls(readSource(file), file);
      assert.deepEqual(found.map((c: { line: number; name: string }) => `${c.name}:${c.line}`), [], `${file} has a zone-less call`);
    }
  });
  it('the layout, the pages and the share images take the club\'s zone from the club', () => {
    assert.match(readSource('app/[orgSlug]/[tournamentSlug]/layout.tsx'), /const zone = orgTimeZone\(org\);\s+const todayISO = tournamentToday\(undefined, zone\);/);
    assert.match(readSource('app/[orgSlug]/[tournamentSlug]/layout.tsx'), /regTeams\.filter\(t => t\.status !== 'rejected'\),\s+zone,\s+\)/);
    const og = readSource('app/[orgSlug]/[tournamentSlug]/opengraph-image.tsx');
    assert.match(og, /const zone = orgTimeZone\(await getClubBySlug\(orgSlug\)\)/);
    assert.match(og, /shareEventRange\(t\.startDate, t\.endDate, zone\)/);
    assert.match(og, /isGameLive\(g, g\.durationMinutes \?\? DEFAULT_GAME_DURATION_MINUTES, now, zone\)/);
    assert.doesNotMatch(og, /toLocaleDateString/);
    const gameOg = readSource('app/[orgSlug]/[tournamentSlug]/schedule/[gameId]/opengraph-image.tsx');
    assert.match(gameOg, /const zone = orgTimeZone\(await getClubBySlug\(orgSlug\)\)/);
    assert.match(gameOg, /shareGameDay\(game\.date, zone\)/);
    assert.match(gameOg, /requireFinalization, undefined, zone\)/);
    assert.doesNotMatch(gameOg, /toLocaleDateString/);
    assert.match(readSource('app/api/public/team-profile/route.ts'), /timeZone: orgTimeZone\(org\),/);
  });
  it('the club home\'s tournament rows ask the registration rule in the club\'s zone', () => {
    assert.match(readSource('lib/club-home-data.ts'), /getRegistrationState\(t, divisions, teams\.filter\(x => x\.status !== 'rejected'\), timeZone\)/);
    const clubClock = /const zone = orgTimeZone\(org\);\n\s*const today = tournamentToday\(undefined, zone\);/;
    assert.match(readSource('lib/club-home-data.ts'), clubClock);
    assert.match(readSource('lib/club-home-data.ts'), /clubTournamentRows\(shownTournaments, today, href, zone\)/);
    assert.match(readSource('app/[orgSlug]/page.tsx'), clubClock);
    assert.match(readSource('app/[orgSlug]/page.tsx'), /clubTournamentRows\(activeTournaments, today, href, zone\)/);
    assert.match(readSource('app/[orgSlug]/tournaments/page.tsx'), /const today = tournamentToday\(undefined, orgTimeZone\(org\)\);/);
    assert.match(readSource('app/[orgSlug]/tournaments/page.tsx'), /clubTournamentRows\(parts\.current, today, href, orgTimeZone\(org\)\)/);
    const read = readSource('lib/club-games-read.ts');
    assert.match(read, /publicGameState\(g, t\.requireFinalization, now, zone\)/);
    assert.match(read, /tournamentDaySpans\(t\.games, today, zone\)/);
  });
  it('the client parts read one zone from the club layout\'s provider, as the server drew the page', () => {
    for (const file of ['components/public/PublicSchedule.tsx', 'components/public/PublicStandings.tsx', 'components/public/PublicPlayoffs.tsx',
      'components/public/PublicTeams.tsx', 'components/public/PublicTeamPage.tsx', 'components/public/MyTeamDock.tsx',
      'components/public/DesktopMyTeamRailCard.tsx', 'components/public/RegisterContent.tsx', 'components/public/TodaysResultsLine.tsx',
      'components/public/TournamentScoresRefresher.tsx', 'components/public/GameDetailLiveRefresher.tsx', 'components/bracket/PublicBracket.tsx',
      'lib/hooks/usePublicTournamentLive.ts', 'lib/hooks/useTodaysTournamentGames.ts']) {
      assert.match(readSource(file), /useOrgTimeZone\(\)/, `${file} reads the club's zone`);
    }
    // The server-signed signature and the browser's re-sign use the SAME zone, or every check would read as a change.
    assert.match(readSource('components/public/TournamentScoresRefresher.tsx'), /publicScoresSignature\(data\.games \?\? \[\], requireFinalization, scope, undefined, zone\)/);
    assert.match(readSource('components/public/TournamentHomeContent.tsx'), /requireFinalization, 'all', zone\)/);
    assert.match(readSource('app/[orgSlug]/[tournamentSlug]/champions/page.tsx'), /requireFinalization, 'playoffs', orgTimeZone\(org\)\)/);
    assert.match(readSource('components/public/GameDetailLiveRefresher.tsx'), /publicGameRefreshSignature\(data\.games\.find\(g => g\.id === gameId\) \?\? null, requireFinalization, undefined, zone\)/);
  });
  it('the live check keeps the zone it was opened with (a hidden page: no timer, no request)', () => {
    const live = componentLoader({})('lib/hooks/usePublicTournamentLive.ts') as {
      sharedChecks: Map<string, { timeZone?: string }>;
      subscribePublicTournamentCheck: (o: string, t: string, s: string, l: () => void, g?: () => void, st?: () => void, tz?: string) => () => void;
    };
    const g = globalThis as { document?: unknown };
    const saved = g.document;
    g.document = { visibilityState: 'hidden', addEventListener() {}, removeEventListener() {} };
    try {
      const stop = live.subscribePublicTournamentCheck('tz-club', 'tz-cup', 'schedule', () => {}, undefined, undefined, VANCOUVER);
      assert.equal(live.sharedChecks.get('tz-club\ntz-cup\nschedule')?.timeZone, VANCOUVER);
      stop();
      assert.equal(live.sharedChecks.has('tz-club\ntz-cup\nschedule'), false);
      const stopDefault = live.subscribePublicTournamentCheck('tz-club', 'tz-cup', 'schedule', () => {});
      assert.equal(live.sharedChecks.get('tz-club\ntz-cup\nschedule')?.timeZone, undefined, 'no zone = the Toronto default downstream');
      stopDefault();
    } finally {
      g.document = saved;
    }
  });
  it('a coach\'s tournament page reads the HOST club\'s zone for "Playing now" and the live pace, never its own club\'s', () => {
    // The page can show another club's tournament, so the provider's zone (the coach's club) is the wrong clock there.
    assert.match(readSource('lib/hooks/usePublicTournamentLive.ts'), /const timeZone = hostTimeZone \?\? pageZone;/);
    const record = readSource('components/coaches/CoachTournamentRecord.tsx');
    assert.match(record, /\.select\('slug, name, logo_url, time_zone'\)/);
    assert.match(record, /const hostZone = orgTimeZone\(org\?\.time_zone \? \{ timeZone: org\.time_zone \} : null\);/);
    assert.match(record, /g\.durationMinutes \?\? DEFAULT_GAME_DURATION_MINUTES,\s*undefined,\s*hostZone,/);
    assert.match(record, /timeZone=\{hostZone\}/);
    const schedule = readSource('components/coaches/CoachLiveSchedule.tsx');
    assert.match(schedule, /enabled: pollEnabled,\s*timeZone,/);
    assert.match(schedule, /new Date\(nowMs\),\s*timeZone,/);
    assert.doesNotMatch(schedule, /useOrgTimeZone/);
  });
  it('every hand-copied club read carries the zone (the club layout\'s provider reads getClubBySlug)', () => {
    // Without these, the layout handed Toronto to every client part while the server parts read the club's zone.
    assert.match(readSource('lib/server-organizations.ts'), /timeZone: orgTimeZone\(row\.time_zone \? \{ timeZone: row\.time_zone \} : null\)/);
    assert.match(readSource('lib/api-auth.ts'), /timeZone: orgTimeZone\(orgRow\.time_zone \? \{ timeZone: orgRow\.time_zone \} : null\)/);
    assert.match(readSource('lib/db.ts'), /timeZone: orgTimeZone\(r\.time_zone \? \{ timeZone: r\.time_zone \} : null\)/);
  });
  it('the admin preview of the public pages reads the club\'s zone, as the live pages do', () => {
    const layout = readSource('app/[orgSlug]/admin/tournaments/preview/[tournamentSlug]/layout.tsx');
    assert.match(layout, /\}, zone\),/);
    assert.match(layout, /publicFrameBand\(org, tournament, tournamentToday\(undefined, zone\), registrationOpen\)/);
    const page = readSource('app/[orgSlug]/admin/tournaments/preview/[tournamentSlug]/[section]/page.tsx');
    assert.equal(page.match(/tournamentFinished\(tournament, undefined, zone\)/g)?.length, 3);
    assert.doesNotMatch(page, /tournamentFinished\(tournament\)/);
    assert.match(page, /timeZone=\{zone\}/);
  });
  it('the registration form\'s calendar file adds days in UTC, not in the device\'s zone', () => {
    const code = readSource('components/public/RegisterContent.tsx');
    assert.match(code, /new Date\(`\$\{date\}T00:00:00Z`\)/);
    assert.doesNotMatch(code, /d\.setDate\(/);
    assert.doesNotMatch(code, /toLocaleDateString/);
  });
});
