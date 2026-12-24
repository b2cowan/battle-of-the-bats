/**
 * Club Website Stage 6 Session 6C (owner rulings 2026-12-05, plan §7 "Stage 6 … RULED"): one shared check, 15 seconds, the
 * refreshes, the wider close (S1–S4, S7, S10).
 *
 *   · The numbers have ONE home (lib/public-score-check.ts) and are pinned here: changing one is a decision.
 *   · "Live" for a tournament page: half an hour before the day's first game to the last game's own end + the grace; S7
 *     holds the close open while a game of the day still owes its result, to two hours past the last scheduled end.
 *   · One check per tab and tournament section, however many parts subscribe; every answer reaches every part; nothing
 *     while hidden; one catch-up on return.
 *   · No public score surface keeps its own timer, opens a browser database connection or a live channel.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import {
  BEFORE_EVENT_MS, CHECK_OPENS_BEFORE_MINUTES, FOLLOWING_IDLE_MS, IDLE_MS, LIVE_MS, RESULT_WAIT_MINUTES,
  checkWindowOf, tournamentCheckMs, tournamentDaySpans,
} from '../../lib/public-score-check.ts';
import { isGameDayCheckOn, seasonCheckWindow } from '../../lib/club-game-live.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

const MIN = 60_000;
const DAY = '2026-12-05';
const at = (time: string, day = DAY) => Date.parse(zonedWallClockToUtc(day, time)!);

describe('the numbers (S2: 15 seconds live, a minute between games, every plan)', () => {
  it('are pinned: changing one is a decision, not a tidy-up', () => {
    assert.equal(LIVE_MS, 15_000);
    assert.equal(IDLE_MS, 60_000);
    assert.equal(BEFORE_EVENT_MS, 120_000);
    assert.equal(FOLLOWING_IDLE_MS, 5 * 60_000);
    assert.equal(CHECK_OPENS_BEFORE_MINUTES, 30);
    assert.equal(RESULT_WAIT_MINUTES, 120);
  });
  it('live in ONE home: nothing else defines a check interval, and the old constant is gone', () => {
    const offenders: string[] = [];
    for (const f of [...filesUnder('app', '.tsx'), ...filesUnder('app', '.ts'), ...filesUnder('components', '.tsx'), ...filesUnder('lib', '.ts')]) {
      if (f === 'lib/public-score-check.ts') continue;
      const code = readCode(f);
      if (/\b(?:LIVE_MS|IDLE_MS|BEFORE_EVENT_MS|FOLLOWING_IDLE_MS|GAME_DAY_POLL_MS)\s*=/.test(code)) offenders.push(f);
    }
    assert.deepEqual(offenders, []);
    assert.doesNotMatch(readCode('lib/hooks/useVisiblePoll.ts'), /GAME_DAY_POLL_MS|intervalMs\s*=\s*\d|intervalMs\?:/);
  });
  it('S4: no plan is looked up on the check path', () => {
    for (const f of ['lib/public-score-check.ts', 'lib/hooks/usePublicTournamentLive.ts', 'lib/public-tournament-client.ts', 'lib/hooks/useClubGamesCheck.ts']) {
      assert.doesNotMatch(readCode(f), /planId|plan-config|hasFeature|entitlement/i, f);
    }
  });
});

describe('the live rule (S2, S7)', () => {
  const span = (start: string, minutes: number, owed: boolean) => ({ startMs: at(start), scheduledEndMs: at(start) + minutes * MIN, owed });
  it('opens half an hour before the first game and closes 30 minutes after the last game\'s own end', () => {
    assert.deepEqual(checkWindowOf([span('09:00', 60, false), span('13:00', 90, false)]),
      { fromMs: at('08:30'), toMs: at('15:00') });
  });
  it('S7: a game still owed its result holds the close to two hours past the last scheduled end', () => {
    assert.deepEqual(checkWindowOf([span('09:00', 60, true), span('13:00', 90, false)]),
      { fromMs: at('08:30'), toMs: at('16:30') });
  });
  it('S7 never narrows: a window already longer than the cap keeps its own end', () => {
    // A 3-hour final: its own window (end + 30) is inside the cap anyway; the cap is measured from the scheduled end.
    const w = checkWindowOf([span('13:00', 180, true)])!;
    assert.equal(w.toMs, at('18:00'));
    assert.ok(w.toMs > at('16:30'));
  });
  it('no timed game, no window', () => {
    assert.equal(checkWindowOf([]), null);
  });
  it('a tournament game runs its OWN length; a cancelled or untimed game keeps none; a score entered is a result', () => {
    const spans = tournamentDaySpans([
      { date: DAY, time: '09:00:00', status: 'completed', durationMinutes: 50 },
      { date: DAY, time: '10:00:00', status: 'submitted', durationMinutes: null },
      { date: DAY, time: '11:00:00', status: 'scheduled', durationMinutes: 75 },
      { date: DAY, time: '12:00:00', status: 'cancelled', durationMinutes: 60 },
      { date: DAY, time: null, status: 'scheduled', durationMinutes: 60 },
      { date: '2026-12-06', time: '09:00:00', status: 'scheduled', durationMinutes: 60 },
    ], DAY);
    assert.equal(spans.length, 3);
    assert.equal(spans[0].scheduledEndMs - spans[0].startMs, 50 * MIN);
    assert.deepEqual(spans.map(s => s.owed), [false, false, true]);
    assert.equal(spans[2].scheduledEndMs - spans[2].startMs, 75 * MIN);
  });
  it('a tournament page: 15 s inside the window, a minute outside it on an event day, two minutes before the event', () => {
    const data = (games: unknown[], startDate = DAY, endDate = DAY) => ({ games, tournament: { startDate, endDate } }) as Parameters<typeof tournamentCheckMs>[0];
    const games = [{ date: DAY, time: '10:00:00', status: 'scheduled', durationMinutes: 60 }];
    assert.equal(tournamentCheckMs(data(games), DAY, at('09:29')), IDLE_MS);
    assert.equal(tournamentCheckMs(data(games), DAY, at('09:30')), LIVE_MS);
    assert.equal(tournamentCheckMs(data(games), DAY, at('11:29')), LIVE_MS);
    // Still owed its result past the ordinary close: held open to two hours past the scheduled end (S7)…
    assert.equal(tournamentCheckMs(data(games), DAY, at('12:59')), LIVE_MS);
    assert.equal(tournamentCheckMs(data(games), DAY, at('13:00')), IDLE_MS);
    // …and with its result in, the ordinary close.
    const done = [{ ...games[0], status: 'completed' }];
    assert.equal(tournamentCheckMs(data(done), DAY, at('11:31')), IDLE_MS);
    assert.equal(tournamentCheckMs(data(games, '2026-12-12', '2026-12-13'), DAY, at('10:30')), BEFORE_EVENT_MS);
    assert.equal(tournamentCheckMs(null, DAY), LIVE_MS, 'no answer yet: the first answer sets the pace');
    // Over, or no longer published: stop, whatever a page's gate said when it was drawn.
    assert.equal(tournamentCheckMs(data(games, '2026-12-01', '2026-12-04'), DAY, at('10:30')), null);
    assert.equal(tournamentCheckMs({ games, tournament: { startDate: DAY, endDate: DAY, status: 'completed' } } as Parameters<typeof tournamentCheckMs>[0], DAY, at('10:30')), null);
  });
  it('S2 "between games" is per game: a gap between the semifinals and the final is a minute, not 15 s', () => {
    const data = { tournament: { startDate: DAY, endDate: DAY }, games: [
      { date: DAY, time: '09:00:00', status: 'completed', durationMinutes: 90 },
      { date: DAY, time: '09:00:00', status: 'completed', durationMinutes: 90 },
      { date: DAY, time: '14:15:00', status: 'scheduled', durationMinutes: 90 },
    ] } as Parameters<typeof tournamentCheckMs>[0];
    assert.equal(tournamentCheckMs(data, DAY, at('10:59')), LIVE_MS, 'the semifinals\' own windows');
    assert.equal(tournamentCheckMs(data, DAY, at('11:00')), IDLE_MS);
    assert.equal(tournamentCheckMs(data, DAY, at('12:30')), IDLE_MS, 'between games');
    assert.equal(tournamentCheckMs(data, DAY, at('13:45')), LIVE_MS, 'half an hour before the final');
    // A semifinal nobody scored keeps the fast pace for two hours past its own end (S7), then lets go.
    const owed = { ...data!, games: [{ ...data!.games![0], status: 'scheduled' }, data!.games![1], data!.games![2]] };
    assert.equal(tournamentCheckMs(owed, DAY, at('12:29')), LIVE_MS);
    assert.equal(tournamentCheckMs(owed, DAY, at('12:30')), IDLE_MS);
  });
  it('S7 on the house league: a score typed in 40 minutes after the game still lands on an open page', () => {
    const row = (state: string, score: { home: number; away: number } | null) => ({
      seasonSlug: 'fall', day: DAY, key: 'k', state, startsAt: new Date(at('18:00')).toISOString(),
      endsAt: new Date(at('19:00')).toISOString(), score,
    });
    const owed = seasonCheckWindow([row('noScore', null)], 'fall', DAY)!;
    const fortyAfter = at('19:40');
    // The page is still checking at end + 40 (the old close was end + 30)…
    assert.ok(isGameDayCheckOn({ fromMs: Date.parse(owed.from), toMs: Date.parse(owed.to) }, fortyAfter));
    assert.equal(owed.to, new Date(at('21:00')).toISOString());
    // …so the check that carries the score lands; its answer brings the ordinary close back and the page stops.
    const scored = seasonCheckWindow([row('final', { home: 4, away: 2 })], 'fall', DAY)!;
    assert.equal(scored.to, new Date(at('19:30')).toISOString());
    assert.ok(!isGameDayCheckOn({ fromMs: Date.parse(scored.from), toMs: Date.parse(scored.to) }, fortyAfter));
  });
  it('the club home\'s window: every program\'s game owes its result, and tournaments use each game\'s own length', () => {
    const read = readCode('lib/club-games-read.ts');
    assert.match(read, /\.map\(r => \(\{ startsAt: r\.startsAt, endsAt: r\.endsAt, owed: r\.state !== 'final' \}\)\)/);
    assert.match(read, /tournaments\.flatMap\(t => tournamentDaySpans\(t\.games, today, zone\)\)/);
    assert.doesNotMatch(read, /zonedWallClockToUtc\(today, d\.(first|last)\)/, 'the day\'s last game no longer runs the booking length');
    assert.match(readCode('lib/hooks/useClubGamesCheck.ts'), /\(now >= toMs && seenAsOf\.current < toMs\)/, 'until an answer made after the close');
  });
});

describe('one shared check per tab (S3, 6C build 4)', () => {
  type Answer = { tournament: { startDate: string; endDate: string }; games: unknown[] };
  const saved = ['document', 'setTimeout', 'clearTimeout'].map(n => [n, Object.getOwnPropertyDescriptor(globalThis, n)] as const);
  afterEach(() => { for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete (globalThis as Record<string, unknown>)[n]; } });

  type Outcome = Answer | null | 'gone';
  function harness(answer: Outcome = { tournament: { startDate: DAY, endDate: DAY }, games: [] }) {
    let current: Outcome = answer;
    const timers = new Map<number, { cb: () => void; ms: number }>();
    let next = 1;
    const listeners = new Set<() => void>();
    const doc = { visibilityState: 'visible' as 'visible' | 'hidden',
      addEventListener: (_: string, f: () => void) => listeners.add(f), removeEventListener: (_: string, f: () => void) => listeners.delete(f) };
    Object.defineProperties(globalThis, {
      document: { configurable: true, value: doc },
      setTimeout: { configurable: true, value: (cb: () => void, ms: number) => { const id = next++; timers.set(id, { cb, ms }); return id; } },
      clearTimeout: { configurable: true, value: (id: number) => { timers.delete(id); } },
    });
    let requests = 0;
    const mod = componentLoader({
      '@/lib/public-tournament-client': { fetchPublicTournamentAnswer: async () => {
        requests++;
        return current === 'gone' ? { kind: 'gone' } : current ? { kind: 'data', data: current } : { kind: 'failed' };
      } },
      '@/lib/timezone': { tournamentToday: () => DAY },
    })('lib/hooks/usePublicTournamentLive.ts') as {
      subscribePublicTournamentCheck: (o: string, t: string, s: string, l: (d: unknown) => void, g?: () => void) => () => void;
      sharedChecks: Map<string, { lastGoodAt: number | null; failures: number; gone: boolean }>;
      backedOffMs: (base: number, failures: number) => number;
      BACKOFF_CAP_MS: number;
    };
    const fire = async () => {
      const [id, t] = [...timers.entries()][0];
      timers.delete(id);
      t.cb();
      for (let i = 0; i < 5; i++) await Promise.resolve();
    };
    const setVisible = async (v: 'visible' | 'hidden') => {
      doc.visibilityState = v;
      for (const f of [...listeners]) f();
      for (let i = 0; i < 5; i++) await Promise.resolve();
    };
    return { mod, timers, listeners, fire, setVisible, requests: () => requests, answer: (a: Outcome) => { current = a; } };
  }

  it('three parts on one tournament section make ONE request per interval, and every part gets every answer', async () => {
    const h = harness();
    const got: string[] = [];
    const leave = ['schedule', 'dock', 'ticker'].map(name =>
      h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => got.push(name)));
    assert.equal(h.timers.size, 1, 'one timer for the three');
    assert.equal(h.listeners.size, 1, 'one visibility listener for the three');
    assert.equal([...h.timers.values()][0].ms, LIVE_MS, 'no answer yet: the first check comes at the live pace');
    await h.fire();
    assert.equal(h.requests(), 1);
    assert.deepEqual(got.sort(), ['dock', 'schedule', 'ticker']);
    // An event day with no game on: the next check waits a minute.
    assert.equal([...h.timers.values()][0].ms, IDLE_MS);
    await h.fire();
    assert.equal(h.requests(), 2);
    assert.equal(got.length, 6, 'an unchanged answer still reaches every part (their clocks move on it)');
    for (const l of leave) l();
    assert.equal(h.timers.size, 0, 'the last part leaving stops the check');
    assert.equal(h.listeners.size, 0);
    assert.equal(h.mod.sharedChecks.size, 0);
  });
  it('a different section is its own check (one per tab, tournament and section)', () => {
    const h = harness();
    const a = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => {});
    const b = h.mod.subscribePublicTournamentCheck('club', 'cup', 'standings-preview', () => {});
    assert.equal(h.timers.size, 2);
    a(); b();
  });
  it('hidden: no request at all; back in view: one catch-up at once, then the rhythm', async () => {
    const h = harness();
    const leave = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => {});
    await h.setVisible('hidden');
    assert.equal(h.timers.size, 0, 'the timer stops while hidden');
    assert.equal(h.requests(), 0);
    await h.setVisible('visible');
    assert.equal(h.requests(), 1, 'one catch-up on return');
    assert.equal(h.timers.size, 1, 'and the rhythm resumes');
    leave();
  });
  it('a stalled request never stops the rhythm: the next check is set before the request goes out', async () => {
    const h = harness();
    const stalled = componentLoader({
      '@/lib/public-tournament-client': { fetchPublicTournamentAnswer: () => new Promise(() => {}) },
      '@/lib/timezone': { tournamentToday: () => DAY },
    })('lib/hooks/usePublicTournamentLive.ts') as typeof h.mod;
    const leave = stalled.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => {});
    await h.fire();
    assert.equal(h.timers.size, 1);
    leave();
  });
  it('a failed check says nothing (G11) and the next one is still set', async () => {
    const h = harness(null);
    let calls = 0;
    const leave = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => { calls++; });
    await h.fire();
    assert.equal(calls, 0);
    assert.equal(h.timers.size, 1);
    leave();
  });
  it('a stalled answer arriving after a newer one is dropped: an older score never comes back (/review)', async () => {
    const h = harness();
    const pending: Array<(v: unknown) => void> = [];
    const mod = componentLoader({
      '@/lib/public-tournament-client': { fetchPublicTournamentAnswer: () => new Promise(r => pending.push(r)) },
      '@/lib/timezone': { tournamentToday: () => DAY },
    })('lib/hooks/usePublicTournamentLive.ts') as typeof h.mod;
    const got: string[] = [];
    const leave = mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', d => got.push((d as { v: string }).v));
    await h.fire(); // request 1 goes out and stalls
    await h.fire(); // request 2 goes out
    const answer = (v: string) => ({ kind: 'data', data: { v, tournament: { startDate: DAY, endDate: DAY }, games: [] } });
    pending[1](answer('new'));
    for (let i = 0; i < 5; i++) await Promise.resolve();
    pending[0](answer('old'));
    for (let i = 0; i < 5; i++) await Promise.resolve();
    assert.deepEqual(got, ['new']);
    leave();
  });
  it('one part failing on an answer never starves the others (/review)', async () => {
    const h = harness();
    const got: string[] = [];
    const quiet = console.error; console.error = () => {};
    try {
      const a = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => { throw new Error('boom'); });
      const b = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => got.push('dock'));
      await h.fire();
      assert.deepEqual(got, ['dock']);
      a(); b();
    } finally { console.error = quiet; }
  });
  it('failed checks back off: twice the pace from the second in a row, capped; a good answer brings the pace back (loose ends)', async () => {
    const h = harness();
    const leave = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => {});
    await h.fire(); // a good answer: an event day with no game on, the minute pace
    const [check] = [...h.mod.sharedChecks.values()];
    assert.ok(check.lastGoodAt !== null, 'the check keeps when it last had a good answer');
    h.answer(null);
    await h.fire();
    assert.equal([...h.timers.values()][0].ms, IDLE_MS, 'one failure: the ordinary pace');
    await h.fire();
    assert.equal([...h.timers.values()][0].ms, 2 * IDLE_MS, 'two in a row: twice the pace');
    await h.fire();
    assert.equal([...h.timers.values()][0].ms, h.mod.BACKOFF_CAP_MS, 'never past the cap');
    assert.equal(check.failures, 3);
    h.answer({ tournament: { startDate: DAY, endDate: DAY }, games: [] });
    await h.fire();
    assert.equal(check.failures, 0);
    assert.equal([...h.timers.values()][0].ms, IDLE_MS, 'a good answer brings the pace back');
    leave();
  });
  it('the freshness line hears the check\'s status on every good or failed answer, with no request of its own (ask 7)', async () => {
    const h = harness();
    type Status = { lastGoodAt: number | null; failures: number };
    const heard: Status[] = [];
    const sub = h.mod.subscribePublicTournamentCheck as (o: string, t: string, s: string, l: (d: unknown) => void,
      g?: () => void, st?: (s: Status) => void) => () => void;
    const dock = sub('club', 'cup', 'schedule-preview', () => {});
    const leave = sub('club', 'cup', 'schedule-preview', () => {}, undefined, s => heard.push(s));
    assert.equal(heard.length, 0, 'nothing to say before the first answer');
    await h.fire();
    assert.equal(h.requests(), 1, 'the two parts still make one request');
    assert.equal(heard.length, 1);
    const good = heard[0].lastGoodAt;
    assert.ok(good !== null && heard[0].failures === 0, 'a good answer: its time, no failures');
    h.answer(null);
    await h.fire();
    await h.fire();
    assert.deepEqual(heard.slice(1), [{ lastGoodAt: good, failures: 1 }, { lastGoodAt: good, failures: 2 }],
      'each failure is told, and the time stays the last good answer\'s');
    h.answer({ tournament: { startDate: DAY, endDate: DAY }, games: [] });
    await h.fire();
    assert.equal(heard.at(-1)!.failures, 0, 'the first good answer resets it');
    assert.equal(h.requests(), 4, 'one request per check, the listener adds none');
    // A part joining a running check hears where it stands at once.
    const late: Status[] = [];
    const third = sub('club', 'cup', 'schedule-preview', () => {}, undefined, s => late.push(s));
    assert.equal(late.length, 1);
    assert.equal(late[0].failures, 0);
    assert.equal(h.requests(), 4, 'joining asks nothing');
    leave(); third();
    h.answer(null);
    await h.fire();
    assert.equal(heard.at(-1)!.failures, 0, 'a part that left hears nothing more');
    dock();
  });
  it('the back-off rule: the live pace doubles from the second failure and stops at two minutes', () => {
    const h = harness();
    assert.equal(h.mod.backedOffMs(LIVE_MS, 0), LIVE_MS);
    assert.equal(h.mod.backedOffMs(LIVE_MS, 1), LIVE_MS);
    assert.equal(h.mod.backedOffMs(LIVE_MS, 2), 2 * LIVE_MS);
    assert.equal(h.mod.backedOffMs(LIVE_MS, 4), 8 * LIVE_MS);
    assert.equal(h.mod.backedOffMs(LIVE_MS, 9), h.mod.BACKOFF_CAP_MS);
    assert.equal(h.mod.backedOffMs(BEFORE_EVENT_MS * 2, 5), BEFORE_EVENT_MS * 2, 'a pace already past the cap is kept');
  });
  it('a take-down reaches an open page: "gone" stops the check for good and tells every part (/legal, Stage 7)', async () => {
    const h = harness('gone');
    let told = 0, data = 0;
    const a = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => { data++; }, () => { told++; });
    const b = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => { data++; }, () => { told++; });
    await h.fire();
    assert.equal(told, 2, 'both parts hear it');
    assert.equal(data, 0, 'no answer is handed out');
    assert.equal(h.timers.size, 0, 'no check is set again');
    await h.setVisible('hidden');
    await h.setVisible('visible');
    assert.equal(h.requests(), 1, 'coming back into view does not check again');
    let late = 0;
    const c = h.mod.subscribePublicTournamentCheck('club', 'cup', 'schedule-preview', () => {}, () => { late++; });
    assert.equal(late, 1, 'a part joining after hears it at once');
    assert.equal(h.timers.size, 0);
    a(); b(); c();
    assert.equal(h.mod.sharedChecks.size, 0);
  });
  it('a public page reloads for a take-down at most once per address in ten minutes; the coaches portal never does', () => {
    const code = readCode('lib/hooks/usePublicTournamentLive.ts');
    assert.match(code, /onGone = reloadForTakeDown/, 'a public page reloads by default');
    assert.match(code, /Date\.now\(\) - last < GONE_RELOAD_GUARD_MS\) return;/, 'never in a loop');
    assert.match(readCode('components/coaches/CoachLiveSchedule.tsx'), /onGone: \(\) => \{\}/, 'the coach screen stays put');
    assert.match(readCode('lib/public-tournament-client.ts'), /res\.status === 404\) \{\s*held\.delete\(url\);\s*return \{ kind: 'gone' \};/);
  });
});

describe('the Scores and Following tabs keep the 15-second pace (/review)', () => {
  it('a read is timed from when it started, with half a tick of slack, so no 15-second tick is skipped', () => {
    for (const f of ['lib/hooks/useScoresFeed.ts', 'lib/hooks/useFollowFeed.ts']) {
      const code = readCode(f);
      assert.match(code, /const startedAt = Date\.now\(\);/, f);
      assert.match(code, /lastFetchAt = startedAt;/, f);
      assert.match(code, /Date\.now\(\) - lastFetchAt >= \w+ - LIVE_MS \/ 2/, f);
      assert.doesNotMatch(code, /lastFetchAt = Date\.now\(\)/, f);
    }
  });
});

describe('every public score surface goes through the one check (6C build 4, 5, 7, 8)', () => {
  const SURFACES = [
    'components/public/PublicSchedule.tsx', 'components/public/PublicStandings.tsx', 'components/public/PublicPlayoffs.tsx',
    'components/public/PublicTeams.tsx', 'components/public/GameDetailLiveRefresher.tsx', 'components/public/PublicTeamPage.tsx',
    'components/public/MyTeamDock.tsx', 'components/public/TodaysResultsLine.tsx', 'components/public/DesktopMyTeamRailCard.tsx',
    'components/public/LeagueScoresRefresher.tsx', 'components/public/ClubGamesPart.tsx', 'components/public/Countdown.tsx',
    'components/public/TournamentScoresRefresher.tsx', 'components/coaches/CoachLiveSchedule.tsx',
    'components/coaches/CoachTournamentRecord.tsx', 'lib/hooks/useTodaysTournamentGames.ts', 'lib/hooks/usePublicTournamentLive.ts',
    'lib/hooks/useClubGamesCheck.ts', 'app/[orgSlug]/admin/tournaments/results/page.tsx',
    'app/[orgSlug]/admin/tournaments/dashboard/page.tsx', 'components/admin/CheckInBoard.tsx',
  ];
  it('no surface keeps its own check timer or interval number', () => {
    for (const f of SURFACES) {
      const code = readCode(f);
      assert.doesNotMatch(code, /setInterval\(|intervalMs|pollIntervalMs/, f);
      // A check's pace written in place: a timer's delay, an interval-ish name, or a phase choice. (A display clock,
      // useVisibleClock, a request's own give-up time and minutes arithmetic are not checks.)
      assert.doesNotMatch(code, /setTimeout\([^;]{0,200}?,\s*(?:15|30|60|120)_000\)/, f);
      assert.doesNotMatch(code, /(?:Ms|MS|Interval|Poll)\w*\s*[=:]\s*(?:15|30|60|120)_000\b/, f);
      assert.doesNotMatch(code, /\?\s*(?:15|30|60|120)_000\s*:/, f);
    }
  });
  it('the timers that remain are the one home\'s: the admin poll, the Scores and Following tabs', () => {
    const remaining = [...filesUnder('components', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('app', '.tsx')]
      .filter(f => /(?:^|\/)(?:public|hooks|coaches)\//.test(f) || f.includes('/admin/tournaments/'))
      .filter(f => /setInterval\(/.test(readCode(f)));
    for (const f of ['lib/hooks/useVisiblePoll.ts', 'lib/hooks/useScoresFeed.ts', 'lib/hooks/useFollowFeed.ts']) {
      assert.ok(remaining.includes(f), f);
      const code = readCode(f);
      assert.match(code, /from '@\/lib\/public-score-check'/, f);
      assert.match(code, /document\.visibilityState (?:===|!==) 'visible'/, `${f} skips while hidden`);
    }
    assert.match(readCode('lib/hooks/useScoresFeed.ts'), /lastHadLive \? LIVE_MS : FOLLOWING_IDLE_MS/);
    assert.match(readCode('lib/hooks/useFollowFeed.ts'), /lastHadLive \? LIVE_MS : FOLLOWING_IDLE_MS/);
  });
  it('S10: the champions page, the Overview and the desktop My Team card refresh', () => {
    // Mounted only while the event is on; the server signs its read in the check's own shape, so an unchanged page is
    // never re-read; the recap re-renders on a playoff game only.
    const champions = readCode('app/[orgSlug]/[tournamentSlug]/champions/page.tsx');
    // Not while the Schedule page is off (the check carries no games then); the event's own finalization rule first.
    assert.match(champions, /\{isTournamentInProgress\(tournament, orgTimeZone\(org\)\) && isPublicPageEnabled\(tournament, 'schedule'\) && <TournamentScoresRefresher/);
    assert.match(champions, /scope="playoffs"/);
    assert.match(champions, /initialSignature=\{serverScoresSignature\(\{ games: allGames, acceptedTeams: teams, divisions, scheduleShown: true \},\s+requireFinalization, 'playoffs', orgTimeZone\(org\)\)\}/);
    const home = readCode('components/public/TournamentHomeContent.tsx');
    assert.match(home, /\{!isPreview && showSchedulePage && isTournamentInProgress\(tournament, zone\) && <TournamentScoresRefresher /, 'never in the organizer\'s preview');
    assert.match(home, /initialSignature=\{serverScoresSignature\(\{ games: allGames, acceptedTeams: teams, divisions, scheduleShown: true \},/);
    for (const page of [champions, home]) {
      assert.match(page, /const requireFinalization = tournament\.requireScoreFinalization \?\? org\.requireScoreFinalization \?\? true;/);
    }
    assert.match(readCode('components/public/TournamentScoresRefresher.tsx'), /sign: data => publicScoresSignature\(data\.games \?\? \[\], requireFinalization, scope, undefined, zone\),/);
    assert.match(readCode('lib/hooks/useRefreshOnChange.ts'), /if \(signature !== signatureRef\.current\) \{\n\s+signatureRef\.current = signature;\n\s+router\.refresh\(\);/);
    const card = readCode('components/public/DesktopMyTeamRailCard.tsx');
    assert.match(card, /usePublicTournamentLive\(\{[\s\S]*?enabled: !!followedTeamId && !!feed\?\.inProgress,/);
    assert.match(card, /onData: data => setFeed\(previous => previous\?\.source === data \? previous : readCard\(data, zone\)\),/);
  });
  it('the server\'s signature equals the check\'s for the same games (held-back, withdrawn and unfilled sides blanked)', async () => {
    const { serverScoresSignature, publicScoresSignature } = await import('../../lib/public-game-detail.ts');
    const { publicTeamsData } = await import('../../lib/public-teams.ts');
    const game = (id: string, home: string, away: string, division = 'd1', isPlayoff = false) => ({
      id, divisionId: division, homeTeamId: home, awayTeamId: away, date: DAY, time: '10:00:00', status: 'completed',
      homeScore: 3, awayScore: 1, isPlayoff,
    });
    const NIL = '00000000-0000-0000-0000-000000000000';
    const games = [game('g1', 'a', 'b'), game('g2', 'a', 'gone'), game('g3', NIL, 'b', 'd1', true), game('g4', 'a', 'x', 'held')] as never[];
    const divisions = [{ id: 'd1', scheduleVisibility: 'published' }, { id: 'held', scheduleVisibility: 'unpublished' }] as never[];
    const acceptedTeams = [{ id: 'a', divisionId: 'd1', status: 'accepted' }, { id: 'b', divisionId: 'd1', status: 'accepted' },
      { id: 'x', divisionId: 'held', status: 'accepted' }];
    const answer = publicTeamsData({ games, teams: acceptedTeams as never[], divisions, standingsByDivision: {}, tournament: null });
    for (const scope of ['all', 'playoffs'] as const) {
      assert.equal(serverScoresSignature({ games, acceptedTeams, divisions, scheduleShown: true }, true, scope),
        publicScoresSignature(answer.games, true, scope), scope);
    }
    assert.equal(serverScoresSignature({ games, acceptedTeams, divisions, scheduleShown: false }, true), '', 'Schedule off: the answer has no games');
  });
  it('the team page checks only while the event is on, and re-reads its profile only when what it shows changed', () => {
    const team = readCode('components/public/PublicTeamPage.tsx');
    assert.match(team, /enabled: eventOn,/);
    assert.match(team, /if \(signature !== seen\) reload\.current\?\.\(\);/);
  });
  it('the display clocks pause while hidden (the dock, the results strip, the countdown)', () => {
    assert.match(readCode('components/public/MyTeamDock.tsx'), /const nowMs = useVisibleClock\(30_000, active\);/);
    assert.match(readCode('components/public/TodaysResultsLine.tsx'), /const now = useVisibleClock\(60_000, /);
    assert.match(readCode('components/public/Countdown.tsx'), /const now = useVisibleClock\(30_000\);/);
    const clock = readCode('lib/hooks/useVisibleClock.ts');
    assert.match(clock, /if \(document\.visibilityState === 'visible'\) \{ setNowMs\(Date\.now\(\)\); start\(\); \} else stop\(\);/);
  });
  it('no public score surface opens a browser database connection or a live channel (widened from the home)', () => {
    const offenders = [...filesUnder('components/public', '.tsx'), ...filesUnder('lib/hooks', '.ts'), 'lib/public-score-check.ts',
      'lib/public-tournament-client.ts', 'components/coaches/CoachLiveSchedule.tsx']
      .filter(f => f !== 'components/public/AccountFollowSync.tsx') // auth state only, no data
      .filter(f => /\.channel\(|supabase-browser|createBrowserClient|realtime/i.test(readCode(f)));
    assert.deepEqual(offenders, []);
    assert.doesNotMatch(readSource('components/public/AccountFollowSync.tsx'), /\.channel\(/);
  });
});
