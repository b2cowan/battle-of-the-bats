import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader } from './_billing-test-loader.ts';
import { between, functionBody, readCode, readSource } from './_source-code.ts';
import { isGameLive, isGameOverUnscored, NO_SCORE_YET, publicGameStatus, selectTeamGames } from '../../lib/game-status.ts';
import { followStatusText, rollupFollowFeedByTournament } from '../../lib/home-following.ts';
import { nextRows, rowAhead, rowStateWords, type ScheduleRow } from '../../lib/my-schedule-view.ts';
import { INBOX_FEED_EMPTY } from '../../lib/notification-view.ts';
import { consumerBarAt, consumerBarBack } from '../../lib/consumer-page-bar.ts';
import { SCORE_ALERTS_HREF, scoreAlertsLine } from '../../lib/score-alerts-row.ts';
import { addCalendarDays, formatWeekdayDate, tournamentToday, zonedWallClockToUtc } from '../../lib/timezone.ts';
import type { Game } from '../../lib/types.ts';
import type { FollowFeedEntry } from '../../lib/follow-feed.ts';
import type { ConsumerHomePayload } from '../../lib/home-following.ts';
import type { TodayEvent, TodayPayload } from '../../lib/today.ts';

/**
 * One app C3, Session C3-C: Today and Following tell the truth (owner rulings 3, 4, 5 and 8 of 2026-12-23; ruling 4 amended
 * 2026-12-24 for everyone; the words "No score yet" ruled 2026-12-24).
 */
const DAY = '2026-05-20';
const at = (day: string, time: string) => new Date(zonedWallClockToUtc(day, time)!);
const game = (over: Partial<Game> = {}): Game => ({
  id: 'g1', tournamentId: 't', divisionId: 'd', homeTeamId: 'a', awayTeamId: 'b', date: DAY, time: '11:00', location: 'Bronte Park',
  status: 'scheduled', homeScore: null, awayScore: null, isPlayoff: false, ...over,
} as Game);

describe('a game over with no score: one rule', () => {
  it('live, then over: never both, never neither, at the end of its live window', () => {
    for (const time of ['10:59', '11:00', '12:30', '12:59', '13:00', '18:00']) {
      const now = at(DAY, time);
      const live = isGameLive(game(), 90, now);
      const over = isGameOverUnscored(game(), now);
      assert.equal(live && over, false, `${time}: both`);
      assert.equal(live || over, time !== '10:59', `${time}: neither`);
    }
    assert.equal(isGameOverUnscored(game({ durationMinutes: 45 }), at(DAY, '12:15')), true, 'by its own length');
  });

  it('never a scored, cancelled or forfeited game; one with no time is over once its day is', () => {
    const later = at(DAY, '18:00');
    assert.equal(isGameOverUnscored(game({ homeScore: 0, awayScore: 0 }), later), false, 'an entered 0–0 is a score');
    assert.equal(isGameOverUnscored(game({ status: 'cancelled' }), later), false);
    assert.equal(isGameOverUnscored(game({ status: 'forfeit' }), later), false);
    assert.equal(isGameOverUnscored(game({ time: '' }), at(DAY, '23:59')), false);
    assert.equal(isGameOverUnscored(game({ time: '' }), at('2026-05-21', '00:00')), true);
  });

  it('the public pages\' own states are untouched (they still call it upcoming)', () => {
    assert.equal(publicGameStatus(game(), 90, true, at(DAY, '18:00')), 'upcoming');
  });

  it('the follow card: after a live or a coming game, before an older result, and gone once a later game has a result', () => {
    const now = at(DAY, '18:00');
    const won = game({ id: 'won', date: '2026-05-19', status: 'completed', homeScore: 4, awayScore: 2 });
    assert.equal(selectTeamGames([won, game()], 'a', DAY, now).unscored?.id, 'g1');
    const later = game({ id: 'later', time: '15:00', status: 'completed', homeScore: 1, awayScore: 0 });
    const s = selectTeamGames([game(), later], 'a', DAY, now);
    assert.equal(s.unscored, null);
    assert.equal(s.lastResult?.id, 'later');
  });
});

const row = (over: Partial<ScheduleRow> = {}): ScheduleRow => ({
  key: 'k', day: DAY, startsAt: zonedWallClockToUtc(DAY, '19:30'), endsAt: null, kind: 'game', source: 'followed', group: 'follow:a',
  who: 'Milton Mustangs 15U', what: 'vs Oakville', place: null, state: null, door: { label: 'Open game', href: '/x' }, ...over,
});

describe('the same words on the four screens', () => {
  const entry = (over: Partial<FollowFeedEntry> = {}): FollowFeedEntry => ({
    teamId: 'a', teamName: 'Milton Mustangs 15U', orgSlug: 'o', tournamentSlug: 't', tournamentName: 'Invitational', href: '/x',
    group: 'unscored', opponentName: 'Oakville', myScore: null, oppScore: null, isFinal: false, noScore: true,
    dateLabel: 'Today', timeLabel: '11:00 a.m.', location: null, ...over,
  });

  it('Following and Discover (the follow card), with the game\'s day and time', () => {
    assert.deepEqual(followStatusText(entry()), { text: 'Today · No score yet', live: false });
  });

  it('it stays with what is on for its day, then goes to Past, still saying so', () => {
    assert.equal(rollupFollowFeedByTournament([entry()]).current.length, 1);
    const old = rollupFollowFeedByTournament([entry({ group: 'recent', dateLabel: 'May 20' })]);
    assert.equal(old.current.length, 0);
    assert.equal(old.past[0].status.text, 'May 20 · No score yet');
    assert.match(readCode('lib/follow-feed.ts'), /group: unscored\.date === today \? 'unscored' : 'recent'/);
  });

  it('Schedule', () => assert.equal(rowStateWords(row({ state: 'noScore' })), NO_SCORE_YET));

  it('Today and Scores say the one constant, from the one rule', () => {
    assert.match(readCode('components/consumer/TodayClient.tsx'), /\{e\.noScore && <span className=\{styles\.rowState\}>\{NO_SCORE_YET\}<\/span>\}/);
    assert.match(readCode('components/consumer/ScoresClient.tsx'), /row\.state === 'noScore' \? \{ text: \[row\.timeLabel, NO_SCORE_YET\]/);
    assert.match(readCode('lib/scores-feed.ts'), /const noScore = isGameOverUnscored\(g, now\);/);
    for (const file of ['lib/my-schedule-view.ts', 'lib/home-following.ts', 'components/consumer/TodayClient.tsx', 'components/consumer/ScoresClient.tsx']) {
      assert.doesNotMatch(readCode(file), /No score yet|Score not in yet/, `${file} reads the constant`);
    }
  });
});

describe('Today\'s "Next": the past game keeps its place, never the lead', () => {
  const now = at(DAY, '18:00').getTime();
  const past = row({ key: 'past', state: 'noScore', startsAt: zonedWallClockToUtc(DAY, '11:00') });

  it('it is not "still ahead", so it does not stop the look further on', () => {
    assert.equal(rowAhead(past, now, DAY), false);
  });

  it('after the next game (or every live one), before the later ones', () => {
    const later = row({ key: 'later', day: '2026-05-21', startsAt: zonedWallClockToUtc('2026-05-21', '09:00') });
    assert.deepEqual(nextRows([past, later, row({ key: 'soon' })], now, DAY, 8).map(r => r.key), ['soon', 'past', 'later']);
    assert.deepEqual(nextRows([past, row({ key: 'soon' }), row({ key: 'live', state: 'live' })], now, DAY, 8).map(r => r.key), ['live', 'past', 'soon']);
    assert.deepEqual(nextRows([past], now, DAY, 8).map(r => r.key), ['past'], 'alone when nothing is ahead');
  });

  it('it takes one place at most from what is ahead, and goes when its day ends', () => {
    const ahead = Array.from({ length: 10 }, (_, i) => row({ key: `a${i}`, day: '2026-05-22', startsAt: zonedWallClockToUtc('2026-05-22', `1${i}:00`) }));
    const many = Array.from({ length: 5 }, (_, i) => ({ ...past, key: `p${i}` }));
    const keys = nextRows([...many, ...ahead], now, DAY, 8).map(r => r.key);
    assert.equal(keys.length, 8);
    assert.equal(keys.filter(k => k.startsWith('p')).length, 1);
    assert.deepEqual(nextRows([past], now, '2026-05-21', 8), []);
  });
});

// ── The server read, with the outside world stubbed ─────────────────────────────────────────────────────────────────────────
type Read = { schedule: { rows: ScheduleRow[]; groups: unknown[] }; missed: { events: boolean; work: boolean }; locked: string | null };
type ScheduleModule = {
  readMySchedule: (u: unknown, c: unknown[], w: { from: string; to: string }, opts?: { once?: unknown }) => Promise<Read>;
  readNextBeyond: (u: unknown, c: unknown[], today: string, reached: number, nowMs: number, opts?: { once?: unknown }) => Promise<{ found: { row: ScheduleRow } | null; missed: boolean }>;
  sharedOnce: () => unknown;
};
function follower(games: Game[], opts: { throws?: boolean | 'two-step' } = {}) {
  let reads = 0;
  const load = billingTestLoader({
    '@/lib/supabase-admin': { supabaseAdmin: {} },
    '@/lib/fan-follows': {
      getFollowedTeamsForUser: async () => [{ teamId: 'a', teamName: 'Mustangs', orgSlug: 'o', tournamentSlug: 't' }],
      getFollowedRepTeamsForUser: async () => [],
    },
    '@/lib/public-tournament-data': {
      getPublicTournamentPageData: async () => {
        reads++;
        if (opts.throws === 'two-step') throw new (gate.TwoStepRequiredError)('set_up', null);
        if (opts.throws) throw new Error('down');
        return { tournament: { name: 'Invitational' }, organization: {}, teams: [{ id: 'a', name: 'Mustangs' }, { id: 'b', name: 'Oakville' }], games };
      },
    },
    ...Object.fromEntries(['api-auth', 'db', 'member-access', 'scorekeeper-scope', 'rep-tournament-game-mirror', 'family-availability-coach',
      'club-events-server', 'house-league-coach', 'basic-coach-teams', 'basic-coach-schedule', 'coach-team-page', 'platform-auth',
      'server-organizations', 'public-club-access', 'public-team-schedule'].map(m => [`@/lib/${m}`, {}])),
  });
  const gate = load('lib/two-step-gate.ts') as { TwoStepRequiredError: new (need: string, next: string | null) => Error };
  return { mod: load('lib/my-schedule.ts') as ScheduleModule, reads: () => reads };
}
const user = { id: 'u', email: 'fan@example.com' };

describe('the read behind it', () => {
  const today = tournamentToday();
  const nowMs = Date.now();

  it('a followed game over with no score is on the list with its state', async () => {
    const yesterday = addCalendarDays(today, -1);
    const { mod } = follower([game({ date: yesterday })]);
    const read = await mod.readMySchedule(user, [], { from: yesterday, to: today });
    assert.deepEqual(read.schedule.rows.map(r => r.state), ['noScore']);
    assert.deepEqual(read.missed, { events: false, work: false });
  });

  it('a read that fails says so, and is not "nothing"', async () => {
    const error = console.error;
    console.error = () => {};
    try {
      const { mod } = follower([], { throws: true });
      const read = await mod.readMySchedule(user, [], { from: today, to: today });
      assert.deepEqual([read.schedule.rows.length, read.missed], [0, { events: true, work: false }]);
      assert.deepEqual(await mod.readNextBeyond(user, [], today, 9, nowMs), { found: null, missed: true });
    } finally { console.error = error; }
  });

  it('a club waiting for the two-step sign-in it requires is locked, not failed (trying again would never help)', async () => {
    const { mod } = follower([], { throws: 'two-step' });
    const read = await mod.readMySchedule(user, [], { from: today, to: today });
    assert.deepEqual([read.missed, read.locked], [{ events: false, work: false }, 'set_up']);
  });

  it('the reads under it throw when they fail, so an error is never taken for "nothing"', () => {
    const code = readCode('lib/my-schedule.ts');
    assert.match(code, /getPublicTournamentPageData\(list\[0\]\.orgSlug, list\[0\]\.tournamentSlug, 'scores', \{ strict: true \}\)/);
    assert.match(code, /getActiveRepProgramYear\(a\.teamId, \{ strict: true \}\)/);
    assert.match(functionBody(code, 'followedClubTeams'), /if \(!org \|\| !team\) throw/);
    const feed = readCode('lib/public-tournament-data.ts');
    assert.match(feed, /readScoresGames\(tournament\.id, load\.strict === true\)/);
    assert.match(feed, /const STRICT_READS[\s\S]{0,400}strict: true/);
    assert.match(readCode('lib/db.ts'), /if \(error && strict\) throw error;/);
  });

  it('a failed read is asked again by whoever needs it next; a good one is not', async () => {
    const once = follower([]).mod.sharedOnce() as <T>(k: string, read: () => Promise<T>) => Promise<T>;
    let asked = 0;
    const read = async () => { asked++; if (asked === 1) throw new Error('down'); return 'ok'; };
    await assert.rejects(once('k', read));
    assert.deepEqual([await once('k', read), await once('k', read), asked], ['ok', 'ok', 2]);
  });

  it('looks further in steps, stops at the first that holds an event, and shows that one', async () => {
    const soon = game({ id: 'soon', date: addCalendarDays(today, 16) });
    const after = game({ id: 'after', date: addCalendarDays(today, 17) });
    const near = follower([after, soon]);
    assert.equal((await near.mod.readNextBeyond(user, [], today, 9, nowMs)).found?.row.key, 'fg:soon:a');
    assert.equal(near.reads(), 1, 'four weeks is enough');
    const far = follower([game({ id: 'far', date: addCalendarDays(today, 200) })]);
    assert.equal((await far.mod.readNextBeyond(user, [], today, 9, nowMs)).found?.row.key, 'fg:far:a');
    assert.equal(far.reads(), 2, 'four weeks, then the rest of the year');
    const none = follower([game({ date: addCalendarDays(today, -30) }), game({ id: 'off', date: addCalendarDays(today, 40), status: 'cancelled' })]);
    assert.deepEqual(await none.mod.readNextBeyond(user, [], today, 9, nowMs), { found: null, missed: false });
  });

  it('what is followed is read once for the week and the look past it, however far', async () => {
    const { mod, reads } = follower([game({ id: 'far', date: addCalendarDays(today, 200) })]);
    const once = mod.sharedOnce();
    await mod.readMySchedule(user, [], { from: today, to: addCalendarDays(today, 8) }, { once });
    assert.equal((await mod.readNextBeyond(user, [], today, 9, nowMs, { once })).found?.row.key, 'fg:far:a');
    assert.equal(reads(), 1);
    assert.match(readCode('lib/today.ts'), /readNextBeyond\(user, contexts, today, NEXT_DAYS \+ 1, nowMs, \{ roleGate, once \}\)/);
  });

  it('Today asks for it only when the week holds nothing to come, and never for a person with no schedule', () => {
    assert.match(readCode('lib/today.ts'), /const look = week\.schedule\.groups\.length > 0 && !week\.schedule\.rows\.some\(r => rowAhead\(r, nowMs, today\)\);/);
  });
});

// ── The screen ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const load = billingTestLoader({ 'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }) } });
const TodayClient = (load('components/consumer/TodayClient.tsx') as { default: ComponentType<{ initial: TodayPayload }> }).default;
const today = tournamentToday();
const HOME: ConsumerHomePayload = {
  signedIn: true, pendingInvites: [], coachInvites: [], campInvites: [], workspaces: [], lapsed: [], hiddenWorkspaces: [],
  followCount: 0, following: { current: [], past: [] }, organizations: [], waitingWorkspace: null,
};
const place = (kind: string, title: string) => ({ id: kind, kind, title, orgSlug: 'o', orgId: 'o', destination: '/o', badgeLabel: 'Coach', subtitle: '' });
const followed = { key: 'o/t', orgSlug: 'o', tournamentSlug: 't', tournamentName: 'Invitational', href: '/o/t', teamNames: ['Mustangs'], status: { text: 'May 1', live: false }, group: 'upcoming' };
/** Who is looking. A parent follows a club's team, which shows in none of Home's sections. */
const PEOPLE: Record<string, { home: Partial<ConsumerHomePayload>; hasSchedule: boolean }> = {
  'a fan': { home: { followCount: 1, following: { current: [followed], past: [] } as unknown as ConsumerHomePayload['following'] }, hasSchedule: true },
  'a parent': { home: {}, hasSchedule: true },
  'a coach': { home: { workspaces: [place('coaches_premium', 'Hawks U14')] as unknown as ConsumerHomePayload['workspaces'] }, hasSchedule: true },
  'a club admin': { home: { workspaces: [place('organization', 'Milton')] as unknown as ConsumerHomePayload['workspaces'] }, hasSchedule: true },
};
const event = (over: Partial<TodayEvent> = {}): TodayEvent => ({
  key: 'e', kind: 'followed', date: today, startsAt: zonedWallClockToUtc(today, '23:00'), title: 'vs Oakville', who: 'Mustangs', place: null, href: '/x', actions: [], ...over,
});
const show = (who: { home: Partial<ConsumerHomePayload>; hasSchedule: boolean }, over: Partial<TodayPayload> = {}) =>
  renderToStaticMarkup(createElement(TodayClient, {
    initial: { home: { ...HOME, ...who.home }, hasSchedule: who.hasSchedule, needs: [], next: [], missed: { needs: false, next: false }, twoStepHref: null, ...over },
  }));
const headings = (html: string) => [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map(m => m[1]);
const scheduleLinks = (html: string) => (html.match(/href="\/schedule"/g) ?? []).length;

describe('no empty section on Today, for anyone (ruling 4, amended 2026-12-24)', () => {
  for (const [name, who] of Object.entries(PEOPLE)) {
    describe(name, () => {
      it('something needs them: Needs you, at the top', () => {
        const html = show(who, { needs: [{ key: 'n', title: 'Build lineup', place: 'Hawks U14', href: '/l' }], next: [event()] });
        assert.equal(headings(html)[0], 'Needs you');
        assert.match(html, /Build lineup/);
      });

      it('nothing needs them: no heading and no line', () => {
        const html = show(who, { next: [event()] });
        assert.doesNotMatch(html, /Needs you|Nothing needs you/);
        assert.equal(headings(html)[0], 'Next up');
      });

      it('nothing this week, something later: that event, with its weekday and date', () => {
        const day = addCalendarDays(today, 16);
        const html = show(who, { next: [event({ date: day, startsAt: zonedWallClockToUtc(day, '10:00') })] });
        assert.ok(html.includes(`${formatWeekdayDate(day)}, 10:00 a.m.`), html);
        assert.doesNotMatch(html, /Nothing coming up/);
      });

      it('a game with a day and no time yet still shows its day', () => {
        const day = addCalendarDays(today, 40);
        assert.ok(show(who, { next: [event({ date: day, startsAt: null })] }).includes(formatWeekdayDate(day)));
      });

      it('a club waiting for two-step sign-in: one line and its door, never "Nothing coming up" or "didn’t load"', () => {
        const html = show(who, { twoStepHref: '/auth/two-step?next=%2Ftoday' });
        assert.match(html, /asks for two-step sign-in before it shows here\. <a href="\/auth\/two-step\?next=%2Ftoday"/);
        assert.doesNotMatch(html, /Nothing coming up|didn’t load|Follow a team, tournament or club/);
      });

      it('nothing ahead at all: one line beside the Schedule link, and no heading over it', () => {
        const html = show(who);
        assert.match(html, /<p[^>]*>Nothing coming up<\/p><a href="\/schedule"/);
        assert.ok(!headings(html).includes('Next up'));
        assert.doesNotMatch(html, /Nothing on this week|No more games|Follow a team, tournament or club/);
      });

      it('part of it did not load: it says so, and never "Nothing coming up"', () => {
        const html = show(who, { missed: { needs: false, next: true } });
        assert.match(html, /Some of Today didn’t load\. <button type="button"[^>]*>Try again<\/button>/);
        assert.doesNotMatch(html, /Nothing coming up/);
        assert.match(show(who, { missed: { needs: true, next: false } }), /Some of Today didn’t load/);
        assert.doesNotMatch(show(who), /didn’t load/);
      });
    });
  }

  it('today\'s game with no score and nothing ahead: the line, then its row, never the lead card', () => {
    const html = show(PEOPLE['a fan'], { next: [event({ startsAt: zonedWallClockToUtc(today, '00:01'), noScore: true })] });
    assert.match(html, /Nothing coming up/);
    assert.match(html, /No score yet/);
    assert.doesNotMatch(html, /<article/);
    assert.equal(scheduleLinks(html), 1);
  });

  it('an invitation counts as something that needs them', () => {
    const html = show({ home: { campInvites: [{ staffId: 's', orgName: 'Milton', campName: 'March camp', sessions: ['Week 1'], firstDay: null, lastDay: null }] }, hasSchedule: false });
    assert.equal(headings(html)[0], 'Needs you');
  });

  it('"Following" stands only over something followed; the Scores row stays for everyone', () => {
    assert.ok(headings(show(PEOPLE['a fan'])).includes('Following'));
    for (const who of ['a parent', 'a coach', 'a club admin']) assert.ok(!headings(show(PEOPLE[who])).includes('Following'), who);
    for (const who of Object.values(PEOPLE)) assert.match(show(who), /href="\/scores"/);
  });

  it('a new account: one sentence, one door, then the Scores row, with no headings (ruling 3)', () => {
    const html = show({ home: {}, hasSchedule: false });
    assert.deepEqual(headings(html), []);
    const order = ['Follow a team, tournament or club and its games show up here.', 'Find a team to follow', 'href="/scores"', 'Want to run your own?'].map(w => html.indexOf(w));
    assert.ok(order.every((n, i) => n > (order[i - 1] ?? -1)), String(order));
    assert.doesNotMatch(html, /Nothing here yet|Nothing coming up/);
    assert.match(html, /<a href="\/start"[^>]*data-store-hidden=""/, 'the start line is not in the store app');
  });
});

describe('an empty screen: one sentence and one door', () => {
  /** The empty block's sentences (its title is not one) and its doors. */
  const parts = (block: string) => ({
    sentences: (block.match(/<p /g) ?? []).length - (block.match(/className=\{styles\.emptyTitle\}/g) ?? []).length,
    doors: (block.match(/<FindTeamButton|<Link|<button|<a /g) ?? []).length,
  });
  const blocks: Record<string, string> = {
    Today: between(readCode('components/consumer/TodayClient.tsx'), 'aria-label="Get started"', '</section>'),
    Schedule: between(readCode('components/consumer/ScheduleClient.tsx'), '{empty && (', '</div>'),
    Scores: between(readCode('components/consumer/ScoresClient.tsx'), '<div className={styles.nudge}>', '</div>'),
    Following: between(readCode('components/consumer/FollowingList.tsx'), "{view === 'empty' ? (", '</div>'),
  };
  for (const [screen, block] of Object.entries(blocks)) {
    it(screen, () => {
      assert.deepEqual(parts(block), { sentences: 1, doors: 1 });
      assert.match(block, /<FindTeamButton \/>/, 'the shared door');
    });
  }

  it('Inbox: one sentence under its headline (nothing to do there, so no door)', () => {
    assert.ok(INBOX_FEED_EMPTY.description);
    assert.equal(INBOX_FEED_EMPTY.note, undefined);
    assert.match(readCode('components/consumer/InboxClient.tsx'), /emptyCopy=\{INBOX_FEED_EMPTY\}/);
  });

  it('the count can fail (a second door, a second sentence)', () => {
    assert.deepEqual(parts('<p className={styles.emptyTitle}>a</p><p className={styles.q}>b</p><p className={styles.q}>c</p><FindTeamButton /><Link href="/x">'), { sentences: 2, doors: 2 });
  });
});

describe('All following: the Score alerts row (ruling 8)', () => {
  const on = { gameAlerts: true, eventNews: true, paused: false, noneSend: false };
  it('says what is on, in one plain line', () => {
    assert.equal(scoreAlertsLine(true, on), 'Game alerts and event news are on');
    assert.equal(scoreAlertsLine(true, { ...on, eventNews: false }), 'Game alerts are on, event news is off');
    assert.equal(scoreAlertsLine(true, { ...on, gameAlerts: false }), 'Event news is on, game alerts are off');
    assert.equal(scoreAlertsLine(true, { ...on, gameAlerts: false, eventNews: false }), 'Game alerts and event news are off');
  });

  it('never says on when nothing would be sent, or when it does not know', () => {
    assert.equal(scoreAlertsLine(true, { ...on, paused: true }), 'All notifications are paused');
    assert.equal(scoreAlertsLine(true, { ...on, noneSend: true }), 'The events you follow don’t send phone alerts');
    assert.doesNotMatch(scoreAlertsLine(true, null), /\b(on|off)\b/);
    assert.match(scoreAlertsLine(false, null), /^Sign in/);
  });

  it('opens Notification settings on its card, and the arrow comes back to All following', () => {
    const url = new URL(SCORE_ALERTS_HREF, 'https://x.test');
    const bar = consumerBarAt(url.pathname, true)!;
    assert.deepEqual(consumerBarBack(bar, url.searchParams.get('back'), url.pathname, true), { href: '/following', label: 'All following' });
    assert.match(readSource('app/(consumer)/account/notifications/AccountNotificationsClient.tsx'), /id="fan"/);
    const list = readCode('components/consumer/FollowingList.tsx');
    assert.match(list, /\{teamFollowCount > 0 && \(view === 'list' \|\| view === 'unavailable'\) && \(\s*<Link href=\{SCORE_ALERTS_HREF\}/);
    assert.doesNotMatch(list, /Score alerts are managed in/);
  });
});
