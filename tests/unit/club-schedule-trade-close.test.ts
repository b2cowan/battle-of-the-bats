import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { priceTheBill, slotFigure, type BillSlot, type KeptRates } from '../../lib/club-schedule-bill.ts';
import { trimToRoom } from '../../lib/club-schedule-trade-rules.ts';
import { defaultRules } from '../../lib/club-schedule-settings.ts';
import { mondayOfDay, tournamentToday, zonedWallClockToUtc } from '../../lib/timezone.ts';
import { weekdayOf } from '../../lib/permit-time.ts';
import { billingTestLoader } from './_billing-test-loader.ts';

/**
 * GIVE AND TAKE — THE CLOSE'S FIXES, RUN THROUGH THE SHIPPED SERVER (Club schedules Stage 5, Session 5E; plan
 * SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Session 5E", R3, R4, R15, R16; owner 2026-11-30). lib/club-schedule-trade.ts
 * and lib/club-hand-back.ts are loaded as shipped, over a stand-in database: what the locked step is SENT is what is
 * asserted. The step itself is tests/sql/coach-gives-fixture.sql.
 */

const G = 'team-15u', T = 'team-13u', U = 'team-9u';
const TEAMS = [G, T, U];
const PERMIT = 'permit-dome', VENUE = 'venue-dome';
// $37.37 an hour of a full field: 62.28333… cents a minute — a rate that divides nothing evenly.
const HOUR = 37.37;
const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;

interface S { id: string; day: string; start: string; end: string; facility: string; team: string }
const slot = (id: string, day: string, facility: string, start: string, end: string, team: string): S => ({ id, day, facility, start, end, team });
/** G's three Tuesdays (90 minutes), T's three Thursdays. Far enough ahead that none has started. */
const GIVES = ['2099-05-05', '2099-05-12', '2099-05-19'].map((d, i) => slot(`g${i}`, d, 'f1', '18:00', '19:30', G));
const OTHERS = ['2099-05-07', '2099-05-14', '2099-05-21'].map((d, i) => slot(`t${i}`, d, 'f2', '18:00', '19:30', T));

const billSlot = (s: S): BillSlot => ({ day: s.day, startMs: Date.parse(at(s.day, s.start)), endMs: Date.parse(at(s.day, s.end)), weight: 1, teamIds: [s.team], permitId: PERMIT });
function priced(slots: S[]) {
  const b = priceTheBill(slots.map(billSlot), { hourOf: () => HOUR, mode: 'one_rate', amount: null, teamOrder: TEAMS })!;
  const kept: KeptRates = { scale: b.rate, byPermit: b.rates };
  const cents = (s: S) => slotFigure({ ...billSlot(s), teams: 1, scale: b.rates.get(PERMIT)! }).cents;
  return { share: Object.fromEntries(b.shares) as Record<string, number>, kept, cents };
}

interface World {
  slots: S[];
  /** club_hand_back_room, by team (absent: plenty). */
  room?: Record<string, number>;
  trade?: Record<string, unknown>;
  tradeRows?: Record<string, unknown>[];
  /** The schedule row's two switches as stored (default: both on). */
  switches?: { coach_trades_on: boolean; coach_gives_on: boolean };
  /** What the accept step answers (default: ok). */
  accept?: { data?: unknown; error?: { message: string } };
}

function load(w: World) {
  const { kept } = priced(w.slots);
  const sent: { name: string; args: Record<string, unknown> }[] = [];
  const tables: Record<string, unknown[]> = {
    club_schedules: [{ id: 'sched', org_id: 'org', updated_by: 'admin', ...(w.switches ?? { coach_trades_on: true, coach_gives_on: true }) }],
    club_schedule_hand_back_slots: [],
    club_schedule_slots: [{ schedule_id: 'sched' }],
    club_schedule_trade_slots: w.tradeRows ?? [],
    club_schedule_trades: w.trade ? [w.trade] : [],
    rep_team_events: w.slots.map(s => ({
      id: `ev-${s.id}`, team_id: s.team, program_year_id: `season-${s.team}`, club_schedule_slot_id: s.id, status: 'scheduled',
      starts_at: at(s.day, s.start), ends_at: at(s.day, s.end), org_venue_id: VENUE, org_venue_facility_id: s.facility,
    })),
  };
  const from = (table: string) => {
    // The trade reads its own slot rows; the open-offer read of the same table (the world's) finds none.
    let openOnly = false;
    const rows = () => (openOnly && table === 'club_schedule_trade_slots' ? [] : tables[table] ?? []);
    const q: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve({ data: rows(), error: null }).then(ok, no),
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
    };
    for (const m of ['select', 'in', 'gte', 'lte', 'order', 'range']) q[m] = () => q;
    q.eq = (col: string) => { if (col === 'is_open') openOnly = true; return q; };
    return q;
  };
  const stored = w.slots.map(s => ({
    id: s.id, key: s.id, startsAt: at(s.day, s.start), endsAt: at(s.day, s.end), venueId: VENUE, facilityId: s.facility, sectionMask: 0, permitId: PERMIT, teamIds: [s.team],
  }));
  const overrides = {
    './supabase-admin': { supabaseAdmin: {
      from,
      rpc: async (name: string, args: Record<string, unknown>) => {
        sent.push({ name, args });
        if (name === 'club_schedule_trade_sweep') return { data: [], error: null };
        if (name === 'club_schedule_gives_set') return { data: { ok: true, on: false, ended: [{ tradeId: 'trade-1', offeringTeamId: G, askedTeamId: T, reason: 'switched_off' }] }, error: null };
        if (name === 'club_schedule_trade_offer') return { data: { ok: true, tradeId: 'trade-1', lapsesAt: stored[0].startsAt }, error: null };
        return { data: w.accept?.data ?? (w.accept?.error ? null : { ok: true, version: 2, moved: [], given: [], money: null }), error: w.accept?.error ?? null };
      },
    } },
    './supabase-paging': {
      fetchAll: async (f: (a: number, b: number) => PromiseLike<{ data: unknown[] }>) => (await f(0, 999)).data,
      fetchAllIn: async (ids: unknown[], f: (c: unknown[], a: number, b: number) => PromiseLike<{ data: unknown[] }>) => (ids.length ? (await f(ids, 0, 999)).data : []),
    },
    './club-schedule-server': {
      loadSchedule: async () => ({
        row: { id: 'sched', name: 'Winter dome', state: 'final', version: 1, allocation_id: 'alloc', bill_line_id: null, bill_plan: 'one', bill_first_due: '2099-04-01', bill_dates: null, ends_on: '2099-06-30' },
        slots: w.slots.map(s => ({ id: s.id })), settings: { rules: defaultRules(), teamIds: TEAMS },
      }),
      liveSlots: () => ({
        stored, assignments: new Map(stored.map(s => [s.key, s.teamIds])),
        slots: w.slots.map(s => ({ key: s.id, day: s.day, week: mondayOfDay(s.day), weekday: weekdayOf(s.day), startClock: s.start, endClock: s.end })),
      }),
      readBillTerms: async () => kept,
      schedulePrices: async () => ({ weightOf: () => 1, hourOf: () => HOUR, priceKeyOf: (p: string | null) => p }),
      readClubTeams: async () => TEAMS.map(id => ({ id, name: id, groupId: null, season: { id: `season-${id}` } })),
    },
    './club-hand-back-reads': { handBackRoom: async (_o: string, _s: string, team: string) => w.room?.[team] ?? 10_000_000 },
    './club-money-reads': { schedulePoolInstallments: async () => ({ installments: [], allocations: [], splits: [] }), previewCredit: async () => ({ creditCents: 0, payCents: 0, moves: [], lockedYear: null }) },
    './needs-attention': { clearSettled: async () => {} },
    './club-fiscal-year-server': { isClosedYearError: (e: { message?: string }) => /\byear_closed\b/.test(e?.message ?? '') },
  };
  const lib = billingTestLoader(overrides)('lib/club-schedule-trade.ts') as {
    offerGive: (p: Record<string, unknown>) => Promise<{ ok: boolean; code?: string; askedPaysCents?: number }>;
    previewGive: (...a: unknown[]) => Promise<{ ok: boolean; askedPaysCents?: number; room?: unknown; gives?: unknown[] }>;
    previewTrade: (...a: unknown[]) => Promise<{ ok: boolean; askedPaysCents?: number; pairs?: unknown[] }>;
    billLineFor: (...a: unknown[]) => Promise<{ state: string; cents: number } | null>;
    acceptTrade: (p: Record<string, unknown>) => Promise<{ ok: boolean; code?: string }>;
    sweepTrades: (scope: Record<string, string>) => Promise<{ tradeId: string; reason: string; orgId?: string }[]>;
  };
  return { lib, sent, sentTo: (name: string) => sent.find(x => x.name === name)?.args };
}

describe('R3 (ruled 1A): a whole-share weekly give past the credited team\'s room by a cent a row carries the room', () => {
  const slots = [...GIVES, ...OTHERS.slice(0, 1)];
  const { share, cents } = priced(slots);
  const rowsSum = GIVES.reduce((n, s) => n + cents(s), 0);
  const room = share[G];

  it('the case is real: the three slot figures add up past the team\'s share, by no more than three cents', () => {
    assert.ok(rowsSum > room && rowsSum - room <= GIVES.length, `rows ${rowsSum}, share ${room}`);
  });
  it('the preview and the offer carry the share; each row keeps its slot\'s true figure', async () => {
    const w = load({ slots, room: { [G]: room } });
    const pv = await w.lib.previewGive('org', G, 'ev-g0', T, 'weekly', true);
    assert.equal(pv.askedPaysCents, room);
    const bill = await w.lib.billLineFor('org', pv.room, T, true, pv.askedPaysCents, pv.gives);
    assert.equal(bill?.cents, room, 'the taker\'s "Your bill"');
    const r = await w.lib.offerGive({ orgId: 'org', teamId: G, actorUserId: 'u', giveEventId: 'ev-g0', toTeamId: T, cadence: 'weekly', canMoney: true, shownCents: room });
    assert.ok(r.ok, JSON.stringify(r));
    const args = w.sentTo('club_schedule_trade_offer')!;
    assert.equal(args.p_asked_pays_cents, room);
    assert.deepEqual((args.p_rows as { cents: number }[]).map(x => x.cents), GIVES.map(cents));
  });
  it('the accept sends payments that add up to the offered figure, the excess off the last', async () => {
    const w = load({
      slots, room: { [G]: room },
      trade: { id: 'trade-1', schedule_id: 'sched', offering_team_id: G, asked_team_id: T, cadence: 'weekly', state: 'open', kind: 'give', asked_pays_cents: room },
      tradeRows: GIVES.map((s, week) => ({ week, side: 'offered', event_id: `ev-${s.id}`, slot_id: s.id, starts_at: at(s.day, s.start), ends_at: at(s.day, s.end), cents: cents(s) })),
    });
    const r = await w.lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: true });
    assert.ok(r.ok, JSON.stringify(r));
    const money = w.sentTo('club_schedule_trade_accept')!.p_money as { cents: Record<string, number>; installments: { amount: number; dueDate: string }[] };
    assert.equal(money.installments.reduce((n, i) => n + Math.round(i.amount * 100), 0), room);
    assert.deepEqual(money.cents, Object.fromEntries(GIVES.map(s => [`ev-${s.id}`, cents(s)])), 'the repriced check compares the true figures');
    assert.ok(tournamentToday() < money.installments[0].dueDate);
  });
  it('the club\'s total is unchanged to the cent, the giver left owing nothing — and a give back returns it', () => {
    // A taker holding nothing else on the schedule, so the room both ways is the same share.
    const alone = priced(GIVES);
    const full = GIVES.reduce((n, s) => n + alone.cents(s), 0);
    type V = Record<string, number>;
    const total = (v: V) => Object.values(v).reduce((a, b) => a + b, 0);
    // The step (mig 574): the money moves both bills; the baseline rises by the money for the billed team and falls by
    // the rows' full figure, never below 0, for the credited one.
    const step = (s: { net: V; base: V }, payer: string, payee: string, money: number) => ({
      net: { ...s.net, [payer]: (s.net[payer] ?? 0) + money, [payee]: s.net[payee] - money },
      base: { ...s.base, [payer]: (s.base[payer] ?? 0) + money, [payee]: Math.max(0, s.base[payee] - full) },
    });
    const sent = { net: { [G]: alone.share[G] }, base: { [G]: alone.share[G] } };
    const money = trimToRoom(full, sent.net[G], GIVES.length);
    assert.ok(full > money, 'trimmed');
    const given = step(sent, T, G, money);
    assert.deepEqual(given, { net: { [G]: 0, [T]: money }, base: { [G]: 0, [T]: money } });
    assert.equal(total(given.net), total(sent.net));
    const back = step(given, G, T, trimToRoom(full, given.net[T], GIVES.length));
    assert.deepEqual(back, { net: { [G]: sent.net[G], [T]: 0 }, base: { [G]: sent.base[G], [T]: 0 } });
  });
  it('a give back: the room is what the taker holds now, and the same trim applies', async () => {
    const back = GIVES.map(s => ({ ...s, team: T }));
    const w = load({ slots: back, room: { [T]: room } });
    const pv = await w.lib.previewGive('org', T, 'ev-g0', G, 'weekly', true);
    assert.equal(pv.askedPaysCents, room);
  });
  it('a larger excess is left as it is, for the step to refuse; no room at all the same', async () => {
    for (const left of [rowsSum - GIVES.length - 1, 0]) {
      const w = load({ slots, room: { [G]: left } });
      assert.equal((await w.lib.previewGive('org', G, 'ev-g0', T, 'weekly', true)).askedPaysCents, rowsSum, `room ${left}`);
    }
  });
  it('never more than billed: with room to spare the figure is the rows\'', async () => {
    const w = load({ slots, room: { [G]: rowsSum + 500 } });
    assert.equal((await w.lib.previewGive('org', G, 'ev-g0', T, 'weekly', true)).askedPaysCents, rowsSum);
  });
  it('an uneven offer counts both sides\' rows, and trims toward zero whichever way it runs', async () => {
    // T's hour for G's 90 minutes: T pays the difference, G is credited it.
    const hour = slot('h0', '2099-05-09', 'f3', '09:00', '10:00', T);
    const diff = priced([...GIVES, hour]).cents(GIVES[0]) - priced([...GIVES, hour]).cents(hour);
    const w = load({ slots: [...GIVES, hour], room: { [G]: diff - 2, [T]: diff - 2 } });
    assert.equal((await w.lib.previewTrade('org', G, 'ev-g0', 'ev-h0', 'one', true)).askedPaysCents, diff - 2);
    assert.equal((await w.lib.previewTrade('org', T, 'ev-h0', 'ev-g0', 'one', true)).askedPaysCents, -(diff - 2));
    const three = load({ slots: [...GIVES, hour], room: { [G]: diff - 3 } });
    assert.equal((await three.lib.previewTrade('org', G, 'ev-g0', 'ev-h0', 'one', true)).askedPaysCents, diff);
  });
});

describe('R15: the money access is judged on the offer\'s net figure', () => {
  // Two weeks that differ in opposite directions: G gives 90 for 60, then 60 for 90.
  const slots = [
    slot('a0', '2099-05-05', 'f1', '18:00', '19:30', G), slot('b0', '2099-05-07', 'f2', '18:00', '19:00', T),
    slot('a1', '2099-05-12', 'f1', '18:00', '19:00', G), slot('b1', '2099-05-14', 'f2', '18:00', '19:30', T),
  ];
  const { cents } = priced(slots);
  const rows = [0, 1].flatMap(week => (['offered', 'asked'] as const).map(side => {
    const s = slots.find(x => x.id === `${side === 'offered' ? 'a' : 'b'}${week}`)!;
    return { week, side, event_id: `ev-${s.id}`, slot_id: s.id, starts_at: at(s.day, s.start), ends_at: at(s.day, s.end), cents: cents(s) };
  }));
  const trade = (pays: number) => ({ id: 'trade-1', schedule_id: 'sched', offering_team_id: G, asked_team_id: T, cadence: 'weekly', state: 'open', kind: 'uneven', asked_pays_cents: pays });
  it('a weekly offer netting nothing is accepted without the money write, and moves no money', async () => {
    const w = load({ slots, trade: trade(0), tradeRows: rows });
    const r = await w.lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: false });
    assert.ok(r.ok, JSON.stringify(r));
    assert.equal((w.sentTo('club_schedule_trade_accept')!.p_money as { installments?: unknown }).installments, undefined);
  });
  it('one that nets to money still needs it', async () => {
    const w = load({ slots, trade: trade(100), tradeRows: rows });
    assert.deepEqual(await w.lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: false }), { ok: false, code: 'needs_money_access' });
    assert.equal(w.sent.length, 0);
  });
});

describe('R16: a closed year from the credit is worded only to the credited team', () => {
  const slots = [...GIVES, ...OTHERS.slice(0, 1)];
  const { cents } = priced(slots);
  const run = (pays: number) => load({
    slots, accept: { error: { message: 'year_closed: a credit on a bill that counts in a closed fiscal year' } },
    trade: { id: 'trade-1', schedule_id: 'sched', offering_team_id: G, asked_team_id: T, cadence: 'one', state: 'open', kind: 'give', asked_pays_cents: pays },
    tradeRows: [{ week: 0, side: 'offered', event_id: 'ev-g0', slot_id: 'g0', starts_at: at(GIVES[0].day, '18:00'), ends_at: at(GIVES[0].day, '19:30'), cents: cents(GIVES[0]) }],
  }).lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: true });
  it('the asked team pays, so the credit is the other team\'s: the neutral refusal', async () =>
    assert.equal((await run(cents(GIVES[0]))).code, 'cant_trade'));
  it('the asked team is credited: its own closed year is said', async () =>
    assert.equal((await run(-cents(GIVES[0]))).code, 'year_closed'));
  it('the bill line\'s closed year, answered as a result, stays worded to either', async () => {
    const w = load({
      slots, accept: { data: { ok: false, code: 'year_closed' } },
      trade: { id: 'trade-1', schedule_id: 'sched', offering_team_id: G, asked_team_id: T, cadence: 'one', state: 'open', kind: 'give', asked_pays_cents: cents(GIVES[0]) },
      tradeRows: [{ week: 0, side: 'offered', event_id: 'ev-g0', slot_id: 'g0', starts_at: at(GIVES[0].day, '18:00'), ends_at: at(GIVES[0].day, '19:30'), cents: cents(GIVES[0]) }],
    });
    assert.equal((await w.lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: true })).code, 'year_closed');
  });
});

describe('R4: a money-back ask is filed under the team\'s share of any of the schedule\'s bills', () => {
  const ask = async (splits: { allocationId: string; budgetItemId: string | null; budgetCategoryId: string | null }[]) => {
    const calls: Record<string, unknown>[] = [];
    const quiet = new Proxy({}, { get: () => async () => [] });
    const event = { id: 'ev-1', clubScheduleSlotId: 's1', status: 'scheduled', startsAt: at('2099-05-05', '18:00'), programYearId: 'season' };
    const figure = { eventId: 'ev-1', slotId: 's1', startsAt: event.startsAt, endsAt: at('2099-05-05', '19:30'), pricedMinutes: 90, cents: 5606 };
    const overrides: Record<string, unknown> = Object.fromEntries(['./supabase-paging', './db', './coach-membership', './coach-capabilities', './coach-schedule-sheet', './notify',
      './member-access', './club-schedule-gate', './club-money-notify', './needs-attention', './club-money-route', './club-fiscal-year-server', './permit-lookup', './club-schedule-send'].map(m => [m, quiet]));
    const chain: Record<string, unknown> = { maybeSingle: async () => ({ data: null, error: null }) };
    chain.select = chain.eq = () => chain;
    overrides['./supabase-admin'] = { supabaseAdmin: { from: () => chain, rpc: async (_n: string, args: Record<string, unknown>) => { calls.push(args); return { data: { ok: true, handBackId: 'h', requestId: 'r', cents: 5606 }, error: null }; } } };
    overrides['./club-money-reads'] = { schedulePoolInstallments: async () => ({ installments: [], allocations: [], splits }), previewCredit: async () => null };
    overrides['./club-hand-back-reads'] = { billedScheduleRow: () => true, handBackRoom: async () => 5606, commonWeekday: () => 2 };
    overrides['./club-schedule-coach'] = {
      readHandBackScope: (v: unknown) => v, practiceSeries: async () => ({ scheduleId: 'sched', scheduleName: 'Winter dome', series: [], askedSlots: new Set(), tradedEvents: new Set() }),
      scopePractices: () => [{ id: 'ev-1' }], practiceFigures: async () => ({ figures: [figure], row: { allocation_id: 'first', bill_line_id: 'line' } }),
    };
    const lib = billingTestLoader(overrides)('lib/club-hand-back.ts') as { askHandBack: (p: unknown) => Promise<{ ok: boolean; code?: string }> };
    const r = await lib.askHandBack({ org: { id: 'org', slug: 'club' }, teamId: T, teamName: '13U', teamGroupId: null, actorUserId: 'u', event, scope: 'one' });
    return { r, filed: calls[0]?.p_request as Record<string, string> | undefined };
  };
  it('a team billed only by a trade (or a Send correction) is filed under that share', async () => {
    const { r, filed } = await ask([{ allocationId: 'trade-bill', budgetItemId: 'item-t', budgetCategoryId: 'cat-t' }]);
    assert.ok(r.ok, JSON.stringify(r));
    assert.deepEqual([filed?.budgetItemId, filed?.budgetCategoryId, filed?.budgetLineId], ['item-t', 'cat-t', 'line']);
  });
  it('the first bill\'s share is preferred', async () => {
    const { filed } = await ask([{ allocationId: 'trade-bill', budgetItemId: 'item-t', budgetCategoryId: null }, { allocationId: 'first', budgetItemId: 'item-1', budgetCategoryId: null }]);
    assert.equal(filed?.budgetItemId, 'item-1');
  });
  it('no share on any of them is still not billed', async () => assert.equal((await ask([])).r.code, 'not_billed'));
});

describe('gives stored on with trades off: nothing lands, and the sweep ends it (/review 2026-12-01)', () => {
  const slots = [...GIVES, ...OTHERS.slice(0, 1)];
  const orphan = { coach_trades_on: false, coach_gives_on: true };
  const trade = { id: 'trade-1', schedule_id: 'sched', offering_team_id: G, asked_team_id: T, cadence: 'one', state: 'open', kind: 'give', asked_pays_cents: 0 };

  it('an open give is refused on accept and never reaches the step, which reads the second switch alone', async () => {
    const w = load({ slots, switches: orphan, trade });
    const r = await w.lib.acceptTrade({ orgId: 'org', teamId: T, actorUserId: 'u', tradeId: 'trade-1', canMoney: true });
    assert.deepEqual([r.ok, r.code], [false, 'switched_off']);
    assert.equal(w.sentTo('club_schedule_trade_accept'), undefined);
  });
  it('no give is previewed', async () => {
    const r = await load({ slots, switches: orphan }).lib.previewGive('org', G, 'ev-g0', T, 'one', true) as { ok: boolean; code?: string };
    assert.deepEqual([r.ok, r.code], [false, 'switched_off']);
  });
  it('the sweep switches the second off, nobody new as who changed it, and returns what ended for the notices', async () => {
    const w = load({ slots, switches: orphan });
    const ended = await w.lib.sweepTrades({ orgId: 'org', scheduleId: 'sched' });
    assert.deepEqual(w.sentTo('club_schedule_gives_set'), { p_org: 'org', p_schedule: 'sched', p_actor: 'admin', p_on: false });
    assert.deepEqual(ended.map(e => [e.tradeId, e.reason, e.orgId]), [['trade-1', 'switched_off', 'org']]);
  });
});
