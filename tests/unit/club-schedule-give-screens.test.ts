import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, functionBody, readCode } from './_source-code.ts';
import { billingTestLoader } from './_billing-test-loader.ts';
import { startingCadence } from '../../lib/club-schedule-trade-pick.ts';
import {
  GIVE_NOTICES, GIVE_WORDS, TRADE_MONEY_WORDS, TRADE_OWED_NOTICE, TRADE_WORDS, requestForWords, tradeRefusalWords, unevenOfferLead,
  type TradeOpenMark,
} from '../../lib/club-schedule-trade-words.ts';
import { CLUB_MONEY_NOTICE } from '../../lib/club-money-words.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * GIVE AND TAKE — THE CLOSE'S WORDS AND SCREENS (Club schedules Stage 5, Session 5E; plan
 * SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Session 5E", R2 and R9–R14, and the words the owner approved 2026-11-30).
 */

const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;

describe('a give is refused in give words; a trade as before', () => {
  const pairs: [string, Parameters<typeof tradeRefusalWords>[1], string][] = [
    ['practice_changed', { making: true }, 'This practice changed, so it can’t be offered.'],
    ['started', { making: true }, 'This practice has already started, so it can’t be given.'],
    ['not_found', { making: true }, 'This practice can’t be given right now.'],
    ['handed_back', { team: '13U AAA' }, '13U AAA can’t take that time.'],
    ['cant_trade', {}, 'This practice can’t be given right now.'],
    ['unsent_change', {}, 'The club is changing this practice, so it can’t be given until the club sends the change.'],
    ['practice_changed', {}, 'The practice changed, so the offer has ended.'],
    ['not_final', {}, 'The club is changing this schedule, so practices can’t be given or taken right now.'],
    ['busy', { team: '13U AAA', weekly: true, offeringTeam: '15U AAA' }, '13U AAA isn’t free then. Decline it, or ask 15U AAA to send the offer again.'],
    ['anything_else', {}, 'This offer can’t go ahead.'],
  ];
  for (const [code, p, want] of pairs) {
    it(`${code}${p?.making ? ', while it is being made' : ''}`, () => {
      assert.equal(tradeRefusalWords(code, { ...p, give: true }), want);
      assert.doesNotMatch(tradeRefusalWords(code, p), /can’t be given|can’t take that time\.|This offer can’t|send the offer again/);
    });
  }
  it('the give\'s routes say so', () => {
    const route = (path: string) => readCode(`app/api/coaches/[orgSlug]/teams/[teamId]/${path}/route.ts`);
    assert.match(route('events/[eventId]/give'), /refuseTrade\(code, \{ making: true, give: true \}\)/);
    assert.match(route('practice-offers/[tradeId]'), /refuseTrade\(code, \{ \.\.\.words, give: true \}\)/);
  });
  it('the weeks it leaves out', () => {
    const out = [{ day: '2027-02-13', reason: 'other_team' as const }, { day: '2027-02-20', reason: 'started' as const }];
    assert.deepEqual(TRADE_WORDS.leftOutLines(out, true), ['Not Feb 13: the other team can’t take it that week.', 'Not Feb 20: that week can’t be given.']);
    assert.deepEqual(TRADE_WORDS.leftOutLines(out), ['Not Feb 13: the other team can’t trade that week.', 'Not Feb 20: that week can’t trade.']);
  });
});

describe('a weekly give says practices; the books say them too', () => {
  it('the offer, the sent sentence and the taker\'s questions', () => {
    assert.equal(GIVE_WORDS.offerLead('13U AAA', true, true, true),
      'If a 13U AAA coach says yes, the practices are theirs, both bills change, the club is told and your families are told they’re off. Your plan and attendance answers stay with your team. Until then they stay yours.');
    assert.equal(GIVE_WORDS.sentNotice('13U AAA', true), 'Offer sent to 13U AAA. The practices stay yours until they answer.');
    assert.deepEqual([GIVE_WORDS.take(true), GIVE_WORDS.takeTitle(true)], ['Take the practices', 'Take these practices?']);
    assert.equal(GIVE_WORDS.takeLead('15U AAA', true, true), '15U AAA and the club are told. Your families are told practices were added.');
    assert.deepEqual(GIVE_NOTICES.declined('13U AAA'), { title: '13U AAA declined your practice offer', body: 'Your practices stay as they are.' });
  });
  it('the money lines and the bill\'s name (a readable date)', () => {
    assert.equal(TRADE_MONEY_WORDS.billName('Winter dome', 'give', '2027-01-05'), 'Winter dome, practice taken Jan 5, 2027');
    assert.equal(TRADE_MONEY_WORDS.billName('Winter dome', 'uneven', '2027-01-05', true), 'Winter dome, practices traded Jan 5, 2027');
    assert.equal(TRADE_MONEY_WORDS.creditReason('give', '13U AAA', true), 'Practices given to 13U AAA');
    assert.equal(TRADE_MONEY_WORDS.requestName('uneven', 'Winter dome', true), 'Practices traded: Winter dome');
    assert.equal(requestForWords('uneven', '13U AAA', true), 'Practices traded with 13U AAA');
    assert.equal(requestForWords('give', '13U AAA'), 'A practice given to 13U AAA');
  });
  it('the money people\'s notice, for an uneven trade', () => {
    const p = { kind: 'uneven' as const, team: '15U AAA', otherTeam: '13U AAA', cents: 100, first: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: '' } };
    assert.equal(TRADE_OWED_NOTICE({ ...p, weekly: false, days: ['2027-01-26'] }).body,
      '15U AAA had paid, or marked as sent, a practice it then traded to 13U AAA for one that costs less.');
    assert.equal(TRADE_OWED_NOTICE({ ...p, weekly: true, days: ['2027-01-26', '2027-02-02'] }).body,
      '15U AAA had paid, or marked as sent, practices it then traded to 13U AAA for ones that cost less.');
  });
  it('an uneven offer on an unbilled schedule says who pays, never that nothing changes', () => {
    const open: TradeOpenMark = {
      tradeId: 't', side: 'asked', otherTeam: '15U AAA', cadence: 'one', kind: 'uneven', money: false, billed: false,
      mine: { startsAt: at('2027-01-30', '09:00'), endsAt: at('2027-01-30', '10:00'), place: 'Field 1' },
      theirs: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: 'Field 1' },
      myDays: ['2027-01-30'], theirDays: ['2027-01-26'], notDays: [], theirNotDays: [],
      offeredAt: at('2027-01-05', '16:10'), offeredBy: null, byMe: false, lapsesAt: at('2027-01-26', '18:00'), note: null,
    };
    for (const said of [TRADE_WORDS.calloutSub(open), TRADE_WORDS.acceptLead(open, false)]) {
      assert.match(said, /The club hasn’t billed this schedule\. Whoever has each practice when it does pays for it\./);
      assert.doesNotMatch(said, /Nothing (either team|you) owes? changes/);
    }
    // A billed one that nets nothing, and a like-for-like one, still say nothing changes.
    for (const o of [{ ...open, billed: true }, { ...open, kind: 'like' as const }]) assert.match(TRADE_WORDS.calloutSub(o), /Nothing either team owes changes\./);
    assert.match(unevenOfferLead('9U A', true, true, true), /both teams’ practices move, both bills change/);
    assert.match(readCode('lib/club-schedule-trade-coach.ts'), /billed: room\?\.world\.billed,/);
    assert.match(functionBody(readCode('components/coaches/ClubGiveParts.tsx'), 'PracticeOfferWindow'), /view\?\.bill\?\.state === 'unbilled' \? BILL_WORDS\.detail\(view\.bill\)/);
  });
});

describe('a send\'s or a trade\'s request: the club\'s two notices to the coaches (/legal)', () => {
  it('no amount, and never "your request"', () => {
    const paid = CLUB_MONEY_NOTICE.sendPaid({ orgName: 'Milton', what: 'Practice given: Winter dome' });
    assert.deepEqual(paid, { title: 'Milton recorded paying your team', body: 'Practice given: Winter dome.' });
    const undone = CLUB_MONEY_NOTICE.sendUndone({ orgName: 'Milton', what: 'Practice given: Winter dome', reason: 'Wrong team' });
    assert.deepEqual(undone, { title: 'Milton undid a payment to your team', body: 'Practice given: Winter dome. The club still owes it. Reason: “Wrong team”' });
  });
  it('chosen by the request\'s send', () => {
    const moves = readCode('lib/club-money-moves.ts');
    assert.match(functionBody(moves, 'clubApproveRequest'), /c\.row\.club_schedule_send_id\s*\? CLUB_MONEY_NOTICE\.sendPaid\(/);
    assert.match(functionBody(moves, 'clubReverseRequest'), /c\.row\.club_schedule_send_id\s*\? CLUB_MONEY_NOTICE\.sendUndone\(/);
  });
});

describe('R2: a weekly give\'s family messages say when some weeks are somewhere else', () => {
  async function told(places: { given: string[]; taken: string[] }) {
    const families: { kind: string; untilWords?: string }[] = [];
    const days = ['2099-05-05', '2099-05-12'];
    const tables: Record<string, unknown[]> = {
      club_schedule_trades: [{ id: 'trade', org_id: 'org', schedule_id: 'sched', offering_team_id: 'G', asked_team_id: 'T', cadence: 'weekly', kind: 'give', state: 'accepted', asked_pays_cents: 0 }],
      club_schedule_trade_slots: days.map((d, week) => ({ trade_id: 'trade', week, side: 'offered', team_id: 'G', event_id: `g${week}`, slot_id: `s${week}`, starts_at: at(d, '18:00'), ends_at: at(d, '19:30') })),
      rep_teams: [],
      rep_team_events: places.taken.map((location, i) => ({ id: `t${i}`, location })),
    };
    const from = (table: string) => {
      const q: Record<string, unknown> = {
        then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve({ data: tables[table] ?? [], error: null }).then(ok, no),
        maybeSingle: async () => ({ data: tables[table]?.[0] ?? null, error: null }),
      };
      for (const m of ['select', 'in', 'eq', 'order', 'range']) q[m] = () => q;
      return q;
    };
    const lib = billingTestLoader({
      './supabase-admin': { supabaseAdmin: { from } },
      './supabase-paging': {
        fetchAll: async (f: (a: number, b: number) => PromiseLike<{ data: unknown[] }>) => (await f(0, 999)).data,
        fetchAllIn: async (ids: unknown[], f: (c: unknown[], a: number, b: number) => PromiseLike<{ data: unknown[] }>) => (ids.length ? (await f(ids, 0, 999)).data : []),
      },
      './db': { resolveCoachUserIdentities: async () => new Map() },
      './coach-membership': { listActiveStaffForTeams: async () => [], resolveMembershipCapabilities: () => ({}) },
      './notify': { notify: async () => {} },
      './permit-lookup': { readClubPlaces: async () => ({}) },
      './family-notify': { notifyFamiliesOfGameUpdate: async (p: { kind: string; untilWords?: string }) => { families.push(p); } },
      './club-schedule-send': { tellBuilders: async () => {} },
      './club-schedule-trade': {},
      './club-schedule-server': {},
      './club-money-notify': {},
    })('lib/club-schedule-trade-coach.ts') as { tellAccepted: (p: Record<string, unknown>) => Promise<void> };
    await lib.tellAccepted({
      org: { id: 'org', slug: 'club' }, tradeId: 'trade', actorUserId: 'u', moved: [],
      given: days.map((d, week) => ({ eventId: `g${week}`, week, startsAt: at(d, '18:00'), endsAt: at(d, '19:30'), fate: 'deleted', takenEventId: `t${week}` })),
      giverFacts: new Map(places.given.map((location, i) => [`g${i}`, { id: `g${i}`, location }])),
    });
    return Object.fromEntries(families.map(f => [f.kind, f.untilWords]));
  }
  const ELSEWHERE = /some weeks are at a different place, so check the schedule$/;
  it('both teams\', each from its own practices (the giver\'s read before the step)', async () => {
    const said = await told({ given: ['Dome, Field 1', 'Dome, Field 2'], taken: ['Dome, Field 1', 'Dome, Field 2'] });
    assert.match(said.cancelled!, ELSEWHERE);
    assert.match(said.added!, ELSEWHERE);
  });
  it('one place all along says no such thing', async () => {
    const said = await told({ given: ['Dome, Field 1', 'Dome, Field 1'], taken: ['Dome, Field 1', 'Dome, Field 1'] });
    assert.equal(said.cancelled, 'May 12');
    assert.equal(said.added, 'May 12');
  });
});

describe('R9: "money moves" is read from the amounts, not from whether a bill line came back', () => {
  it('this practice only whenever either choice moves money', () => {
    assert.equal(startingCadence(true, { one: 0, weekly: 0 }), 'weekly');
    assert.equal(startingCadence(true, { one: 3600, weekly: 0 }), 'one', 'a week that nets zero');
    assert.equal(startingCadence(true, { one: 0, weekly: 3600 }), 'one');
    assert.equal(startingCadence(false, { one: 0, weekly: 0 }), 'one');
  });
  it('both windows, and the lead by the chosen choice', () => {
    const give = functionBody(readCode('components/coaches/ClubGiveParts.tsx'), 'GiveWindow');
    const trade = functionBody(readCode('components/coaches/ClubTradeParts.tsx'), 'TradeWindow');
    assert.match(give, /setCadence\(startingCadence\(!!got\.weekly, got\.cents\)\);/);
    assert.match(trade, /setCadence\(startingCadence\(!!read\.weekly, cents\)\);/);
    assert.match(give, /const money = read\.cents\[cadence\] !== 0;/);
    assert.match(trade, /const money = offer\.cents\[cadence\] !== 0;/);
  });
});

describe('R10: a refused offer reads the practice again', () => {
  it('both windows say they were refused, and the sheet refreshes', () => {
    const sheet = readCode('components/coaches/ScheduleEventSheet.tsx');
    for (const win of ['<TradeWindow ', '<GiveWindow ']) {
      assert.match(between(sheet, win, '/>'), /onClose=\{refused => \{ setTradeWindow\(null\); if \(refused\) void refresh\(\); \}\}/);
    }
  });
  it('the give\'s back arrow after an error reads the teams again, as the trade\'s does', () => {
    assert.match(readCode('components/coaches/ClubGiveParts.tsx'), /onBack=\{\(\) => \{ setRead\(null\); setError\(''\); if \(error\) readAgain\(\); \}\}/);
  });
});

describe('R11: the computer month\'s fourth offer is counted and reached', () => {
  it('the count holds offers, and the day list shows them', () => {
    const views = readCode('components/coaches/ScheduleCalendarViews.tsx');
    assert.match(views, /\{hidden > 0 && \([\s\S]{0,200}onClick=\{\(\) => onOpenDay\(key, dayEvents, dayOffers\)\}/);
    const page = readCode('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx');
    assert.match(page, /setDaySheet\(\{ dateKey, events: dayEvents, offers: dayOffers \}\);/);
    assert.match(page, /daySheet\.offers\.map\(o => \(\s*<PracticeOfferChip[\s\S]{0,200}setDaySheet\(null\); setOpenOffer\(tradeId\);/);
  });
});

describe('R13: a trade\'s request names nobody as who asked', () => {
  it('the club\'s list (and so its export) leaves it blank; a send\'s still names who raised it', async () => {
    const row = (id: string, kind: string) => ({
      id, team_id: 'G', status: 'approved', amount: 1, created_by: 'coach', created_at: '2027-01-05T12:00:00Z', club_schedule_sends: { kind },
    });
    const rows = [row('a', 'trade'), row('b', 'changes')];
    const from = () => {
      const q: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(ok) };
      for (const m of ['select', 'eq', 'order', 'range']) q[m] = () => q;
      return q;
    };
    const lib = billingTestLoader({
      './supabase-admin': { supabaseAdmin: { from } },
      './supabase-paging': { fetchAll: async (f: (a: number, b: number) => PromiseLike<{ data: unknown[] }>) => (await f(0, 999)).data, fetchAllIn: async () => [], inParallel: async () => [] },
      './db': { resolvePersonNamer: async () => (id: string | null) => (id ? 'Priya Nair' : null) },
      './club-fiscal-year-server': { loadFiscalSetting: async () => ({ startMonth: 1, closedThrough: null, closes: [] }) },
      './club-fiscal-year': { closedThrough: () => null, fiscalYearOf: () => ({ key: '2027', name: '2027' }) },
      './coach-season-settlement': {},
      './club-team-board': {},
      './club-hand-back-reads': {},
    })('lib/club-money-reads.ts') as { clubRequests: (...a: unknown[]) => Promise<{ id: string; askedBy: string | null }[]> };
    const out = await lib.clubRequests('org', null);
    assert.deepEqual(out.map(r => [r.id, r.askedBy]), [['a', null], ['b', 'Priya Nair']]);
  });
  it('the team account\'s "Needs you" reads it the same way', () => {
    const body = functionBody(readCode('lib/club-money-reads.ts'), 'teamAccountRead');
    assert.match(body, /select\('\*, club_schedule_sends \( kind \)'\)/);
    assert.match(body, /askedBy: nameOf\(askerId\(r\)\)/);
  });
});

describe('R14: the money-in answer is a fact on a request a step raised', () => {
  it('no ask, and the row\'s own answer goes back with a re-filing', () => {
    const panel = readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx');
    assert.match(panel, /const meaningFixed = !!\(editing\?\.clubHandBackId \|\| editing\?\.clubScheduleSendId\);/);
    assert.match(panel, /formType === 'charge_to_org' && \(!filingIsLive \|\| meaningFixed\) &&/);
    assert.match(panel, /ask=\{liveEditing\.requestType === 'charge_to_org' && !meaningFixed/);
    assert.match(panel, /moneyInMeaning: meaningFixed \? liveEditing\.moneyInMeaning : meaning \}/);
  });
});

describe('walk prep: the requests line and the dates on a request', () => {
  const panel = readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx');
  it('"waiting on a decision" counts only what no one has decided', () => {
    assert.match(panel, /undecided: pending\.filter\(r => r\.status !== 'accepted'\)\.reduce\(/);
    assert.match(panel, /standing\.undecided > 0\.005 && [\s\S]{0,60}waiting on a decision/);
    assert.doesNotMatch(panel, /fmt\(standing\.waiting\)\} waiting on a decision/);
  });
  it('a stamped moment is read on the club\'s own day, never cut from its UTC text', () => {
    for (const src of [panel, readCode('components/admin/kit/club/money/RequestWindows.tsx')]) {
      assert.doesNotMatch(src, /(createdAt|reviewedAt|\bon)\)?\.slice\(0, 10\)/);
    }
  });
});
