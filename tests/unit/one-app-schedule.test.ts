import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { scheduleReach } from '../../lib/today-reach.ts';
import {
  attendanceCount, attendanceLine, groupCounts, rowAhead, rowStateWords, rowTime, rowTitle,
  inGroup, mergeShared, nextRows, sortRows, tournamentDayLine, uniqueBy, type ScheduleRow,
  pageCut, SCHEDULE_PAGE_ROWS, SCHEDULE_PAGE_SPANS,
  firstInView,
} from '../../lib/my-schedule-view.ts';
import { stackedDay } from '../../lib/calendar-recipe.ts';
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
    assert.match(club, /publicClubRefusal\(org, 'teams'\) \? null : await once\(`club team schedule \$\{f\.repTeamId\}`, \(\) => getPublicTeamSchedule\(\{ org, team \}\)\)/);
    assert.match(club, /what: scheduleRowTitle\(e, 'Event'\)/, 'the title the public page gives the row');
  });

  it('a followed tournament team: the tournament’s public games, one read per tournament', () => {
    assert.match(functionBody(code, 'followedTournamentTeams'), /getPublicTournamentPageData\(list\[0\]\.orgSlug, list\[0\].tournamentSlug, 'scores', \{ strict: true \}\)/);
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
    // A pick is read for itself (twenty at a time, owner 2026-12-18): the page keeps a row under any pick it belongs to.
    // …and the windows' rows are joined BEFORE the pick narrows them, so a coach's copy and its followed copy of one game read
    // in two windows are still one row under the followed pick (/review 2026-12-18).
    const page = functionBody(code, 'readSchedulePage');
    assert.match(page, /read = mergeShared\(\[\.\.\.read, \.\.\.schedule\.rows\]\);\s*(\/\/[^\n]*\n\s*)*rows = read\.filter\(r => !p\.group \|\| inGroup\(r, p\.group\)\);/);
  });

  it('a read that fails costs its own rows, never the list', () => {
    assert.match(functionBody(code, 'readMySchedule'), /part\(`coaching \$\{c\.orgSlug\}`/);
  });

  it('one request per page from the phone; the API reads only a known direction from a real day', () => {
    const client = readCode('components/consumer/ScheduleClient.tsx');
    const calls = [...client.matchAll(/fetch\(([^,]+),/g)].map(m => m[1]);
    assert.equal(calls.length, 1, 'one fetch, in readSchedule');
    assert.match(client, /\/api\/consumer\/schedule/);
    const route = readCode('app/api/consumer/schedule/route.ts');
    assert.match(route, /\(dir !== 'after' && dir !== 'before'\) \|\| !day \|\| !isCalendarDate\(day\)/);
    // A page starts within three years of today (a year at the calendar's ends breaks the date arithmetic), and a day with no
    // direction is refused; the pill's own Everything id reads as no group (/review 2026-12-18).
    assert.match(route, /const REACH_DAYS = 3 \* 366;/);
    assert.match(route, /if \(day !== null && dir === null\) return refuse\(\);/);
    assert.match(route, /const group = asked === PICK_ALL \? null : asked;/);
  });

  it('the coaches’ team windows never reach a phone', () => {
    // The read keeps Today's parts apart from the schedule, so only the schedule can be sent: the route asks the page reads
    // alone, and each page takes the schedule out of the read and nothing else.
    const route = readCode('app/api/consumer/schedule/route.ts');
    assert.doesNotMatch(route, /readMySchedule/);
    assert.match(route, /NextResponse\.json\(page satisfies SchedulePage/);
    assert.match(route, /NextResponse\.json\(first satisfies SchedulePayload/);
    assert.match(functionBody(code, 'readSchedulePage'), /const \{ schedule \} = await readMySchedule\(/);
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

  it('the date on the row: the weekday over the day number, "Today" in its place on today', () => {
    assert.deepEqual(stackedDay('2026-05-20', '2026-05-20'), { weekday: 'Today', day: 20, today: true });
    assert.deepEqual(stackedDay('2026-05-22', '2026-05-20'), { weekday: 'Fri', day: 22, today: false });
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

  it('Scores keeps its page: a row on Today opens it', () => {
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

describe('twenty at a time, not four weeks (owner 2026-12-18, replacing ruling 4)', () => {
  const day = (d: string, key: string) => row({ key, day: d });
  const run = (days: string[]) => days.map((d, i) => day(d, `k${String(i).padStart(2, '0')}`));

  it('a page is twenty rows and the rest of the last one’s day, and says there is more past it', () => {
    assert.equal(SCHEDULE_PAGE_ROWS, 20);
    // Twenty-two rows: the 20th falls on the 10th, which has two more; one row lies past it.
    const days = [...Array.from({ length: 19 }, (_, i) => `2026-12-${String(i % 9 + 1).padStart(2, '0')}`), '2026-12-10', '2026-12-10', '2026-12-10', '2026-12-11'];
    const cut = pageCut(run(days), 'after', 20);
    assert.ok(cut);
    assert.equal(cut.edge, '2026-12-10');
    assert.equal(cut.rows.length, 22, 'the whole of the last day');
    assert.equal(cut.more, true);
  });

  it('it cannot tell yet while the page is short, or everything past twenty falls on the cut day', () => {
    assert.equal(pageCut(run(Array(20).fill('2026-12-01')), 'after', 20), null, 'twenty, nothing past');
    assert.equal(pageCut(run([...Array(19).fill('2026-12-01'), '2026-12-02', '2026-12-02']), 'after', 20), null, 'past twenty is still the cut day');
  });

  it('going earlier: the last twenty and the rest of the first one’s day', () => {
    const days = ['2026-11-01', '2026-11-02', '2026-11-02', ...Array(19).fill('2026-11-20')];
    const cut = pageCut(run(days), 'before', 20);
    assert.ok(cut);
    assert.equal(cut.edge, '2026-11-02');
    assert.equal(cut.rows.length, 21);
  });

  it('the read widens only while the page is short: four weeks, four months, a year', () => {
    assert.deepEqual([...SCHEDULE_PAGE_SPANS], [28, 120, 365]);
    const page = functionBody(code2(), 'readSchedulePage');
    assert.match(page, /for \(const span of SCHEDULE_PAGE_SPANS\)/);
    assert.match(page, /if \(cut\) return/);
    // What Schedule opens with: the page from today and the page before it, side by side, so Show earlier is known up front.
    assert.match(functionBody(code2(), 'readScheduleFirst'), /Promise\.all\(\[\s*readSchedulePage\(user, contexts, \{ dir: 'before'/);
  });

  it('a way is offered only toward something; nothing ahead is no button and no line', () => {
    const client = readCode('components/consumer/ScheduleClient.tsx');
    assert.match(client, /const canEarlier = held \|\| !!data\?\.moreBefore;/);
    assert.match(client, /const canLater = !!data\?\.moreAfter;/);
    assert.match(client, /\{canLater && \(/);
    assert.doesNotMatch(client, /Nothing ahead/);
    // A tap on Show earlier while the held page is still on its way is kept and shown when it lands; a failure clears only its
    // own way's line; the pick already shown is not read again (/review 2026-12-18).
    assert.match(client, /if \(busy\.earlier\) revealWhenRead\.current = true;/);
    assert.match(client, /setMoreFailed\(f => \(f === way \? null : f\)\);/);
    assert.match(client, /if \(id === \(data\?\.pick \?\? pick\)\) return;/);
  });
});

/** Owner 2026-12-19: month headings with the date on each row, on both Schedule lists. */
describe('the date on the row', () => {
  const css = readCode('app/[orgSlug]/coaches/coaches.module.css');
  const client = readCode('components/consumer/ScheduleClient.tsx');
  const views = readCode('components/coaches/ScheduleCalendarViews.tsx');

  it('the family list is headed by month, and a second row on a day does not say its date again', () => {
    assert.match(client, /<CoachRowBand key=\{`band:\$\{month\}`\}>\{monthWords\(month\)\}<\/CoachRowBand>/);
    assert.match(client, /sameDay=\{i > 0 && rows\[i - 1\]\.day === r\.day\}/);
    // The row itself is the app's one dated row since C3-B, shared with Scores.
    assert.match(client, /<DatedRow/);
    assert.match(readCode('components/consumer/DatedRow.tsx'), /everyWidth: true/);
  });

  it('Show earlier anchors on a row, never on a month heading that stays pinned', () => {
    assert.match(client, /querySelectorAll\('li\[data-row-list-row\]'\)/);
  });

  it('the portal list takes the stacked date on a phone only, and never on a day-scoped row', () => {
    assert.match(views, /return day && !dayKey \? \{ \.\.\.stackedDay\(day, tournamentToday\(\)\), time, sameDay \} : undefined;/);
    assert.match(css, /\.rowListDate, \.rowListTime \{ display: none; \}/);
    assert.match(css, /\.rowListRow\[data-dated='all'\] > \.rowListDate \{ display: block; \}/);
  });

  it('the portal schedule’s own row spacing does not push the dated row’s words off their column', () => {
    const spacing = css.indexOf('.scheduleScroller .rowListRow:has(.rowCaption) {');
    assert.ok(spacing > 0);
    assert.ok(css.indexOf('.scheduleScroller .rowListRow[data-dated] { column-gap: 0; row-gap: 0.125rem; }') > spacing, 'after the rule it ties with');
  });

  it('the place reads as one item: the field follows the park with a comma, never a second dot on the line', () => {
    assert.match(code2(), /\.filter\(Boolean\)\.join\(', '\) \|\| null/);
  });
});

function code2() { return readCode('lib/my-schedule.ts'); }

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
    assert.match(client, /rows: mergeShared\(\[\.\.\.page\.rows, \.\.\.x\.rows\]\)/);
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
    // Noted after a page is read and before it merges, and before a held earlier page is shown; put back before paint.
    const fetched = client.slice(client.indexOf('const fetchPage = useCallback'));
    assert.ok(fetched.indexOf('anchor.current = readAnchor(pageRef.current);') > 0);
    assert.ok(fetched.indexOf('anchor.current = readAnchor(pageRef.current);') < fetched.indexOf('setData(x => x && {'));
    const more = client.slice(client.indexOf('const more = useCallback'));
    assert.ok(more.indexOf('anchor.current = readAnchor(pageRef.current);') < more.indexOf('setData(shown);'));
    assert.match(client, /useLayoutEffect\(\(\) => \{\s*const a = anchor\.current;/);
    // Instantly: the site scrolls smoothly by default (globals.css), and a glide back would be a visible jump.
    assert.match(client, /window\.scrollBy\(\{ top: shift, behavior: 'instant' \}\)/);
    // The browser's own anchoring stays out, so only one thing moves the page.
    assert.match(readCode('components/consumer/ScheduleClient.module.css'), /\.ground \{[^}]*overflow-anchor: none;/);
  });
});
