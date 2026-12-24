/**
 * ════════════════════════════════════════════════════════════════════
 * THE CLUB'S OWN CLOCK ON THE SIGNED-IN HOUSE-LEAGUE COACH PAGE AND ITS LEFTOVERS (Club time zone plan, Stage 2, sub-stage 2C-2).
 *
 * 2C-2 moves the coach's team page (its schedule, its scores, the "families were told" line), the practice and tryout-contact
 * rules it shares, the status page's photo answers, the whole photo From picker (its line, its month grouping, its "already
 * played" cut-off, its default pick and the day a photo is filed under) and the news desk's win picture onto the club's zone.
 * Every caller that names no zone reads exactly what it read before: Toronto. This file proves the two halves:
 *   (a) a read that names no zone reads the same as one that names Toronto;
 *   (b) at an instant where Toronto and a club in another zone disagree on the day or the hour, the zone chosen wins.
 * The instants are pinned so the two zones disagree: 2027-01-16 06:30Z is Sat 1:30 a.m. in Toronto (−5) and Fri 11:30 p.m. in
 * Vancouver (−7 all year on this machine's tz data; club-time-zone-stage2b.test.ts asserts that first).
 * The photo filing rule (`resolveFrom`) is proved as behaviour through the test loader with a fake database; the other
 * server-only readers' zone is pinned in their source, and each guard below names the call, not just the word "timeZone".
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it, mock, afterEach } from 'node:test';
import { billingTestLoader } from './_billing-test-loader.ts';
import { functionBody, readCode, readSource } from './_source-code.ts';
import { SCORE_WORDS as W, coachScoreView, type GameScoreRecord } from '../../lib/league-coach-scores.ts';
import { COACH_TOLD_WORDS, coachToldWords, faceOfTold, teamChange, type ToldPractice } from '../../lib/league-practice-tell.ts';
import { repeatsWords } from '../../lib/league-practice-time.ts';
import { tryoutContactUnsetLine } from '../../lib/tryout-contact-rules.ts';
import { fromLine, type PhotoFromOption } from '../../lib/club-photo-words.ts';
import type { LeaguePractice } from '../../lib/types.ts';

const TORONTO = 'America/Toronto';
const VANCOUVER = 'America/Vancouver';
/** Sat 16 Jan 1:30 a.m. Toronto; Fri 15 Jan 11:30 p.m. Vancouver. */
const GAME_AT = '2027-01-16T06:30:00Z';

describe('2C-2: the coach\'s Scores section reads the club\'s clock (league-coach-scores)', () => {
  const game = { status: 'completed' as const, scheduledAt: GAME_AT, homeScore: 5, awayScore: 4 };
  const names = { home: 'Twins', away: 'Royals' };
  /** Entered 06:40Z, read at 09:00Z: Toronto's Saturday both times; Vancouver's Friday night, then Saturday 2:00 a.m. */
  const record: GameScoreRecord = {
    gameId: 'g1', enteredSide: 'coach', enteredBy: 'u1', enteredByName: 'Alex', enteredAt: '2027-01-16T06:40:00Z',
    reportedBy: null, reportedAt: null, reportNote: null, checkedByName: null, checkedAt: null, correctedByName: null, correctedAt: null,
  };
  const nowMs = Date.parse('2027-01-16T09:00:00Z');
  const home = { userId: 'u1', home: true };
  const away = { userId: 'u2', home: false };

  it('the "today" flag: same day in Toronto (time only), a different day in Vancouver (date and time)', () => {
    const toronto = coachScoreView(game, record, home, names, nowMs, TORONTO).line;
    const vancouver = coachScoreView(game, record, home, names, nowMs, VANCOUVER).line;
    assert.equal(toronto, 'Entered by you at 1:40 a.m.');
    assert.equal(vancouver, 'Entered by you, Jan 15 at 11:40 p.m.');
    assert.notEqual(toronto, vancouver);
    assert.equal(coachScoreView(game, record, home, names, nowMs).line, toronto, 'no zone = Toronto');
  });
  it('the away coach reads the same day and time on the club\'s clock', () => {
    const toronto = coachScoreView(game, record, away, names, nowMs, TORONTO).line;
    const vancouver = coachScoreView(game, record, away, names, nowMs, VANCOUVER).line;
    assert.equal(toronto, 'Entered by Twins’ coach at 1:40 a.m.');
    assert.equal(vancouver, 'Entered by Twins’ coach, Jan 15 at 11:40 p.m.');
    assert.equal(coachScoreView(game, record, away, names, nowMs).line, toronto);
  });
  it('the score windows\' headings say the game\'s day and clock on the club\'s clock', () => {
    assert.equal(W.winSub('Twins', 'Royals', GAME_AT), W.winSub('Twins', 'Royals', GAME_AT, TORONTO));
    assert.equal(W.winSub('Twins', 'Royals', GAME_AT, TORONTO), 'Twins vs Royals · Sat, Jan 16 · 1:30 a.m.');
    assert.equal(W.winSub('Twins', 'Royals', GAME_AT, VANCOUVER), 'Twins vs Royals · Fri, Jan 15 · 11:30 p.m.');
    assert.equal(W.repSub('Twins', 5, 'Royals', 4, GAME_AT), W.repSub('Twins', 5, 'Royals', 4, GAME_AT, TORONTO));
    assert.equal(W.repSub('Twins', 5, 'Royals', 4, GAME_AT, TORONTO), 'Twins 5, Royals 4 · Sat, Jan 16');
    assert.equal(W.repSub('Twins', 5, 'Royals', 4, GAME_AT, VANCOUVER), 'Twins 5, Royals 4 · Fri, Jan 15');
  });
});

describe('2C-2: the "families were told" line and the practice faces read the club\'s clock (league-practice-tell)', () => {
  it('the day families were told is the club\'s day of the send', () => {
    const told = { kind: 'told', at: GAME_AT } as const;
    assert.equal(coachToldWords(told), coachToldWords(told, TORONTO));
    assert.equal(coachToldWords(told, TORONTO), 'Families were told these practice times on Sat, Jan 16.');
    assert.equal(coachToldWords(told, VANCOUVER), 'Families were told these practice times on Fri, Jan 15.');
    const changed = { kind: 'changed', at: GAME_AT } as const;
    assert.match(coachToldWords(changed, VANCOUVER), /different times on Fri, Jan 15\./);
    assert.match(coachToldWords({ ...changed, emptied: true }, VANCOUVER), /practice times on Fri, Jan 15\. Those practices/);
    assert.equal(COACH_TOLD_WORDS.told(GAME_AT), COACH_TOLD_WORDS.told(GAME_AT, TORONTO));
  });
  it('a practice\'s face (day, weekday, clocks) is the club\'s', () => {
    const start = Date.parse(GAME_AT), end = Date.parse('2027-01-16T07:30:00Z');
    const toronto = faceOfTold(start, end, 'l:Park', TORONTO);
    const vancouver = faceOfTold(start, end, 'l:Park', VANCOUVER);
    assert.deepEqual(faceOfTold(start, end, 'l:Park'), toronto, 'no zone = Toronto');
    assert.deepEqual([toronto.day, toronto.weekday, toronto.startClock, toronto.endClock], ['2027-01-16', 6, '01:30', '02:30']);
    assert.deepEqual([vancouver.day, vancouver.weekday, vancouver.startClock, vancouver.endClock], ['2027-01-15', 5, '23:30', '00:30']);
  });
  it('the change compare pairs practices by the CLUB\'s week (Sunday night in Vancouver is already Monday in Toronto)', () => {
    const typed = (s: string, e: string): ToldPractice => ({ s, e, v: null, f: null, l: 'Park' });
    // Told: Mon 18 Jan 1:30 a.m. in Toronto, Sun 17 Jan 11:30 p.m. in Vancouver. Now: Thu 14 Jan at 23:00Z in both.
    const told = [typed('2027-01-18T06:30:00Z', '2027-01-18T07:30:00Z')];
    const now = [typed('2027-01-14T23:00:00Z', '2027-01-15T00:00:00Z')];
    const checkedAt = Date.parse('2027-01-10T12:00:00Z');
    const toronto = teamChange('t', told, now, checkedAt, TORONTO);
    const vancouver = teamChange('t', told, now, checkedAt, VANCOUVER);
    assert.deepEqual(teamChange('t', told, now, checkedAt), toronto, 'no zone = Toronto');
    // Toronto: two weeks, so a cancelled practice and a new one. Vancouver: one week, so one practice that moved.
    assert.deepEqual([toronto.rows.map(r => r.kind), toronto.added.length], [['cancelled'], 1]);
    assert.deepEqual([vancouver.rows.map(r => r.kind), vancouver.added.length], [['moved'], 0]);
  });
});

describe('2C-2: a practice\'s "Repeats" run is the club\'s weekday (league-practice-time)', () => {
  const base = {
    seasonId: 's', divisionId: 'd', teamId: 't', endsAt: null, location: null, notes: null, status: 'scheduled' as const,
    createdAt: '', updatedAt: '', orgVenueId: null, orgVenueFacilityId: null, clubScheduleSlotId: null, recurrenceGroupId: 'g',
  };
  // Saturdays 1:30 a.m. in Toronto, Friday 11:30 p.m. in Vancouver: Jan 16, 23 and 30.
  const series = [0, 1, 2].map(i => ({ ...base, id: `h${i}`, scheduledAt: new Date(Date.UTC(2027, 0, 16 + i * 7, 6, 30)).toISOString() })) as LeaguePractice[];
  it('names the club\'s weekday and last day', () => {
    assert.equal(repeatsWords(series[1], series), repeatsWords(series[1], series, TORONTO));
    assert.equal(repeatsWords(series[1], series, TORONTO), 'Every Saturday to Jan 30');
    assert.equal(repeatsWords(series[1], series, VANCOUVER), 'Every Friday to Jan 29');
  });
});

describe('2C-2: the tryout contact line\'s "this year" rule is the club\'s (tryout-contact-rules)', () => {
  // The club put its own address back on Dec 31 at 20:00Z (3 p.m. Toronto, noon Vancouver); read at 06:00Z on New Year's Day UTC:
  // Toronto is already in 2027, Vancouver is still on Dec 31 2026.
  const resetAt = '2026-12-31T20:00:00Z', now = '2027-01-01T06:00:00Z';
  it('carries the year in Toronto (the reset was last year) and not in Vancouver (still this year)', () => {
    const toronto = tryoutContactUnsetLine('info@lynx.ca', resetAt, now, true, TORONTO);
    const vancouver = tryoutContactUnsetLine('info@lynx.ca', resetAt, now, true, VANCOUVER);
    assert.match(toronto, /back on Dec 31, 2026\./);
    assert.match(vancouver, /back on Dec 31\. /);
    assert.equal(tryoutContactUnsetLine('info@lynx.ca', resetAt, now), toronto, 'no zone = Toronto');
  });
});

describe('2C-2: the photo From picker\'s line is the club\'s (club-photo-words.fromLine, read through PhotoFrom)', () => {
  const option: PhotoFromOption = { value: 'game:g1', kind: 'game', label: 'Game', opponent: 'Royals', on: '2027-01-16', endOn: null, at: GAME_AT };
  it('a game\'s day and clock', () => {
    assert.equal(fromLine(option), fromLine(option, TORONTO));
    assert.equal(fromLine(option, TORONTO), 'Sat, Jan 16, 1:30 a.m.');
    assert.equal(fromLine(option, VANCOUVER), 'Fri, Jan 15, 11:30 p.m.');
  });
});

describe('2C-2: every coach-page caller passes the club\'s zone (a converted file\'s own optional zone is invisible to the check)', () => {
  const COACH_DIR = 'app/[orgSlug]/league/[seasonSlug]/team/[teamId]';

  it('the coach read carries the club\'s zone on the team card and hands it to every day and clock it reads', () => {
    const code = readCode('lib/house-league-coach.ts');
    assert.ok(code.includes("organizations(slug, name, time_zone)"), 'the team read selects the club\'s zone');
    assert.ok(code.includes('timeZone: orgTimeZone({ timeZone: org.time_zone }),'), 'the card names it');
    assert.ok(code.includes("{ fromDay: orgDayKey(now.toISOString(), card.timeZone) }"), 'club events from the club\'s today');
    for (const call of ['readTeamPractices(card.orgId, teamId, now, card.timeZone)',
      'readTeamGames(card.orgId, team.season_id, team.division_id, teamId, now, card.timeZone)',
      'readTeamScores(card.orgId, team.division_id!, teamId, userId, now, view === \'open\', card.timeZone)']) {
      assert.ok(code.includes(call), call);
    }
    assert.ok(code.includes("coachScoreView(game, records.get(r.id) ?? null, { userId, home }, names, nowMs, timeZone)"));
    assert.ok(code.includes("const from = Date.parse(zonedWallClockToUtc(orgDayKey(now.toISOString(), timeZone), '00:00', timeZone) ?? now.toISOString());"));
    const practices = functionBody(code, 'readTeamPractices');
    assert.ok(practices.includes('const today = orgDayKey(now.toISOString(), timeZone);'));
    assert.ok(practices.includes("zonedWallClockToUtc(today, '00:00', timeZone)"));
    // The coach's calendar feed and the family feed read real instants (UTC), so they take no zone here.
    assert.doesNotMatch(functionBody(code, 'readCoachFeedEvents'), /orgDayKey|timeZone/);
  });
  it('the page passes the zone to the schedule and the scores, and says "stays until" on the club\'s day', () => {
    const page = readCode(`${COACH_DIR}/page.tsx`);
    assert.ok(page.includes('toldLine={page.practiceTold} timeZone={team.timeZone} />'), 'the schedule');
    assert.ok(page.includes('teamId={team.teamId} timeZone={team.timeZone} />'), 'the scores');
    assert.ok(page.includes('formatStoredDate(page.openUntil, { withYear: false, timeZone: team.timeZone })'));
  });
  it('the schedule reads one zone for its today, its rows, its club events and its told line', () => {
    const code = readCode(`${COACH_DIR}/CoachSchedule.tsx`);
    for (const call of ['const today = orgDayKey(new Date().toISOString(), timeZone);', 'clubEventDayRows(e, timeZone)',
      'coachToldWords(toldLine, timeZone)', 'export const clockAt = (iso: string, timeZone?: string) => formatTime(utcToZonedInputs(iso, timeZone).time);',
      "formatInOrgZone(iso, { weekday: 'short' }, undefined, timeZone)",
      "formatInOrgZone(iso, { month: 'short', day: 'numeric' }, undefined, timeZone)",
      'orgDayKey(iso, timeZone) === today', 'clockAt(g.startsAt, timeZone)', 'clockAt(movedFrom, timeZone)', 'orgDayKey(movedFrom, timeZone)',
      'utcToZonedInputs(p.startsAt, timeZone)', 'utcToZonedInputs(p.endsAt, timeZone)']) {
      assert.ok(code.includes(call), call);
    }
    assert.match(code, /\n\s*timeZone: string;\n\}\) \{/, 'the page must pass the zone (a required prop)');
    // Every row component and every When is handed the zone.
    assert.equal((code.match(/<When [^>]*timeZone=\{timeZone\}/g) ?? []).length, 3, 'the game, club event and practice rows');
    for (const row of ['<GameRow key={g.id} game={g} today={today} timeZone={timeZone} />', '<PracticeRow key={p.id} practice={p} today={today} timeZone={timeZone} />',
      '<ClubEventRow key={`ce-${d.event.id}-${d.day}`} row={d} today={today} timeZone={timeZone} />']) {
      assert.ok(code.includes(row), row);
    }
  });
  it('the scores island and its two windows read the zone the page passed (never the provider, so server and client agree)', () => {
    const scores = readCode(`${COACH_DIR}/CoachScores.tsx`);
    assert.ok(scores.includes('const today = orgDayKey(new Date().toISOString(), timeZone);'));
    assert.ok(scores.includes('<When iso={r.startsAt} today={today} timeZone={timeZone} />'));
    assert.ok(scores.includes('clockAt(r.startsAt, timeZone)'));
    assert.ok(scores.includes('onClose: () => setOpen(null), timeZone };'), 'both windows get it');
    const windows = readCode(`${COACH_DIR}/CoachScoreWindows.tsx`);
    assert.ok(windows.includes('W.winSub(row.homeName, row.awayName, row.startsAt, timeZone)'));
    assert.ok(windows.includes('row.awayScore ?? 0, row.startsAt, timeZone)'));
    assert.equal((windows.match(/onSaved, timeZone \}/g) ?? []).length, 2, 'both windows take the zone');
  });
  it('the Tryouts tab\'s questions row reads the club\'s clock from the provider (a client row inside the club layout)', () => {
    const card = readCode('components/rep-teams/TryoutQuestionsCard.tsx');
    assert.ok(card.includes('const timeZone = useOrgTimeZone();'));
    assert.ok(card.includes('tryoutContactUnsetLine(v.clubAddress, v.resetAt, undefined, v.canChange, timeZone)'));
    assert.ok(card.includes('}, [timeZone]);'), 'the callback re-reads when the zone does');
  });
});

describe('2C-2: the photo From picker moves whole (line, grouping, cut-off, default pick and the filed day)', () => {
  it('the server list: today, each game\'s day and the pick are the club\'s', () => {
    const code = readCode('lib/club-photos-coach.ts');
    const options = functionBody(code, 'photoFromOptions');
    assert.ok(options.includes('const today = tournamentToday(undefined, timeZone);'));
    assert.ok(options.includes('const on = orgDayKey(g.starts_at, timeZone);'));
    assert.match(options, /opened\?: \{ game\?: string; trip\?: string \},\s*timeZone\?: string,\s*\): Promise/, 'the zone is the last, optional parameter');
    // The default pick ("today's game", "the latest in the past 7 days") reads the same today and the same per-game day.
    assert.ok(options.includes('const weekAgo = addCalendarDays(today, -7);'));
    assert.ok(options.includes('recentGames.find(o => o.on === today)'));
  });
  it('the filing: resolveFrom reads the same today and the same day as the list, so the stored day is the day the picker showed', () => {
    const resolve = functionBody(readCode('lib/club-photos-coach.ts'), 'resolveFrom');
    assert.ok(resolve.includes('const today = tournamentToday(undefined, timeZone);'));
    assert.ok(resolve.includes('orgDayKey(data.starts_at, timeZone) > today'));
    assert.ok(resolve.includes('on: orgDayKey(data.starts_at, timeZone) };'));
    assert.match(resolve, /from: string, timeZone\?: string,/);
  });
  it('both ways a photo is filed pass the club\'s zone down to resolveFrom, from the route that has the club', () => {
    const coach = readCode('lib/club-photos-coach.ts');
    assert.ok(coach.includes('input.from, input.timeZone),'), 'a coach\'s send');
    assert.ok(readCode('lib/club-photos-club.ts').includes('input.file.from, input.timeZone);'), 'the club\'s own upload');
    assert.ok(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/photos/route.ts').includes("clientKey: String(form.get('key') ?? ''), timeZone: orgTimeZone(ctx.org),"));
    const from = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/photos/from/route.ts');
    assert.ok(from.includes('photoFromOptions(ctx.org.id, teamId, programYear, { game, trip }, orgTimeZone(ctx.org))'));
    const admin = readCode('app/api/admin/photos/upload/route.ts');
    assert.ok(admin.includes('createdAt: team.programYearCreatedAt }, undefined, orgTimeZone(door.ctx.org))'), 'the club\'s From list');
    assert.match(admin, /uploadClubPhoto\(\{[\s\S]*?\n\s*timeZone: orgTimeZone\(ctx\.org\),\n\s*\}\);/, 'the club\'s upload, at the upload call');
    assert.ok(readCode('lib/club-photos-club.ts').includes('event_on: tournamentToday(undefined, input.timeZone),'), 'a photo filed with no team takes the club\'s day too');
  });
  it('the picker\'s two rows say each choice\'s day and clock on the club\'s clock (the provider\'s zone, which the club layout mounts)', () => {
    const code = readCode('components/shared/photos/PhotoFrom.tsx');
    assert.ok(code.includes('{fromLine(from.option, timeZone)}'), 'the picked row');
    assert.ok(code.includes('caption={fromLine(o, timeZone)}'), 'the list');
    assert.equal((code.match(/const timeZone = useOrgTimeZone\(\);/g) ?? []).length, 2);
    assert.doesNotMatch(code, /fromLine\([a-z.]+\)/, 'no zone-less spelling is left');
  });
});

describe('2C-2: the photo answers and the news desk\'s win picture pass the club\'s zone', () => {
  it('the status page hands its zone to the signed-up family\'s photo block, which reads the answer\'s day on it', () => {
    assert.ok(readCode('app/[orgSlug]/league/[seasonSlug]/status/[token]/page.tsx').includes('yourSignupPhotos(org.id, season.name, link.rows, orgTimeZone(org))'));
    const answers = readCode('lib/club-photo-answers.ts');
    assert.ok(answers.includes('signupPhotoAnswers(orgId, live.map(r => r.id), timeZone)'));
    assert.ok(answers.includes('on: orgDayKey(r.created_at as string, timeZone) });'));
    for (const call of ['on: orgDayKey(t.submitted_at, timeZone) });', 'orgDayKey(r.created_at, timeZone));', 'answerDay(latest, timeZone)', 'answerDay(r, timeZone)',
      'answersForPlaces(orgId, places, timeZone)', 'answersForPlaces(orgId, [place], timeZone)']) {
      assert.ok(answers.includes(call), call);
    }
    assert.equal((answers.match(/tournamentToday\(undefined, input\.timeZone\)/g) ?? []).length, 2, 'a written date is "not in the future" on the club\'s today');
    assert.ok(answers.includes('written_on ? r.written_on : orgDayKey(r.created_at, timeZone) });'), 'a written answer\'s own date is never re-zoned');
  });
  it('the Your sign-up admin callers are named and stay on Toronto until the admin stage (their calls carry no zone)', () => {
    // The consumer family sign-up page is another session's screen; the admin answers and written-No routes are Stage 4.
    assert.ok(readCode('app/(consumer)/family/signup/[registrationId]/page.tsx').includes('yourSignupPhotos(org.id, season.name, link.rows),'));
    assert.ok(readCode('app/api/admin/photos/answers/route.ts').includes('playerPhotoAnswerHistory(ctx.org.id, team.id, team.programYearId, player, records)'));
  });
  it('the news desk passes its club\'s zone to the win picture, both for a post row and for a waiting win', () => {
    const desk = readCode('lib/club-news-desk.ts');
    assert.ok(desk.includes('winPictureFacts(core, row.source_event_id, row.id, orgTimeZone(org))'));
    assert.ok(desk.includes('winPictureFacts(core, ready.eventId, null, orgTimeZone(org))'));
  });
});

describe('2C-2: a photo is filed under the club\'s day (resolveFrom, behaviour, through a fake database)', () => {
  afterEach(() => mock.timers.reset());
  const SEASON = { id: '00000000-0000-4000-8000-000000000001', createdAt: '2026-09-01T00:00:00Z' };
  const GAME_ID = '00000000-0000-4000-8000-0000000000aa';
  /** A chain that answers every filter with itself and the one game on maybeSingle (the rule's own filters are its business). */
  const fakeDb = () => {
    const chain: Record<string, unknown> = {};
    for (const m of ['from', 'select', 'eq', 'in', 'lte', 'order']) chain[m] = () => chain;
    chain.maybeSingle = async () => ({ data: { id: GAME_ID, opponent: 'Falcons', starts_at: GAME_AT, event_type: 'league_game' }, error: null });
    return chain;
  };
  const rule = () => (billingTestLoader({ './supabase-admin': { supabaseAdmin: fakeDb() } })('lib/club-photos-coach.ts') as typeof import('../../lib/club-photos-coach.ts'));
  it('at 04:30Z (Toronto 11:30 p.m. Fri, Vancouver 8:30 p.m. Fri) the 06:30Z game is tomorrow in Toronto (refused) and tonight in Vancouver (filed under Fri 15 Jan)', async () => {
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-16T04:30:00Z') });
    const { resolveFrom } = rule();
    assert.equal(await resolveFrom('org', 'team', SEASON, `game:${GAME_ID}`), null, 'no zone = Toronto: a game after midnight is not yet');
    assert.equal(await resolveFrom('org', 'team', SEASON, `game:${GAME_ID}`, TORONTO), null);
    const vancouver = await resolveFrom('org', 'team', SEASON, `game:${GAME_ID}`, VANCOUVER);
    assert.equal(vancouver?.on, '2027-01-15');
    assert.equal(vancouver?.repTeamEventId, GAME_ID);
  });
  it('"No game" is filed under the club\'s today: Sat 16 Jan in Toronto, still Fri 15 Jan in Vancouver, at 06:00Z', async () => {
    mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-16T06:00:00Z') });
    const { resolveFrom } = rule();
    assert.equal((await resolveFrom('org', 'team', SEASON, 'none'))?.on, '2027-01-16');
    assert.equal((await resolveFrom('org', 'team', SEASON, 'none', TORONTO))?.on, '2027-01-16');
    assert.equal((await resolveFrom('org', 'team', SEASON, 'none', VANCOUVER))?.on, '2027-01-15');
  });
});

describe('2C-2: no coach-page day or clock is drawn without the zone', () => {
  it('every <When> and every clockAt on the coach page names the zone', () => {
    for (const p of ['CoachSchedule.tsx', 'CoachScores.tsx', 'CoachScoreWindows.tsx']) {
      const code = readCode(`app/[orgSlug]/league/[seasonSlug]/team/[teamId]/${p}`);
      assert.doesNotMatch(code, /<When (?![^>]*timeZone=\{timeZone\})[^>]*\/>/, `${p}: a <When> without the zone`);
      assert.doesNotMatch(code, /clockAt\([^,()]+\)/, `${p}: a clockAt without the zone`);
    }
  });
});

describe('2C-2: the files are in the check', () => {
  it('the coach page and the shared helpers are registered, so a zone-less helper call in them fails the build', () => {
    const registered = JSON.parse(readSource('scripts/.org-time-zone-converted.json')) as { files: string[] };
    for (const file of [
      'app/[orgSlug]/league/[seasonSlug]/team/[teamId]/page.tsx', 'app/[orgSlug]/league/[seasonSlug]/team/[teamId]/CoachSchedule.tsx',
      'app/[orgSlug]/league/[seasonSlug]/team/[teamId]/CoachScores.tsx', 'lib/house-league-coach.ts', 'lib/league-coach-scores.ts',
      'lib/league-practice-tell.ts', 'lib/league-practice-time.ts', 'lib/club-photo-answers.ts', 'lib/tryout-contact-rules.ts',
      'lib/club-photos-coach.ts', 'components/shared/photos/PhotoFrom.tsx',
    ]) assert.ok(registered.files.includes(file), file);
    assert.deepEqual(registered.files, [...registered.files].sort(), 'the list stays sorted');
  });
});
