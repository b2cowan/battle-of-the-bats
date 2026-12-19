import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { scheduleReach } from '../../lib/today-reach.ts';
import {
  attendanceCount, attendanceLine, dayBand, earlierWindow, groupCounts, laterWindow, rowAhead, rowStateWords, rowTime, rowTitle,
  inGroup, mergeShared, nextRows, sortRows, tournamentDayLine, uniqueBy, SCHEDULE_MAX_SPAN_DAYS, type ScheduleRow,
  emptyWords, nearDay, nearestDays, NEAREST_ALL, SCHEDULE_NEAR_DAYS,
  firstInView,
} from '../../lib/my-schedule-view.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';
import { readCode, functionBody } from './_source-code.ts';

/**
 * Schedule (One app R1, Session 3; drawing ONE_APP_R1_SCHEDULE_DRAWING.html, all eight asks ruled 2026-12-18). These pin which
 * places are asked (two clubs, two roles and more), that each is asked through its own gate and its own read, the words a row
 * says, and the bar.
 */
const ctx = (kind: string, orgSlug: string | undefined, extra: Record<string, unknown> = {}) =>
  ({ kind, orgSlug, orgId: orgSlug ? `id-${orgSlug}` : undefined, destination: `/${orgSlug}/x`, ...extra });

describe('which hats Schedule asks', () => {
  it('an admin in one club and a coach in another: that club’s events and days, and the other club’s teams', () => {
    const reach = scheduleReach([ctx('organization', 'milton'), ctx('coaches_premium', 'oakville'), ctx('fan', 'burlington')]);
    assert.deepEqual(reach.staffOrgs, ['milton']);
    assert.deepEqual(reach.coaches, [{ orgId: 'id-oakville', orgSlug: 'oakville' }]);
    assert.equal(reach.leagueCoach, false);
    assert.equal(reach.freeCoach, false);
  });

  it('a house league coach and a free coach are asked from their own rows (Today never asked them before)', () => {
    const reach = scheduleReach([ctx('house_league_coach', 'milton'), ctx('coaches_basic', undefined)]);
    assert.equal(reach.leagueCoach, true);
    assert.equal(reach.freeCoach, true);
    assert.deepEqual(reach.staffOrgs, []);
  });

  it('a removed person, a follower with no hat and a paused club ask no club', () => {
    assert.deepEqual(scheduleReach([]), { staffOrgs: [], officials: [], coaches: [], leagueCoach: false, freeCoach: false });
    assert.deepEqual(scheduleReach([ctx('fan', 'milton')]).staffOrgs, []);
    assert.deepEqual(scheduleReach([ctx('organization', 'milton', { paused: 'plan' })]).staffOrgs, []);
  });
});

describe('each hat is read through its own gate and its own read', () => {
  const code = readCode('lib/my-schedule.ts');

  it('a coach: the portal gate before the seats, a live season, the schedule capability, attendance only for a coach who marks it', () => {
    const coach = functionBody(code, 'repCoach');
    assert.ok(coach.indexOf('getAuthContext({ orgSlug, requireOrgSlug: true })') < coach.indexOf('getCoachingAssignmentsForUser('));
    const team = functionBody(code, 'repTeam');
    assert.match(team, /if \(!canViewSchedule\(a\.capabilities\)\) return/);
    assert.match(team, /if \(!season\) return/);
    assert.match(team, /readListedEvents\(orgId, \{ kind: 'rep', teamId: a\.teamId \}, 'staff'/);
  });

  it('a house league coach: a finished season adds nothing; its games as last sent and its practices', () => {
    const league = functionBody(code, 'leagueCoach');
    assert.match(league, /if \(!team \|\| isFinishedLeagueSeason\(team\.season\)\) return NONE;/);
    assert.match(league, /readCoachFeedEvents\(/);
  });

  it('a free coach: staff are not coaches, and a team upgraded to a Premium portal is read there, never twice', () => {
    const free = functionBody(code, 'freeCoach');
    assert.match(free, /if \(await isPlatformAdminEmail\(user\.email\)\) return NONE;/);
    // Its tournament game's start is already the instant; only a game with no time reads "To be set".
    assert.match(free, /startsAt: g\.timeLabel \? g\.startsAt : null/);
    assert.doesNotMatch(free, /split\('T'\)/);
    assert.match(free, /const teams = await excludeActivePremiumUpgrades\(await getBasicCoachTeamsForUser\(user\.id\)\);/);
  });

  it('a followed club team shows exactly what its public page shows anyone (ruling 2)', () => {
    const club = functionBody(code, 'followedClubTeams');
    assert.match(club, /publicClubRefusal\(org, 'teams'\) \? null : await getPublicTeamSchedule\(\{ org, team \}\)/);
    assert.match(club, /what: scheduleRowTitle\(e, 'Event'\)/, 'the title the public page gives the row');
  });

  it('a followed tournament team: the tournament’s public games, one read per tournament', () => {
    assert.match(functionBody(code, 'followedTournamentTeams'), /getPublicTournamentPageData\(list\[0\]\.orgSlug, list\[0\]\.tournamentSlug, 'scores'\)/);
  });

  it('club staff: only someone whose job opens Events, and the club’s own events — never its field bookings (ruling 1)', () => {
    const club = functionBody(code, 'clubEvents');
    assert.match(club, /if \(!ctx \|\| !opensEvents\(ctx, ctx\.org\)\) return NONE;/);
    assert.match(club, /readClubOwnEvents\(/);
    assert.doesNotMatch(code, /readCalendarEvents\(|club_schedule_slots/);
  });

  it('organizers and scorekeepers: one row per tournament day, never a row per game', () => {
    const days = functionBody(code, 'tournamentDays');
    assert.match(days, /const k = `\$\{g\.tournament_id\}\|\$\{g\.game_date\}`;/);
    assert.match(days, /key: `day:\$\{tid\}:\$\{day\}`/);
  });

  it('rows read under several picks become one row (ruling 9), not the first one alone', () => {
    assert.match(functionBody(code, 'readMySchedule'), /rows: mergeShared\(all\.rows\)/);
    assert.match(readCode('components/consumer/ScheduleClient.tsx'), /picked === ALL \|\| inGroup\(r, picked\)/);
  });

  it('a read that fails costs its own rows, never the list', () => {
    assert.match(functionBody(code, 'readMySchedule'), /quietly\(`coaching \$\{c\.orgSlug\}`/);
  });

  it('one request per window from the phone; the API refuses a window longer than five weeks', () => {
    const client = readCode('components/consumer/ScheduleClient.tsx');
    const calls = [...client.matchAll(/fetch\(([^,]+),/g)].map(m => m[1]);
    assert.equal(calls.length, 1, 'one fetch, in readWindow');
    assert.match(client, /\/api\/consumer\/schedule/);
    assert.equal(SCHEDULE_MAX_SPAN_DAYS, 35);
    assert.match(readCode('app/api/consumer/schedule/route.ts'), /addCalendarDays\(from, SCHEDULE_MAX_SPAN_DAYS - 1\) < to/);
  });

  it('the coaches’ team windows never reach a phone', () => {
    // The read keeps Today's parts apart from the schedule, so only the schedule can be sent.
    const route = readCode('app/api/consumer/schedule/route.ts');
    assert.match(route, /const \{ schedule \} = await readMySchedule\(/);
    assert.match(route, /NextResponse\.json\(schedule satisfies SchedulePayload/);
  });
});

const row = (over: Partial<ScheduleRow>): ScheduleRow => ({
  key: 'k', day: '2026-05-20', startsAt: zonedWallClockToUtc('2026-05-20', '19:30'), endsAt: null, kind: 'game', source: 'team',
  group: 'rep:1', who: 'Hawks U14', what: 'vs Cedar Valley Storm', place: 'Lions Park · Field 2', state: null,
  door: { label: 'Open team schedule', href: '/x' }, ...over,
});

describe('what a row says', () => {
  it('whose it is leads the title only with more than one thing on the list', () => {
    assert.equal(rowTitle(row({}), false), 'vs Cedar Valley Storm');
    assert.equal(rowTitle(row({}), true), 'Hawks U14 vs Cedar Valley Storm');
    assert.equal(rowTitle(row({ kind: 'practice', what: 'Practice' }), true), 'Hawks U14 practice');
    assert.equal(rowTitle(row({ who: 'Aces U12', what: 'playoffs' }), true), 'Aces U12, playoffs');
    assert.equal(rowTitle(row({ kind: 'club', who: null, what: 'Awards night' }), true), 'Awards night');
  });

  it('the time column: the clock as formatTime writes it, "All day", or "To be set"', () => {
    assert.equal(rowTime(row({})), '7:30 p.m.');
    assert.equal(rowTime(row({ allDay: true })), 'All day');
    assert.equal(rowTime(row({ startsAt: null })), 'To be set');
  });

  it('the day band says today in words', () => {
    assert.equal(dayBand('2026-05-20', '2026-05-20'), 'Today · Wed, May 20');
    assert.equal(dayBand('2026-05-22', '2026-05-20'), 'Fri, May 22');
  });

  it('attendance as marked: the row counts once anyone has an answer, and the sheet says it in full (3F ask 1 = A)', () => {
    const a = { in: 9, out: 3, maybe: 0, total: 14 };
    const none = { in: 0, out: 0, maybe: 0, total: 14 };
    // Nobody answered: the row says nothing (no "Not marked" on every row, nor on a game weeks gone)…
    assert.equal(attendanceCount(none), undefined);
    assert.equal(attendanceCount(null), undefined, 'a row with no count (a coach who does not mark attendance)');
    // …one answer is enough to count, even when nobody is in…
    assert.equal(attendanceCount({ in: 0, out: 1, maybe: 0, total: 14 }), '0 of 14 in');
    assert.equal(attendanceCount(a), '9 of 14 in');
    // …and the sheet keeps the word "not marked" for everyone not yet answered.
    assert.equal(attendanceLine(none), '0 in, 0 out, 14 not marked');
    assert.equal(attendanceLine(a), '9 in, 3 out, 2 not marked');
  });

  it('the state: a result with its score, live with its score, cancelled, moved and postponed in words', () => {
    assert.equal(rowStateWords(row({ result: { outcome: 'win', mine: 4, theirs: 2 } })), 'Win 4–2');
    assert.equal(rowStateWords(row({ state: 'live', score: { mine: 4, theirs: 2 } })), 'Live 4–2');
    assert.equal(rowStateWords(row({ state: 'live', score: { mine: null, theirs: null } })), 'Live');
    assert.equal(rowStateWords(row({ state: 'cancelled' })), 'Cancelled');
    assert.equal(rowStateWords(row({ state: 'postponed' })), 'Postponed');
    assert.equal(rowStateWords(row({})), null);
  });

  it('a tournament day: its games and where', () => {
    assert.equal(tournamentDayLine({ games: 14, finished: 0, nextStart: null, venues: ['Lions Park'] }), '14 games at Lions Park');
    assert.equal(tournamentDayLine({ games: 1, finished: 0, nextStart: null, venues: [] }), '1 game');
    assert.equal(tournamentDayLine({ games: 9, finished: 0, nextStart: null, venues: ['Lions Park', 'Kiwanis Field'] }), '9 games at Lions Park and 1 other place');
  });

  it('day order; all day first; a time to be set last; and the picks’ counts', () => {
    const rows = [
      row({ key: 'c', startsAt: null }),
      row({ key: 'b' }),
      row({ key: 'a', allDay: true }),
      row({ key: 'z', day: '2026-05-19', group: 'follow:2' }),
    ];
    assert.deepEqual(sortRows(rows).map(r => r.key), ['z', 'a', 'b', 'c']);
    assert.deepEqual([...groupCounts(rows)], [['rep:1', 3], ['follow:2', 1]]);
  });

  it('four weeks at a time, either way (ruling 4)', () => {
    assert.deepEqual(laterWindow('2026-06-16'), { from: '2026-06-17', to: '2026-07-14' });
    assert.deepEqual(earlierWindow('2026-05-20'), { from: '2026-04-22', to: '2026-05-19' });
  });

  it('Today’s "Next" keeps what is still ahead: live, not over, never cancelled or finished', () => {
    const now = Date.parse(zonedWallClockToUtc('2026-05-20', '18:00')!);
    assert.equal(rowAhead(row({}), now, '2026-05-20'), true);
    assert.equal(rowAhead(row({ state: 'cancelled' }), now, '2026-05-20'), false);
    assert.equal(rowAhead(row({ state: 'postponed' }), now, '2026-05-20'), false, 'a postponed slot is not happening');
    assert.equal(rowAhead(row({ result: { outcome: 'loss', mine: 1, theirs: 2 } }), now, '2026-05-20'), false);
    assert.equal(rowAhead(row({ startsAt: zonedWallClockToUtc('2026-05-20', '10:00') }), now, '2026-05-20'), false);
    assert.equal(rowAhead(row({ state: 'live', startsAt: zonedWallClockToUtc('2026-05-20', '10:00') }), now, '2026-05-20'), true);
  });

  it('Today’s "Next" is the first of these rows: a live game first, then by when, eight at most (ruling 7)', () => {
    const now = Date.parse(zonedWallClockToUtc('2026-05-20', '18:00')!);
    const rows = [
      row({ key: 'late', startsAt: zonedWallClockToUtc('2026-05-21', '19:00') }),
      row({ key: 'soon' }),
      row({ key: 'over', startsAt: zonedWallClockToUtc('2026-05-20', '10:00') }),
      row({ key: 'live', state: 'live', startsAt: zonedWallClockToUtc('2026-05-20', '17:00') }),
      ...Array.from({ length: 10 }, (_, i) => row({ key: `more${i}`, day: '2026-05-22', startsAt: zonedWallClockToUtc('2026-05-22', `1${i}:00`) })),
    ];
    const next = nextRows(rows, now, '2026-05-20', 8).map(r => r.key);
    assert.deepEqual(next.slice(0, 3), ['live', 'soon', 'late']);
    assert.equal(next.length, 8);
    assert.ok(!next.includes('over'));
  });

  it('one row per thing: a club event on two teams and the club names both teams and shows under each pick (ruling 9)', () => {
    const photo = { key: 'club:e1:2026-05-22', kind: 'club' as const, what: 'Team photo day', allDay: false };
    const merged = mergeShared([
      row({ ...photo, group: 'rep:u14', who: 'Hawks U14', door: { label: 'Open team schedule', href: '/u14' } }),
      row({ key: 'ev:1', group: 'rep:u11', who: 'Hawks U11' }),
      row({ ...photo, group: 'rep:u11', who: 'Hawks U11', door: { label: 'Open team schedule', href: '/u11' } }),
      row({ ...photo, group: 'club:org', who: null, door: { label: 'Open event', href: '/admin' } }),
    ]);
    assert.equal(merged.length, 2, 'Everything shows the photo day once');
    const one = merged.find(r => r.key === photo.key)!;
    assert.equal(rowTitle(one, true), 'Hawks U14 and Hawks U11, Team photo day');
    assert.equal(rowTitle(one, false), 'Team photo day', 'narrowed to one team, the title is the event alone');
    assert.equal(one.door.href, '/u14', 'the first row read keeps its door');
    for (const g of ['rep:u14', 'rep:u11', 'club:org']) assert.ok(inGroup(one, g), g);
    // The one accepted cost: the picks add up to more than Everything.
    assert.deepEqual([...groupCounts(merged)].sort(), [['club:org', 1], ['rep:u11', 2], ['rep:u14', 1]]);
    // A thing read once is untouched.
    assert.equal(mergeShared([row({})])[0].also, undefined);
  });

  it('one of each, the first kept', () => {
    assert.deepEqual(uniqueBy([{ k: 'a', n: 1 }, { k: 'b', n: 2 }, { k: 'a', n: 3 }], x => x.k), [{ k: 'a', n: 1 }, { k: 'b', n: 2 }]);
  });
});

describe('the bar and the address (rulings 1 and 6)', () => {
  it('signed in: Today · Schedule · Inbox · Account; signed out: Home · Scores, then Sign in', () => {
    const nav = readCode('components/consumer/ConsumerNav.tsx');
    const tabs = nav.slice(nav.indexOf('const ALL_TABS'), nav.indexOf('] as const;', nav.indexOf('const ALL_TABS')));
    const hrefs = [...tabs.matchAll(/href: '([^']+)'/g)].map(m => m[1]).filter(h => h !== '/chat');
    assert.deepEqual(hrefs, ['/today', '/schedule', '/inbox', '/account']);
    assert.match(nav, /\{ href: '\/schedule', label: 'Schedule', icon: CalendarDays \}/);
    const out = nav.slice(nav.indexOf('const SIGNED_OUT_TABS'), nav.indexOf('] as const;', nav.indexOf('const SIGNED_OUT_TABS')));
    assert.deepEqual([...out.matchAll(/href: '([^']+)'/g)].map(m => m[1]), ['/discover', '/scores']);
  });

  it('Scores keeps its page: a row at the end of Today’s Following opens it', () => {
    assert.match(readCode('components/consumer/TodayClient.tsx'), /<Link href="\/scores" className=\{styles\.row\}/);
  });

  it('the old /schedule shortcut is retired, and the address is the app’s own everywhere it is listed', () => {
    assert.doesNotMatch(readCode('next.config.ts'), /source: '\/schedule'/);
    assert.match(readCode('lib/reserved-slugs.ts'), /'schedule'/);
    assert.match(readCode('lib/consumer-routes.ts'), /'\/today', '\/schedule', '\/inbox'/);
    assert.match(readCode('lib/login-destination.ts'), /new Set\(\['\/today', '\/schedule', '\/inbox'\]\)/);
    assert.match(readCode('public/sw.js'), /'\/schedule',/);
  });
});

describe('an empty list says which days and points at the nearest thing (owner 2026-12-18)', () => {
  it('the nearest day per pick and for Everything: the last before, the first after; called off or put off is not something on', () => {
    const rows = [
      row({ key: 'a', day: '2026-12-13', group: 'follow:1' }),
      row({ key: 'b', day: '2026-11-20', group: 'follow:1' }),
      row({ key: 'c', day: '2026-12-16', group: 'rep:2', also: ['club:9'], state: 'cancelled' }),
      row({ key: 'd', day: '2026-12-10', group: 'rep:2', also: ['club:9'] }),
    ];
    assert.deepEqual(nearestDays(rows, 'last'), { [NEAREST_ALL]: '2026-12-13', 'follow:1': '2026-12-13', 'rep:2': '2026-12-10', 'club:9': '2026-12-10' });
    assert.deepEqual(nearestDays(rows, 'first'), { [NEAREST_ALL]: '2026-11-20', 'follow:1': '2026-11-20', 'rep:2': '2026-12-10', 'club:9': '2026-12-10' });
    assert.equal(SCHEDULE_NEAR_DAYS, 365);
  });

  it('the words: the days it read, then the next thing, or nothing ahead and when the last was', () => {
    const base = { from: '2026-12-18', to: '2027-01-14', today: '2026-12-18' };
    assert.deepEqual(emptyWords({ ...base, gamesOnly: true, known: false }),
      { title: 'No games from Fri, Dec 18 to Thu, Jan 14, 2027.', pointer: null });
    assert.deepEqual(emptyWords({ ...base, gamesOnly: true, known: true, before: '2026-12-13', after: null }),
      { title: 'No games from Fri, Dec 18 to Thu, Jan 14, 2027.', pointer: 'Nothing ahead. The last was Sun, Dec 13.' });
    assert.equal(emptyWords({ ...base, gamesOnly: false, known: true, before: '2026-12-13', after: '2027-01-23' }).pointer, 'The next is Sat, Jan 23, 2027.');
    assert.equal(emptyWords({ ...base, gamesOnly: false, known: true }).title, 'Nothing from Fri, Dec 18 to Thu, Jan 14, 2027.');
    assert.equal(emptyWords({ ...base, gamesOnly: false, known: true }).pointer, 'Nothing ahead.');
    assert.equal(nearDay('2026-12-13', '2026-12-18'), 'Sun, Dec 13');
  });

  it('one read, only while the list is empty; a way that leads nowhere is not offered once it is known', () => {
    const client = readCode('components/consumer/ScheduleClient.tsx');
    assert.match(client, /const needNear = !!data && !empty && rows\.length === 0 && !nearKnown;/);
    assert.match(client, /const showLater = !\(emptyLine && nearKnown && !after\);/);
    assert.match(client, /const showEarlier = !\(emptyLine && nearKnown && !before\);/);
    // The nearest read is answered before the list's five-week cap, through the same per-hat read.
    const route = readCode('app/api/consumer/schedule/route.ts');
    assert.ok(route.indexOf("get('near') === '1'") < route.indexOf('SCHEDULE_MAX_SPAN_DAYS - 1'));
    assert.match(functionBody(readCode('lib/my-schedule.ts'), 'readScheduleNearest'), /readMySchedule\(user, contexts, x, \{ roleGate, lean: true \}\)/);
  });
});

/**
 * Session 3F (four fixes from the Session 3 walk, 2026-12-18; asks 1 and 2 = A, and a coach's own results shown). The count's
 * three states are in "what a row says" above.
 */
describe('Session 3F: the coach row, one row per game, Show earlier', () => {
  const css = readCode('app/[orgSlug]/coaches/coaches.module.css');
  // The phone order's one block: from the main wrapper dissolving to the corner chevron.
  const phoneBlock = css.slice(css.indexOf('.rowListMain { display: contents; }'), css.indexOf('.rowListChevron[data-phone] { display: grid; }'));

  it('on a phone the count shares line two, at its right, and the portal schedule keeps its own place for it', () => {
    assert.ok(phoneBlock.length > 0, 'the phone order block is found');
    assert.match(phoneBlock, /\.rowListCount \{ order: 6; margin-left: auto; \}/);
    // Past the line break (order 3), so the name keeps line one's width.
    assert.match(phoneBlock, /\.rowListRow::after \{ content: ''; order: 3;/);
    assert.match(phoneBlock, /\.rowListRow \.lineupFrontPrimary \{ order: 7;/);
    // The coach portal schedule's row is unchanged: the count beside the date, the caption on its own line.
    assert.match(css, /\.schedRow \.rowListCount \{ order: 4; margin-left: auto; \}/);
    assert.match(css, /\.schedRow \.rowListCaption \{ flex: 0 0 100%; \}/);
  });

  const mine = (over: Partial<ScheduleRow> = {}) => row({
    key: 'ev:e1', group: 'rep:aaa', who: '15U AAA', what: 'at Milton Mustangs 15U', game: 'g1:away',
    attendance: { in: 0, out: 0, maybe: 0, total: 14 }, door: { label: 'Open team schedule', href: '/team' }, ...over,
  });
  const followed = (over: Partial<ScheduleRow> = {}) => row({
    key: 'fg:g1:t9', source: 'followed', group: 'follow:t9', who: 'UAT Rep Club 15U AAA', what: 'at Milton Mustangs 15U',
    game: 'g1:away', result: { outcome: 'win', mine: 3, theirs: 2 }, door: { label: 'Open game', href: '/game' }, ...over,
  });

  it('a tournament game the coach coaches and follows is ONE row: theirs, under both picks', () => {
    // Whichever is read first, the coach's row is the one kept.
    for (const order of [[mine(), followed()], [followed(), mine()]]) {
      const merged = mergeShared(order);
      assert.equal(merged.length, 1, 'Everything lists the game once');
      const one = merged[0];
      assert.equal(one.key, 'ev:e1', 'the coach’s row (Today’s lead-card doors are keyed by it)');
      assert.equal(one.door.href, '/team', 'the team schedule’s door');
      assert.equal(rowTitle(one, true), '15U AAA at Milton Mustangs 15U', 'their team’s name, no second name joined on');
      assert.ok(one.attendance, 'attendance stays');
      assert.ok(inGroup(one, 'rep:aaa') && inGroup(one, 'follow:t9'), 'shown under the team’s pick and the followed pick');
      assert.deepEqual([...groupCounts(merged)].sort(), [['follow:t9', 1], ['rep:aaa', 1]]);
    }
  });

  it('the joined row shows the coach’s saved result; the followed copy fills it only while theirs says nothing', () => {
    const own = mergeShared([mine({ result: { outcome: 'win', mine: 3, theirs: 2 } }), followed()])[0];
    assert.equal(rowStateWords(own), 'Win 3–2');
    // Not yet brought up to date: the public game's result shows rather than nothing.
    assert.equal(rowStateWords(mergeShared([mine(), followed()])[0]), 'Win 3–2');
    // Live in public: the joined row is live with its score (Today's live-first stays).
    const live = mergeShared([mine(), followed({ result: null, state: 'live', score: { mine: 1, theirs: 0 } })])[0];
    assert.equal(rowStateWords(live), 'Live 1–0');
    // The coach's own word wins: a cancelled game stays cancelled.
    assert.equal(mergeShared([mine({ state: 'cancelled' }), followed()])[0].state, 'cancelled');
  });

  it('two rows when the coach does NOT coach the followed side, or does not coach the game at all', () => {
    // Following the opponent in the coach's own game: the other side is another game key.
    assert.equal(mergeShared([mine(), followed({ key: 'fg:g1:t3', group: 'follow:t3', game: 'g1:home' })]).length, 2);
    // A followed game the coach has no part in.
    assert.equal(mergeShared([mine(), followed({ key: 'fg:g2:t9', game: 'g2:away' })]).length, 2);
    // A coach's ordinary game (not a tournament copy) never joins anything.
    assert.equal(mergeShared([mine({ game: undefined }), followed()]).length, 2);
  });

  it('two windows read the two copies apart: the screen joins them by the same rule, and joining twice changes nothing', () => {
    // The followed copy's day is the tournament's, the coach's is the club's zone: at a window's edge they can come apart.
    const earlier = mergeShared([followed()]);
    const later = mergeShared([mine()]);
    const both = mergeShared([...later, ...earlier]);
    assert.equal(both.length, 1);
    assert.equal(both[0].key, 'ev:e1');
    assert.deepEqual(mergeShared(both), both, 'already one row: joining again leaves it as it is');
    // The coach's row read again at a window's edge (a fresh copy, read first) keeps the followed pick the older one held.
    const again = mergeShared([mine(), ...both]);
    assert.equal(again.length, 1);
    assert.ok(inGroup(again[0], 'follow:t9'), 'still under the followed pick');
    const client = readCode('components/consumer/ScheduleClient.tsx');
    assert.match(client, /rows: mergeShared\(\[\.\.\.next\.rows, \.\.\.d\.rows\]\)/);
  });

  it('each copy is tagged with its game and side where it is read; a followed away game reads "at"', () => {
    const code = readCode('lib/my-schedule.ts');
    const team = functionBody(code, 'repTeam');
    assert.match(team, /game: e\.sourceTournamentGameId && \(e\.homeAway === 'home' \|\| e\.homeAway === 'away'\) \? `\$\{e\.sourceTournamentGameId\}:\$\{e\.homeAway\}`/);
    // A club coach's own finished games show their saved result; a running score with no result says nothing.
    assert.match(team, /result: e\.status === 'cancelled' \? null : savedResult\(e\.result, e\.teamScore, e\.opponentScore\)/);
    assert.match(code, /const savedResult = [^\n]*\n\s*outcome && mine != null && theirs != null \? \{ outcome, mine, theirs \} : null;/);
    assert.match(functionBody(code, 'freeCoach'), /game: `\$\{g\.id\}:\$\{g\.homeAway\}`/);
    const follow = functionBody(code, 'followedTournamentTeams');
    assert.match(follow, /const side = g\.homeTeamId === f\.teamId \? 'home' : 'away';/);
    assert.match(follow, /what: opponent \? opponentPhrase\(opponent, side\)/);
    assert.match(follow, /game: `\$\{g\.id\}:\$\{side\}`/);
  });

  it('Show earlier keeps the row on screen where it was (ask 2 = A)', () => {
    // The anchor: the first row or band still on screen, even one partly scrolled past.
    assert.equal(firstInView([{ top: -400, bottom: -340 }, { top: -340, bottom: -20 }, { top: -20, bottom: 40 }, { top: 40, bottom: 100 }]), 2);
    assert.equal(firstInView([{ top: 10, bottom: 70 }]), 0);
    assert.equal(firstInView([{ top: -90, bottom: -30 }]), -1);
    const client = readCode('components/consumer/ScheduleClient.tsx');
    // Noted after the earlier days are read and before they merge; put back before paint.
    const more = client.slice(client.indexOf('const more = useCallback'));
    assert.ok(more.indexOf('anchor.current = readAnchor(pageRef.current);') > 0);
    assert.ok(more.indexOf('anchor.current = readAnchor(pageRef.current);') < more.indexOf('setData(d => d && {'));
    assert.match(client, /useLayoutEffect\(\(\) => \{\s*const a = anchor\.current;/);
    // Instantly: the site scrolls smoothly by default (globals.css), and a glide back would be a visible jump.
    assert.match(client, /window\.scrollBy\(\{ top: shift, behavior: 'instant' \}\)/);
    // The browser's own anchoring stays out, so only one thing moves the page.
    assert.match(readCode('components/consumer/ScheduleClient.module.css'), /\.ground \{[^}]*overflow-anchor: none;/);
  });
});
