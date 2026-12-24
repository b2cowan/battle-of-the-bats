/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK ON ITS HOUSE LEAGUE AND TRYOUTS PAGES (Club time zone plan, Stage 2, sub-stage 2C).
 *
 * A house-league form's open and close are stored as the club TYPED them (a wall clock with a literal Z), so "is it open
 * now?" compares them with the club's own wall clock; a tryout day and a league game are real instants, filed under the
 * club's day and shown at the club's clock. 2C moves the public house league pages (index, season page, sign-up page and
 * route, schedule, standings, status page) and the public tryouts pages onto the club's zone, while every caller that names
 * no zone reads exactly what it read before: Toronto. This file proves the two halves:
 *   (a) a read that names no zone reads the same as one that names Toronto;
 *   (b) at an instant where Toronto and a club in another zone disagree on the day or the hour, the zone chosen wins.
 * The clock is pinned at 2027-01-16 06:00Z: 01:00 on Sat 16 Jan in Toronto (−5), still 23:00 on Fri 15 Jan in Vancouver
 * (−7 all year on this machine's tz data; club-time-zone-stage2b.test.ts asserts that first).
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import { readSource } from './_source-code.ts';
import {
  clubWallClock, publicRegistrationLine, registrationChip, registrationDatesRow, registrationState, takesSignups,
} from '../../lib/league-registration-state.ts';
import {
  isOldSeason, nextSeasonDoor, publicSeasonLinks, publicSeasonState, seasonDatesLine, seasonNoteLine, seasonState,
} from '../../lib/house-league-season.ts';
import { tryoutDayParts, tryoutDaysLine, tryoutStandingOf, tryoutWhen, type TryoutDay } from '../../lib/tryout-season.ts';
import { seasonCalendar } from '../../lib/league-season-calendar.ts';
import { clockOf } from '../../lib/club-calendar-view.ts';
import { scheduleDayLabel, scheduleTimeLabel } from '../../lib/family-schedule-format.ts';
import { dayAndClockWords, eventWhenWords } from '../../lib/calendar-recipe.ts';
import { clubOpenNowRows } from '../../lib/club-open-now.ts';
import type { LeagueGame } from '../../lib/types.ts';

const TORONTO = 'America/Toronto';
const VANCOUVER = 'America/Vancouver';
/** 01:00 on Sat 16 Jan in Toronto; 23:00 on Fri 15 Jan in Vancouver. */
const PIN = Date.parse('2027-01-16T06:00:00.000Z');
/** 01:00 on Fri 1 Jan 2027 in Toronto; still 23:00 on Thu 31 Dec 2026 in Vancouver. */
const NEW_YEAR_PIN = Date.parse('2027-01-01T06:00:00.000Z');

/** A season taking sign-ups whose form closes at 23:30 on Fri 15 Jan, club time (stored as typed). */
const CLOSING = {
  id: 's1', name: 'Winter 2027', status: 'registration_open', createdAt: '2026-11-01T00:00:00Z',
  seasonStartDate: '2027-02-01', seasonEndDate: '2027-03-31',
  registrationOpenAt: '2027-01-02T09:00:00Z', registrationCloseAt: '2027-01-15T23:30:00Z', registrationClosedAt: null,
};

afterEach(() => mock.timers.reset());
const pin = (at = PIN) => mock.timers.enable({ apis: ['Date'], now: at });

describe('2C: the club\'s wall clock decides whether a house-league form is open', () => {
  it('clubWallClock: no zone = Toronto; Vancouver is still on the 15th', () => {
    pin();
    assert.equal(clubWallClock(), clubWallClock(undefined, TORONTO));
    assert.equal(clubWallClock(undefined, TORONTO), '2027-01-16T01:00');
    assert.equal(clubWallClock(undefined, VANCOUVER), '2027-01-15T23:00');
    assert.equal(clubWallClock({ date: '2027-03-01', time: '09:15:00' }, VANCOUVER), '2027-03-01T09:15', 'a caller\'s own clock wins');
  });
  it('a form closing 23:30 on the 15th has closed in Toronto and still takes sign-ups in Vancouver', () => {
    pin();
    assert.equal(registrationState(CLOSING), registrationState(CLOSING, clubWallClock(undefined, TORONTO)));
    assert.equal(registrationState(CLOSING, clubWallClock(undefined, TORONTO)), 'closedByDate');
    assert.equal(registrationState(CLOSING, clubWallClock(undefined, VANCOUVER)), 'open');
    assert.equal(takesSignups(CLOSING, clubWallClock(undefined, TORONTO)), false);
    assert.equal(takesSignups(CLOSING, clubWallClock(undefined, VANCOUVER)), true);
    assert.equal(registrationChip(CLOSING, clubWallClock(undefined, TORONTO)), 'Closed Jan 15');
    assert.equal(registrationChip(CLOSING, clubWallClock(undefined, VANCOUVER)), 'Registration open');
  });
  it('a stored day takes its year from the club\'s own today (New Year\'s Eve in Vancouver, New Year\'s Day in Toronto)', () => {
    pin(NEW_YEAR_PIN);
    const opening = { ...CLOSING, registrationOpenAt: '2027-01-05T09:00:00Z', registrationCloseAt: '2027-01-20T23:00:00Z' };
    assert.equal(publicRegistrationLine(opening), publicRegistrationLine(opening, clubWallClock(undefined, TORONTO)));
    assert.equal(publicRegistrationLine(opening, clubWallClock(undefined, TORONTO)), 'Registration opens Jan 5.');
    assert.equal(publicRegistrationLine(opening, clubWallClock(undefined, VANCOUVER)), 'Registration opens Jan 5, 2027.');
  });
  it('the day the convenor pressed Close is the club\'s day (a real moment, re-zoned)', () => {
    pin();
    const closed = { ...CLOSING, status: 'registration_closed', registrationClosedAt: '2027-01-16T06:00:00.000Z' };
    assert.equal(registrationDatesRow(closed).value, registrationDatesRow(closed, undefined, TORONTO).value);
    assert.equal(registrationDatesRow(closed, clubWallClock(undefined, TORONTO), TORONTO).value, 'You closed registration on Jan 16.');
    assert.equal(registrationDatesRow(closed, clubWallClock(undefined, VANCOUVER), VANCOUVER).value, 'You closed registration on Jan 15.');
  });
});

describe('2C: the season\'s chip, links, dates line and door read the club\'s today and wall clock', () => {
  it('publicSeasonState and seasonState: "Closed Jan 15" in Toronto, "Registration open" in Vancouver; no zone = Toronto', () => {
    pin();
    assert.deepEqual(publicSeasonState(CLOSING), publicSeasonState(CLOSING, undefined, TORONTO));
    assert.equal(publicSeasonState(CLOSING, undefined, TORONTO)?.label, 'Closed Jan 15');
    assert.equal(publicSeasonState(CLOSING, undefined, VANCOUVER)?.label, 'Registration open');
    assert.equal(seasonState(CLOSING, undefined, TORONTO).tone, 'neutral');
    assert.equal(seasonState(CLOSING, undefined, VANCOUVER).tone, 'green');
    // A form closing at 22:30 on the 15th: closed at 23:00 in Vancouver too. A rule that compared the club's today with
    // Toronto's would miss "today" and fall back to a midday stand-in, reading it still open: this catches that.
    const earlier = { ...CLOSING, registrationCloseAt: '2027-01-15T22:30:00Z' };
    assert.equal(publicSeasonState(earlier, undefined, VANCOUVER)?.label, 'Closed Jan 15');
    assert.equal(publicSeasonState(earlier, '2027-01-15', VANCOUVER)?.label, 'Closed Jan 15', 'a caller\'s own club today: the real wall clock');
    assert.deepEqual(publicSeasonLinks(earlier, '/c', '2027-01-15', VANCOUVER).map(l => l.label), ['Season page']);
  });
  it('publicSeasonLinks: Register shows in Vancouver only', () => {
    pin();
    const labels = (zone?: string) => publicSeasonLinks(CLOSING, '/club/league/winter', undefined, zone).map(l => l.label);
    assert.deepEqual(labels(), labels(TORONTO));
    assert.deepEqual(labels(TORONTO), ['Season page']);
    assert.deepEqual(labels(VANCOUVER), ['Register', 'Season page']);
  });
  it('a season ending on the 15th: old and "Ran" in Toronto, still running in Vancouver', () => {
    pin();
    const ending = { ...CLOSING, status: 'active', seasonStartDate: '2026-10-01', seasonEndDate: '2027-01-15' };
    assert.equal(isOldSeason(ending), isOldSeason(ending, undefined, TORONTO));
    assert.equal(isOldSeason(ending, undefined, TORONTO), true);
    assert.equal(isOldSeason(ending, undefined, VANCOUVER), false);
    assert.match(seasonDatesLine(ending, undefined, TORONTO) ?? '', /^Ran /);
    assert.match(seasonDatesLine(ending, undefined, VANCOUVER) ?? '', /^Runs /);
  });
  it('nextSeasonDoor: an old season names a newer one taking sign-ups only where its form is still open', () => {
    pin();
    const old = { ...CLOSING, id: 'old', name: 'Fall 2026', status: 'completed', createdAt: '2026-01-01T00:00:00Z', seasonStartDate: '2026-09-01', seasonEndDate: '2026-12-01' };
    const seasons = [old, CLOSING];
    assert.equal(nextSeasonDoor(old, seasons, undefined, TORONTO), null);
    assert.equal(nextSeasonDoor(old, seasons, undefined, VANCOUVER)?.kind, 'one');
  });
  it('seasonNoteLine (the staff row, same rule): closed in Toronto, closing in Vancouver', () => {
    pin();
    const facts = { ...CLOSING, sport: 'soccer', registrationFee: 100, checklistLeft: 0 } as unknown as Parameters<typeof seasonNoteLine>[0];
    assert.equal(seasonNoteLine(facts, true), seasonNoteLine(facts, true, undefined, TORONTO));
    assert.equal(seasonNoteLine(facts, true, undefined, TORONTO), 'Registration closed Jan 15');
    assert.equal(seasonNoteLine(facts, true, undefined, VANCOUVER), 'Registration closes Jan 15');
  });
});

describe('2C: a tryout day falls on the club\'s day and shows at the club\'s clock', () => {
  /** 01:30 on Sat 16 Jan in Toronto; 23:30 on Fri 15 Jan in Vancouver (an hour long). */
  const LATE: TryoutDay = {
    startsAt: '2027-01-16T06:30:00.000Z', endsAt: '2027-01-16T07:30:00.000Z', status: 'scheduled',
    location: 'Lions Park', locationAddress: null, fieldNumber: null,
  };
  const standing = (zone?: string) => tryoutStandingOf({ isArchived: false, season: { tryoutOpen: false }, days: [LATE], today: '2027-01-16', timeZone: zone });
  it('tryoutStandingOf: on today (not open yet) in Toronto; already behind (finished) in Vancouver; no zone = Toronto', () => {
    assert.deepEqual(standing(), standing(TORONTO));
    assert.equal(standing(TORONTO).state, 'notOpenYet');
    assert.deepEqual(standing(TORONTO).heldDays, ['2027-01-16']);
    assert.equal(standing(VANCOUVER).state, 'finished');
    assert.deepEqual(standing(VANCOUVER).heldDays, ['2027-01-15']);
  });
  it('tryoutDayParts, tryoutDaysLine and tryoutWhen: the club\'s weekday, date and clock', () => {
    assert.deepEqual(tryoutDayParts(LATE, null), tryoutDayParts(LATE, null, TORONTO));
    assert.equal(tryoutDayParts(LATE, null, TORONTO).dayLabel, 'Sat, Jan 16');
    assert.equal(tryoutDayParts(LATE, null, VANCOUVER).dayLabel, 'Fri, Jan 15');
    assert.match(tryoutDayParts(LATE, null, TORONTO).time, /^1:30/);
    assert.match(tryoutDayParts(LATE, null, VANCOUVER).time, /^11:30/);
    assert.equal(tryoutDaysLine([LATE]), tryoutDaysLine([LATE], TORONTO));
    assert.equal(tryoutDaysLine([LATE], VANCOUVER), 'Fri, Jan 15 · Lions Park');
    assert.equal(tryoutWhen(standing(TORONTO), '2027-01-16', TORONTO)?.day, 'Sat, Jan 16');
  });
  it('on a Vancouver club\'s own today (still the 15th), the late tryout is tonight, shown on its own day and clock', () => {
    const vancouver = tryoutStandingOf({ isArchived: false, season: { tryoutOpen: false }, days: [LATE], today: '2027-01-15', timeZone: VANCOUVER });
    const asToronto = tryoutStandingOf({ isArchived: false, season: { tryoutOpen: false }, days: [LATE], today: '2027-01-15' });
    assert.equal(vancouver.state, 'notOpenYet');
    assert.deepEqual(vancouver.heldDays, ['2027-01-15']);
    assert.deepEqual(asToronto.heldDays, ['2027-01-16'], 'read in Toronto, the same tryout falls on the 16th');
    assert.equal(tryoutWhen(vancouver, '2027-01-15', VANCOUVER)?.day, 'Fri, Jan 15');
    assert.notEqual(tryoutWhen(vancouver, '2027-01-15', VANCOUVER)?.day, tryoutWhen(vancouver, '2027-01-15', TORONTO)?.day);
  });
});

describe('2C: the club home\'s Open now lists a form still open on the club\'s clock', () => {
  it('the 23:30 close: gone from Toronto\'s Open now at 01:00; still listed in Vancouver at 23:00, "Sign up by Jan 15"; no zone = Toronto', () => {
    pin();
    const season = { ...CLOSING, slug: 'winter-2027' } as unknown as Parameters<typeof clubOpenNowRows>[0][number];
    const rows = (today: string, zone?: string) => clubOpenNowRows([season], { teams: [], groups: [] }, today, p => p, [], zone);
    assert.deepEqual(rows('2027-01-16'), rows('2027-01-16', TORONTO));
    assert.deepEqual(rows('2027-01-16', TORONTO), []);
    const vancouver = rows('2027-01-15', VANCOUVER);
    assert.equal(vancouver.length, 1);
    assert.equal(vancouver[0].title, 'Winter 2027');
    assert.equal(vancouver[0].sub, 'Sign up by Jan 15');
  });
});

describe('2C: the league schedule files a game under the club\'s day and shows the club\'s clock', () => {
  const game = {
    id: 'g1', seasonId: 's1', divisionId: 'd1', homeTeamId: 't1', awayTeamId: 't2', status: 'scheduled',
    scheduledAt: '2027-01-16T06:30:00.000Z', endsAt: '2027-01-16T07:30:00.000Z', homeScore: null, awayScore: null,
    orgVenueId: null, orgVenueFacilityId: null, sectionMask: null, location: null, movedFrom: null,
  } as unknown as LeagueGame;
  const dayOf = (zone?: string) => seasonCalendar({
    seasonName: 'Winter', sport: 'soccer', games: [game], practices: [], teamName: new Map(), divisionName: new Map(),
    placeOf: () => null, timeZone: zone,
  }).bookings[0]?.day;
  it('seasonCalendar: Saturday in Toronto, Friday in Vancouver; no zone = Toronto', () => {
    assert.equal(dayOf(), dayOf(TORONTO));
    assert.equal(dayOf(TORONTO), '2027-01-16');
    assert.equal(dayOf(VANCOUVER), '2027-01-15');
  });
  it('the clock and day words the schedule, tryouts and photo lines share take the zone (omitted = Toronto)', () => {
    const ms = Date.parse(game.scheduledAt!);
    assert.equal(clockOf(ms), clockOf(ms, TORONTO));
    assert.equal(clockOf(ms, TORONTO), '1:30 a.m.');
    assert.equal(clockOf(ms, VANCOUVER), '11:30 p.m.');
    assert.equal(scheduleDayLabel(game.scheduledAt!), scheduleDayLabel(game.scheduledAt!, TORONTO));
    assert.equal(scheduleDayLabel(game.scheduledAt!, VANCOUVER), 'Fri, Jan 15');
    assert.equal(scheduleTimeLabel(game.scheduledAt!), scheduleTimeLabel(game.scheduledAt!, TORONTO));
    assert.match(scheduleTimeLabel(game.scheduledAt!, TORONTO), /^1:30/);
    assert.match(scheduleTimeLabel(game.scheduledAt!, VANCOUVER), /^11:30/);
    assert.equal(dayAndClockWords(game.scheduledAt!), dayAndClockWords(game.scheduledAt!, TORONTO));
    assert.match(dayAndClockWords(game.scheduledAt!, VANCOUVER), /Jan 15, 11:30 p\.m\.$/);
    // Starts Friday 23:30 in Vancouver and ends Saturday 00:30: the end's day is said, so the range is never misread.
    assert.match(eventWhenWords(game.scheduledAt!, game.endsAt, VANCOUVER), /Jan 15 · 11:30 p\.m\. – .*Jan 16 · 12:30 a\.m\.$/);
    assert.match(eventWhenWords(game.scheduledAt!, game.endsAt, TORONTO), /Jan 16 · 1:30–2:30 a\.m\.$/);
  });
});

describe('2C: every public page and route passes the club\'s zone (the check cannot see a converted file\'s own optional zone)', () => {
  it('the season page, the sign-up page and the sign-up route read one wall clock, so they never disagree', () => {
    const season = readSource('app/[orgSlug]/league/[seasonSlug]/page.tsx');
    assert.match(season, /const zone = orgTimeZone\(org\);\n\s*const nowWall = clubWallClock\(undefined, zone\);\n\s*const today = nowWall\.slice\(0, 10\);/);
    for (const call of ['publicSeasonState(season, today, zone)', 'takesSignups(season, nowWall)', 'seasonPageShape(season, nowWall)',
      'publicSeasonCheckWindow(season, rawDivisions, renderedAt, zone)', 'nextSeasonDoor(season, seasons, today, zone)',
      'publicRegistrationLine(season, nowWall)', 'registrationState(season, nowWall)', 'promotesEarlyBird(season, nowWall)']) {
      assert.ok(season.includes(call), `season page: ${call}`);
    }
    assert.doesNotMatch(season, /clubDay\(offer\.until\)/);
    assert.match(readSource('app/[orgSlug]/league/[seasonSlug]/register/page.tsx'), /const zone = orgTimeZone\(org\);\n\s*const nowWall = clubWallClock\(undefined, zone\);\n\s*const today = nowWall\.slice\(0, 10\);\n\s*const regState = registrationState\(season, nowWall\);/);
    assert.match(readSource('app/api/league/[orgSlug]/[seasonSlug]/register/route.ts'), /registrationRefusal\(season, clubWallClock\(undefined, orgTimeZone\(org\)\)\)/);
  });
  it('the schedule says the zone its times are in, and shows them in it', () => {
    const schedule = readSource('app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx');
    assert.match(schedule, /timesInZoneSentence\(zone\)/);
    assert.match(schedule, /seasonCalendar\(\{\n\s*timeZone: zone,/);
    assert.match(schedule, /leagueCheckWindow\(games, nowMs, zone\)/);
    const clocks = schedule.split('\n').filter(line => line.includes('clockOf('));
    assert.equal(clocks.length, 3);
    // The page's three clocks, each with the zone (none of the old zone-less spellings is left).
    assert.doesNotMatch(schedule, /clockOf\((?:b\.startMs|ms|Date\.parse\(movedFrom\))\)/);
    for (const call of ['clockOf(ms, zone)', 'clockOf(b.startMs, zone)', 'clockOf(Date.parse(movedFrom), zone)']) assert.ok(schedule.includes(call), call);
    assert.match(readSource('app/[orgSlug]/league/[seasonSlug]/standings/page.tsx'), /publicSeasonCheckWindow\(season, divisions, renderedAt, orgTimeZone\(org\)\)/);
  });
  it('the season rows, wherever they show, are handed the zone (a required prop)', () => {
    const rows = readSource('components/public/LeagueSeasonRows.tsx');
    assert.match(rows, /\n\s*timeZone: string;/);
    assert.ok(rows.includes('publicSeasonState(season, today, timeZone)'), 'the chip reads the zone');
    assert.ok(rows.includes('publicSeasonLinks(season, href, today, timeZone)'), 'the links read the zone');
    assert.match(readSource('app/[orgSlug]/league/page.tsx'), /withEarlyBird\(liveLeagueSeasons\(visibleSeasons\), today, zone\)/);
    assert.match(readSource('components/public/ClubSiteHome.tsx'), /timeZone=\{p\.league\.timeZone\}/);
    assert.match(readSource('lib/club-home-data.ts'), /const zone = orgTimeZone\(org\);[\s\S]*timeZone: zone,/);
  });
  it('the club home\'s Open now, teams, news and Tryouts tab read the club\'s clock too (2A files that call 2C rules)', () => {
    assert.match(readSource('lib/club-open-now.ts'), /const nowWall = clubWallClock\(undefined, timeZone\);[\s\S]*takesSignups\(s, nowWall\)/);
    assert.match(readSource('lib/club-open-now.ts'), /tryoutDaysLine\(tryoutPick\.team\.standing\.upcoming, timeZone\)/);
    assert.match(readSource('lib/club-public-teams.ts'), /takesSignups\(season, clubWallClock\(undefined, orgTimeZone\(org\)\)\)/);
    assert.match(readSource('lib/club-news-server.ts'), /const nowWall = clubWallClock\(undefined, timeZone\);[\s\S]*takesSignups\(s, nowWall\)/);
    assert.match(readSource('lib/club-news-server.ts'), /openTryouts\(org\.id, today, zone\)/);
    assert.match(readSource('lib/org-section-availability.ts'), /anyListedTryout\(org\.id, today, orgTimeZone\(org\)\)/);
    assert.match(readSource('lib/directory.ts'), /read\(ids, todayOfZone\(zone\), zone\)/);
    assert.match(readSource('lib/club-games-read.ts'), /publicLeagueGamesBetween\(org\.id, fromIso, toIso, zone\)/);
  });
  it('the "Email me when it opens" offer decides on the club\'s clock, as the page around it does', () => {
    const server = readSource('lib/opening-email-server.ts');
    assert.ok(server.includes("registrationState(season, clubWallClock(undefined, orgTimeZone(org))) === 'opensAhead'"), 'season offer');
    assert.match(server, /const zone = orgTimeZone\(org\);\n\s*const \{ season, standing \} = await readTeamTryout\(team, seasons, tournamentToday\(undefined, zone\), zone\);/);
    assert.doesNotMatch(server, /registrationState\(season\) === 'opensAhead'/, 'the offer (the opening SENDS are Stage 3)');
  });
  it('the public team page\'s schedule shows each game\'s day and time on the club\'s clock', () => {
    const rows = readSource('components/public/RepTeamPublicSchedule.tsx');
    assert.ok(rows.includes('{scheduleDayLabel(entry.startsAt, timeZone)}<br />{scheduleTimeLabel(entry.startsAt, timeZone)}'));
    assert.ok(rows.includes('timeZone={timeZone} />'));
    assert.match(rows, /\n\s*timeZone: string;/);
    assert.match(readSource('app/[orgSlug]/teams/[teamSlug]/page.tsx'), /<RepTeamPublicSchedule[\s\S]*?timeZone=\{orgTimeZone\(org\)\}/);
  });
  it('the club news core is cached per club, day AND zone', () => {
    assert.ok(readSource('lib/club-news-server.ts').includes("['club-news-core', org.id, today, orgTimeZone(org)]"));
  });
  it('the fallback home reads its today after its reads, so the early bird and the rows are one moment', () => {
    const home = readSource('app/[orgSlug]/page.tsx');
    assert.ok(home.indexOf('const today = tournamentToday(undefined, zone);') > home.indexOf('getLeagueSeasons(org.id)'));
  });
  it('the Tryouts pages and the tryout title read the club\'s clock', () => {
    const tryouts = readSource('app/[orgSlug]/tryouts/page.tsx');
    assert.match(tryouts, /lastClubTryoutDay\(org\.id, today, zone\)/);
    assert.match(tryouts, /listedTryouts\(org\.id, today, zone\)/);
    assert.doesNotMatch(tryouts, /tryoutWhen\([^)]*today\)/);
    assert.match(readSource('app/[orgSlug]/teams/[teamSlug]/tryouts/page.tsx'), /readTeamTryout\(team, seasons, today, orgTimeZone\(org\)\)/);
    assert.match(readSource('app/[orgSlug]/teams/[teamSlug]/tryouts/tryout-metadata.ts'), /orgDayKey\(standing\.upcoming\[0\]\.startsAt, zone\)/);
    assert.match(readSource('components/rep-teams/TryoutLandingView.tsx'), /<TryoutDays days=\{upcoming\} sport=\{team\.sport\} timeZone=\{timeZone\} \/>/);
  });
});
