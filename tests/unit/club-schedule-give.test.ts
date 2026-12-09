import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  readTradeSwitches, tradeSwitchSteps, askedPaysCents, giveOfferRows, giveTeams, giveWeeks, giveWhy, pairKind, pairRefusal, sideRefusal, tradeCandidates, tradeInstallments, tradeWeeks, trimToRoom,
  type TeamBusy, type TradePractice, type TradeSlot, type TradeWorld,
} from '../../lib/club-schedule-trade-rules.ts';
import { CLUB_TRADE_WORDS as CW } from '../../lib/club-schedule-trade-words.ts';
import { paymentPeriods, priceTheBill, slotFigure, type BillSlot, type KeptRates } from '../../lib/club-schedule-bill.ts';
import { slotKeyOf, type Slot } from '../../lib/club-schedule-engine.ts';
import { addCalendarDays, mondayOfDay, zonedWallClockToUtc } from '../../lib/timezone.ts';
import { weekdayOf } from '../../lib/permit-time.ts';
import { billingTestLoader } from './_billing-test-loader.ts';

/**
 * GIVE AND TAKE — THE RULES (Club schedules Stage 5, Session 5B; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Stage 5
 * build prompt, Sessions 5B–5E"). Three kinds of offer (like for like, uneven, give), who may make each (the two switches
 * and the team's money write), what moves (`askedPaysCents`) and when the billed team pays (P1, `tradeInstallments`).
 * Stage 4's like-for-like rules are tests/unit/club-schedule-trade.test.ts; the locked step is tests/sql/.
 */

const GIVER = 'team-15u', TAKER = 'team-13u', OTHER = 'team-9u', KIN = 'venue-dome';
const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;
const NOW = Date.parse(at('2027-01-05', '09:00'));

interface SlotIn { id: string; day: string; start?: string; end?: string; facility?: string; mask?: number; teams: string[]; cents?: number | null }
const slotOf = (s: SlotIn): TradeSlot => {
  const startMs = Date.parse(at(s.day, s.start ?? '18:00')), endMs = Date.parse(at(s.day, s.end ?? '19:30'));
  return { id: s.id, startMs, endMs, venueId: KIN, facilityId: s.facility ?? 'field-1', sectionMask: s.mask ?? 0, teamIds: s.teams, pricedMinutes: (endMs - startMs) / 60_000, cents: s.cents === undefined ? 10800 : s.cents };
};
const practicesFor = (slots: readonly TradeSlot[]): TradePractice[] => slots.flatMap(s => s.teamIds.map(t => ({
  id: `ev-${s.id}-${t}`, teamId: t, programYearId: `season-${t}`, slotId: s.id, status: 'scheduled',
  startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(), venueId: s.venueId, facilityId: s.facilityId,
})));
function worldOf(slotsIn: SlotIn[], o: { billed?: boolean; busy?: Record<string, TeamBusy[]>; kept?: (team: string, slot: TradeSlot) => boolean; seasons?: Record<string, string | null> } = {}): TradeWorld {
  const slots = slotsIn.map(slotOf);
  return {
    nowMs: NOW, billed: o.billed ?? true,
    slots: new Map(slots.map(s => [s.id, s])),
    practices: practicesFor(slots),
    unsentSlotIds: new Set(), handBacks: [], openSlotIds: new Set(), openEventIds: new Set(),
    liveSeason: t => (o.seasons && t in o.seasons ? o.seasons[t] : `season-${t}`),
    busy: t => [...(o.busy?.[t] ?? []), ...slots.filter(s => s.teamIds.includes(t)).map(s => ({ id: `ev-${s.id}-${t}`, startMs: s.startMs, endMs: s.endMs }))],
    keptOut: o.kept ?? (() => false),
  };
}
const ev = (w: TradeWorld, slotId: string, team: string) => w.practices.find(p => p.slotId === slotId && p.teamId === team)!;

/** The drawing's season: 15U AAA's Tuesdays at 6:00, $108.00 each; 13U AAA's Thursdays; 9U A's one-hour Saturday ($72.00). */
const TUESDAYS = ['2027-01-26', '2027-02-02', '2027-02-09', '2027-02-16'].map((day, i) => ({ id: `tue${i}`, day, teams: [GIVER] }));
const THURSDAYS = ['2027-01-21', '2027-01-28', '2027-02-04', '2027-02-11', '2027-02-18'].map((day, i) => ({ id: `thu${i}`, day, facility: 'field-2', teams: [TAKER] }));
const SATURDAY = { id: 'sat', day: '2027-01-30', start: '09:00', end: '10:00', teams: [OTHER], cents: 7200 };
const GIVES_ON = { like: true, uneven: true, give: true, money: true };

describe('three kinds of offer (the 5B–5E rules; Ask 1 B, Ask 8 A)', () => {
  const w = worldOf([...TUESDAYS, ...THURSDAYS, SATURDAY]);
  it('a pair that differs in length or price is uneven; the same is like for like', () => {
    assert.equal(pairKind(w, ev(w, 'tue0', GIVER), ev(w, 'sat', OTHER)), 'uneven');
    assert.equal(pairKind(w, ev(w, 'tue0', GIVER), ev(w, 'thu0', TAKER)), 'like');
  });
  it('without the second switch, an uneven pair is refused as today (not like for like)', () =>
    assert.equal(pairRefusal(w, ev(w, 'tue0', GIVER), ev(w, 'sat', OTHER)), 'not_like_for_like'));
  it('with it, an uneven pair can trade', () => assert.equal(pairRefusal(w, ev(w, 'tue0', GIVER), ev(w, 'sat', OTHER), GIVES_ON), null));
  // The rule underneath still reads the two apart; the club's switches can't produce this (`readTradeSwitches`).
  it('where like for like is not allowed, a like-for-like pair is refused', () =>
    assert.equal(pairRefusal(w, ev(w, 'tue0', GIVER), ev(w, 'thu0', TAKER), { like: false, uneven: true, give: true }), 'kind_off'));
  it('Ask 3 A: on a billed schedule, an uneven pair needs the team\'s money write', () =>
    assert.equal(pairRefusal(w, ev(w, 'tue0', GIVER), ev(w, 'sat', OTHER), { ...GIVES_ON, money: false }), 'needs_money_access'));
  it('on a schedule with no bill an uneven pair moves no money, so the schedule permission alone will do', () => {
    const u = worldOf([...TUESDAYS, SATURDAY], { billed: false });
    assert.equal(pairRefusal(u, ev(u, 'tue0', GIVER), ev(u, 'sat', OTHER), { ...GIVES_ON, money: false }), null);
  });
  it('a coach without money write keeps today\'s list: like for like only', () => {
    const list = tradeCandidates(w, ev(w, 'tue0', GIVER), { ...GIVES_ON, money: false }).map(p => p.slotId);
    assert.ok(list.includes('thu0') && !list.includes('sat'));
    assert.ok(tradeCandidates(w, ev(w, 'tue0', GIVER), GIVES_ON).some(p => p.slotId === 'sat'));
  });
});

describe('the weeks of an uneven offer', () => {
  // 9U A has a one-hour Saturday at 9:00 every week but one, which runs 90 minutes (like for like with the Tuesday).
  const sats = ['2027-01-30', '2027-02-06', '2027-02-13', '2027-02-20'].map((day, i) =>
    ({ id: `sat${i}`, day, start: '09:00', end: i === 1 ? '10:30' : '10:00', teams: [OTHER], cents: i === 1 ? 10800 : 7200 }));
  const sat90 = sats.map(s => ({ ...s, end: '10:30', cents: 10800 }));
  it('picked from an uneven pair, every week that passes the other checks is in it, alike or not', () => {
    const w = worldOf([...TUESDAYS, ...sats]);
    const r = tradeWeeks(w, ev(w, 'tue0', GIVER), ev(w, 'sat0', OTHER), 'weekly', GIVES_ON);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.kind, 'uneven');
    assert.deepEqual(r.pairs.map(p => p.take.slotId), ['sat0', 'sat1', 'sat2', 'sat3']);
    assert.equal(askedPaysCents(w, r.pairs), 4 * 10800 - (3 * 7200 + 10800));
  });
  it('picked from a like pair, Stage 4\'s rule: an unalike week is left out, and the offer is like for like', () => {
    const w = worldOf([...TUESDAYS, ...sat90.map((s, i) => (i === 2 ? sats[2] : s))]);
    const r = tradeWeeks(w, ev(w, 'tue0', GIVER), ev(w, 'sat0', OTHER), 'weekly', GIVES_ON);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.kind, 'like');
    assert.deepEqual(r.pairs.map(p => p.take.slotId), ['sat0', 'sat1', 'sat3']);
    assert.deepEqual(r.leftOut.map(x => x.reason), ['not_like_for_like']);
    assert.equal(askedPaysCents(w, r.pairs), 0);
  });
});

describe('what moves (T2: the same cents on both sides, at the bill\'s kept figure)', () => {
  it('a give moves the practice\'s own figure', () => {
    const w = worldOf(TUESDAYS);
    assert.equal(askedPaysCents(w, [{ give: ev(w, 'tue0', GIVER) }]), 10800);
  });
  it('an uneven trade moves the difference, either way', () => {
    const w = worldOf([...TUESDAYS, SATURDAY]);
    assert.equal(askedPaysCents(w, [{ give: ev(w, 'tue0', GIVER), take: ev(w, 'sat', OTHER) }]), 3600);
    assert.equal(askedPaysCents(w, [{ give: ev(w, 'sat', OTHER), take: ev(w, 'tue0', GIVER) }]), -3600);
  });
  it('a schedule with no bill moves nothing', () => {
    const w = worldOf(TUESDAYS, { billed: false });
    assert.equal(askedPaysCents(w, [{ give: ev(w, 'tue0', GIVER) }]), 0);
  });
});

describe('give a practice: who can take it (drawing tab 2)', () => {
  const base = [...TUESDAYS, ...THURSDAYS];
  it('a team free then, with a running season, on a field open to it, can take it', () =>
    assert.equal(giveWhy(worldOf(base), ev(worldOf(base), 'tue0', GIVER), TAKER, GIVES_ON), null));
  it('without the second switch, no give', () => {
    const w = worldOf(base);
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER)?.code, 'kind_off');
  });
  it('Ask 3 A: on a billed schedule a give needs the team\'s money write; unbilled it does not', () => {
    const w = worldOf(base);
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, { ...GIVES_ON, money: false })?.code, 'needs_money_access');
    const u = worldOf(base, { billed: false });
    assert.equal(giveWhy(u, ev(u, 'tue0', GIVER), TAKER, { ...GIVES_ON, money: false }), null);
  });
  it('a team with something else then is not offered it', () => {
    const busy = { [TAKER]: [{ id: 'game', startMs: Date.parse(at('2027-01-26', '18:30')), endMs: Date.parse(at('2027-01-26', '20:00')) }] };
    const w = worldOf(base, { busy });
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON)?.code, 'busy');
  });
  it('a field kept for another group is not offered', () => {
    const w = worldOf(base, { kept: t => t === TAKER });
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON)?.code, 'kept_out');
  });
  it('a team with no running season can\'t take it', () => {
    const w = worldOf(base, { seasons: { [TAKER]: null } });
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON)?.code, 'season_closed');
  });
  it('a team can\'t be given its own practice', () => {
    const w = worldOf(base);
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), GIVER, GIVES_ON)?.code, 'same_team');
  });
  it('the list names the teams that could take it, and counts the ones that can\'t', () => {
    const busy = { [OTHER]: [{ id: 'g', startMs: Date.parse(at('2027-01-26', '18:00')), endMs: Date.parse(at('2027-01-26', '19:00')) }] };
    const w = worldOf(base, { busy });
    assert.deepEqual(giveTeams(w, ev(w, 'tue0', GIVER), [GIVER, TAKER, OTHER, 'team-16u'], GIVES_ON), { teams: [TAKER, 'team-16u'], cant: 1 });
  });
  it('a practice that can\'t be given lists nobody', () => {
    const w = worldOf(base);
    const started = { ...ev(w, 'tue0', GIVER), startsAt: new Date(NOW - 60_000).toISOString() };
    assert.equal(giveTeams(w, started, [TAKER], GIVES_ON).teams.length, 0);
  });
});

describe('the weeks of a give, and what its offer records', () => {
  it('every week: the giving team\'s practice at that weekday and clock; a week the taker can\'t take is named', () => {
    const busy = { [TAKER]: [{ id: 'g', startMs: Date.parse(at('2027-02-09', '18:00')), endMs: Date.parse(at('2027-02-09', '20:00')) }] };
    const w = worldOf([...TUESDAYS, ...THURSDAYS], { busy });
    const r = giveWeeks(w, ev(w, 'tue0', GIVER), TAKER, 'weekly', GIVES_ON);
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.deepEqual(r.gives.map(g => g.give.slotId), ['tue0', 'tue1', 'tue3']);
    assert.deepEqual(r.leftOut, [{ week: 2, day: '2027-02-09', reason: 'busy', teamId: TAKER }]);
    assert.equal(askedPaysCents(w, r.gives), 3 * 10800);
  });
  it('a week the giving team has no practice is no week of the give', () => {
    const w = worldOf(TUESDAYS.filter(t => t.id !== 'tue1'));
    const r = giveWeeks(w, ev(w, 'tue0', GIVER), TAKER, 'weekly', GIVES_ON);
    assert.ok(r.ok && r.gives.length === 3 && r.leftOut.length === 0);
  });
  it('the chosen practice itself refusing refuses the give', () => {
    const w = worldOf(TUESDAYS, { kept: () => true });
    assert.deepEqual(giveWeeks(w, ev(w, 'tue0', GIVER), TAKER, 'one', GIVES_ON), { ok: false, refusal: 'kept_out' });
  });
  it('the offer records the giving side only, with each practice\'s figure', () => {
    const w = worldOf(TUESDAYS);
    const rows = giveOfferRows(w, [{ week: 0, give: ev(w, 'tue0', GIVER) }]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].side, 'offered');
    assert.equal(rows[0].cents, 10800);
    assert.equal(rows[0].slotTeams, 1);
  });
});

describe('R1 (the close): a give BRINGS BACK the taker\'s cancelled practice on the slot (mig 574, /dba ruling 3)', () => {
  // G's worked-on Tuesdays went to T and stayed on G's schedule as cancelled; T now gives them back.
  const slots = TUESDAYS.map(t => ({ ...t, teams: [TAKER] }));
  const withOld = (w: TradeWorld, status: string): TradeWorld => ({ ...w, practices: [...w.practices,
    ...slots.map(s => ({ ...ev(w, s.id, TAKER), id: `old-${s.id}`, teamId: GIVER, programYearId: `season-${GIVER}`, status }))] });
  const w = withOld(worldOf(slots), 'cancelled');
  it('a give back is allowed, one practice or every week', () => {
    assert.equal(giveWhy(w, ev(w, 'tue0', TAKER), GIVER, GIVES_ON), null);
    const r = giveWeeks(w, ev(w, 'tue0', TAKER), GIVER, 'weekly', GIVES_ON);
    assert.ok(r.ok && r.gives.length === 4 && r.leftOut.length === 0);
    assert.ok(giveTeams(w, ev(w, 'tue0', TAKER), [GIVER], GIVES_ON).teams.includes(GIVER));
  });
  it('a practice of the taker\'s that is still on is refused', () => {
    const live = withOld(worldOf(slots), 'scheduled');
    assert.equal(giveWhy(live, ev(live, 'tue0', TAKER), GIVER, GIVES_ON)?.code, 'leftover');
  });
  it('a trade, like or uneven, still refuses a cancelled one (it moves practices in place)', () => {
    for (const take of [{ ...THURSDAYS[0] }, { ...SATURDAY, teams: [GIVER] }]) {
      const mine = { ...take, teams: [GIVER] };
      const t = withOld(worldOf([...slots, mine]), 'cancelled');
      assert.equal(pairRefusal(t, ev(t, 'tue0', TAKER), ev(t, mine.id, GIVER), GIVES_ON), 'leftover', mine.id);
    }
  });
});

describe('R3 (ruled 1A): the offered figure is trimmed to the credited team\'s room, by no more than a cent a row', () => {
  it('past the room by a cent a row or less: the room, either way round', () => {
    assert.equal(trimToRoom(21600, 21599, 2), 21599);
    assert.equal(trimToRoom(21600, 21598, 2), 21598);
    assert.equal(trimToRoom(-21600, 21599, 2), -21599);
  });
  it('past it by more, with no room, or within it: unchanged', () => {
    assert.equal(trimToRoom(21600, 21597, 2), 21600);
    assert.equal(trimToRoom(2, 0, 2), 2);
    assert.equal(trimToRoom(21600, 21600, 2), 21600);
    assert.equal(trimToRoom(21600, 99999, 2), 21600);
  });
  const periods = paymentPeriods('monthly', { firstDue: '2027-01-01', dates: null, lastDay: '2027-03-20' });
  const items = [{ day: '2027-02-09', cents: 10800 }, { day: '2027-03-02', cents: 2 }];
  it('the excess comes off the last payment', () =>
    assert.deepEqual(tradeInstallments(items.map(i => ({ ...i, cents: 10800 })), periods, '2027-01-05', 21598),
      [{ installmentNumber: 1, amount: 108, dueDate: '2027-02-01' }, { installmentNumber: 2, amount: 107.98, dueDate: '2027-03-01' }]));
  it('a last payment it empties is left off', () =>
    assert.deepEqual(tradeInstallments(items, periods, '2027-01-05', 10800), [{ installmentNumber: 1, amount: 108, dueDate: '2027-02-01' }]));
});

describe('R15: a weekly uneven offer and the money write are judged on the net', () => {
  // Every pair is 90 minutes ($108.00) or an hour ($72.00). The chosen pair is uneven by its part of the field only.
  const run = (id: string, day: string, long: boolean, team: string) =>
    ({ id, day, end: long ? '19:30' : '19:00', teams: [team], cents: long ? 10800 : 7200, facility: team === GIVER ? 'field-1' : 'field-2' });
  const weekly = (long: { a: boolean[]; b: boolean[] }, money: boolean) => {
    const mine = ['2027-01-26', '2027-02-02', '2027-02-09'].map((day, i) => run(`a${i}`, day, long.a[i], GIVER));
    const theirs = ['2027-01-28', '2027-02-04', '2027-02-11'].map((day, i) => ({ ...run(`b${i}`, day, long.b[i], TAKER), ...(i === 0 ? { mask: 1 } : {}) }));
    const w = worldOf([...mine, ...theirs]);
    const r = tradeWeeks(w, ev(w, 'a0', GIVER), ev(w, 'b0', TAKER), 'weekly', { ...GIVES_ON, money });
    assert.ok(r.ok);
    return { w, r: r as Extract<typeof r, { ok: true }> };
  };
  it('weeks that differ but net to nothing all stay, without the money write', () => {
    // Week 1 moves $36.00 one way, week 2 the other.
    const { w, r } = weekly({ a: [true, true, false], b: [true, false, true] }, false);
    assert.equal(r.pairs.length, 3);
    assert.equal(askedPaysCents(w, r.pairs), 0);
  });
  it('weeks that together move money are left out for a coach without it, so the offer moves none', () => {
    const long = { a: [true, true, true], b: [true, false, false] };
    const { w, r } = weekly(long, false);
    assert.deepEqual(r.pairs.map(p => p.week), [0]);
    assert.deepEqual(r.leftOut.map(x => [x.week, x.reason]), [[1, 'needs_money_access'], [2, 'needs_money_access']]);
    assert.equal(askedPaysCents(w, r.pairs), 0);
    assert.equal(weekly(long, true).r.pairs.length, 3);
  });
});

describe('P1: when the billed team pays (ruled 2026-11-30)', () => {
  // Payments every month from Jan 1: Jan 1, Feb 1, Mar 1.
  const periods = paymentPeriods('monthly', { firstDue: '2027-01-01', dates: null, lastDay: '2027-03-20' });
  it('a practice keeps the plan\'s date for it, as Send the changes does', () =>
    assert.deepEqual(tradeInstallments([{ day: '2027-02-09', cents: 10800 }], periods, '2027-01-05'),
      [{ installmentNumber: 1, amount: 108, dueDate: '2027-02-01' }]));
  it('a March practice is due Mar 1, not Feb 1 (the literal Ask 5 B would have billed it early)', () =>
    assert.deepEqual(tradeInstallments([{ day: '2027-03-09', cents: 10800 }], periods, '2027-01-05'),
      [{ installmentNumber: 1, amount: 108, dueDate: '2027-03-01' }]));
  it('only a date already passed moves, to the next payment date still ahead', () =>
    assert.deepEqual(tradeInstallments([{ day: '2027-01-26', cents: 10800 }], periods, '2027-01-05'),
      [{ installmentNumber: 1, amount: 108, dueDate: '2027-02-01' }]));
  it('a date that is today has not passed', () =>
    assert.equal(tradeInstallments([{ day: '2027-02-09', cents: 100 }], periods, '2027-02-01')[0].dueDate, '2027-02-01'));
  it('no payment date ahead: due 14 days after the accept', () =>
    assert.deepEqual(tradeInstallments([{ day: '2027-03-09', cents: 10800 }], periods, '2027-03-05'),
      [{ installmentNumber: 1, amount: 108, dueDate: '2027-03-19' }]));
  it('a weekly give: practices in one period are one payment; each period its own', () =>
    assert.deepEqual(tradeInstallments([
      { day: '2027-01-26', cents: 10800 }, { day: '2027-02-02', cents: 10800 }, { day: '2027-02-09', cents: 10800 }, { day: '2027-03-02', cents: 10800 },
    ], periods, '2027-01-05'), [
      { installmentNumber: 1, amount: 324, dueDate: '2027-02-01' },
      { installmentNumber: 2, amount: 108, dueDate: '2027-03-01' },
    ]));
  it('an uneven run netting below zero in a week is one payment, on its first date', () =>
    assert.deepEqual(tradeInstallments([{ day: '2027-02-02', cents: 5000 }, { day: '2027-03-02', cents: -1000 }], periods, '2027-01-05'),
      [{ installmentNumber: 1, amount: 40, dueDate: '2027-02-01' }]));
  it('nothing to pay, no payments', () => assert.deepEqual(tradeInstallments([{ day: '2027-02-02', cents: 0 }], periods, '2027-01-05'), []));
});

// ── THE REQUIRED MONEY TESTS (the 5B–5E build prompt): a rate that does not divide evenly and a team with an unsent club
// change elsewhere. Send the changes' own planning and money (`planChanges`, `changesMoney`), the database stubbed out, as
// tests/unit/club-schedule-trade.test.ts runs them. A give moves each team's baseline by exactly the slot's figure (the step,
// mig 574 — the trade's money row's team_values); here the baseline is moved the same way. ⚖ Owner 2026-11-30 ("Accept the
// cent"): a team Send re-measures can land a rounding cent differently than without the give — asserted within one cent;
// a team it does not re-measure is billed nothing, exactly. ──

const dbStub = new Proxy({}, { get: () => () => { throw new Error('no database in this test'); } });
const send = billingTestLoader({ './supabase-admin': { supabaseAdmin: dbStub }, '@/lib/supabase-admin': { supabaseAdmin: dbStub } })('lib/club-schedule-send.ts') as {
  planChanges: (c: unknown, practices: unknown[]) => { byTeam: Map<string, unknown[]>; inserts: { teamId: string }[]; retire: string[]; updates: unknown[] };
  changesMoney: (c: unknown, plan: unknown, kept: KeptRates, before: Record<string, number>, handBacks: unknown[], o: { periods: unknown[]; today: string }) => {
    now: Map<string, number>; correction: { gains: Map<string, number>; losses: Map<string, number> };
  };
};

// $37.37 an hour of a full field: 62.28333… cents a minute — a rate that divides nothing evenly.
const MPERMIT = 'permit-dome', MHOUR = 37.37, MTEAMS = [GIVER, TAKER, OTHER];
const mslot = (id: string, day: string, facilityId: string, start: string, end: string, teams: string[]) => {
  const startMs = Date.parse(at(day, start)), endMs = Date.parse(at(day, end));
  const weekday = weekdayOf(day);
  const s: Slot = {
    key: slotKeyOf(KIN, facilityId, startMs), venueId: KIN, facilityId, blockIndex: 0, day, weekday, week: mondayOfDay(day),
    startClock: start, endClock: end, startMs, endMs, pos: `${weekday}|${start}|${KIN}|${facilityId}`, prime: false, weight: 1, permitId: MPERMIT,
  };
  return { id, s, teams };
};
type MSlot = ReturnType<typeof mslot>;
const contextOf = (rows: MSlot[]) => ({
  orgId: 'org', orgName: 'Club', orgSlug: 'club', senderId: 'u', senderEmail: null, loaded: { row: { ends_on: '2027-06-30' } },
  teams: MTEAMS.map(id => ({ id, name: id, groupId: null, groupName: null, color: null, groupOrder: 0, season: { id: `season-${id}`, name: '2027' } })),
  places: { byVenue: new Map([[KIN, ['f1', 'f2', 'f3']]]), order: new Map(), venueName: new Map([[KIN, 'Dome']]), facilityName: new Map([['f1', 'Field 1'], ['f2', 'Field 2'], ['f3', 'Field 3']]), sectionsOf: new Map() },
  slots: rows.map(r => r.s),
  assignments: new Map(rows.map(r => [r.s.key, r.teams])),
  slotIdOf: new Map(rows.map(r => [r.s.key, r.id])),
  weightOf: () => 1,
  prices: { hourOf: () => MHOUR, priceKeyOf: (p: string | null) => p, weightOf: () => 1 },
  venueAddress: new Map(),
});
/** The practices as they stand. A give retires the giver's practice and writes the taker a new one (mig 574), so each
 *  practice's id here is its slot's and team's. */
const practicesOf = (rows: MSlot[]) => rows.flatMap(r => r.teams.map(t => ({
  id: `ev-${r.id}-${t}`, team_id: t, program_year_id: `season-${t}`, club_schedule_slot_id: r.id,
  status: 'scheduled', starts_at: new Date(r.s.startMs).toISOString(), ends_at: new Date(r.s.endMs).toISOString(),
})));

describe('the required money tests: a give, then an unrelated club change sent', () => {
  // As sent: G (15U AAA) two Tuesdays, T (13U AAA) two Thursdays, U (9U A) a Saturday hour.
  const SENT = [
    mslot('g1', '2027-05-11', 'f1', '18:00', '19:30', [GIVER]), mslot('g2', '2027-05-18', 'f1', '18:00', '19:30', [GIVER]),
    mslot('t1', '2027-05-13', 'f2', '18:00', '19:30', [TAKER]), mslot('t2', '2027-05-20', 'f2', '18:00', '19:30', [TAKER]),
    mslot('u1', '2027-05-15', 'f3', '09:00', '10:00', [OTHER]),
  ];
  const bs = (rows: MSlot[]): BillSlot[] => rows.map(r => ({ day: r.s.day, startMs: r.s.startMs, endMs: r.s.endMs, weight: 1, teamIds: r.teams, permitId: MPERMIT }));
  const b = priceTheBill(bs(SENT), { hourOf: () => MHOUR, mode: 'one_rate', amount: null, teamOrder: MTEAMS })!;
  const first = Object.fromEntries(b.shares) as Record<string, number>;
  const kept: KeptRates = { scale: b.rate, byPermit: b.rates };
  const rate = b.rates.get(MPERMIT)!;
  // The give's figure: the slot's own, at the kept rate (lib/club-schedule-trade.ts reads it the same way).
  const figure = (r: MSlot) => slotFigure({ startMs: r.s.startMs, endMs: r.s.endMs, weight: 1, teams: 1, scale: rate }).cents;
  const f = figure(SENT[0]);
  const periods = paymentPeriods('monthly', { firstDue: '2027-05-01', dates: null, lastDay: '2027-06-30' });
  const total = (v: Record<string, number>) => Object.values(v).reduce((x, y) => x + y, 0);
  /** The holders after `gives` ([slot, to]); then the club's own change `extra`, and Send the changes, from `before`. */
  const sendAfter = (gives: [string, string][], before: Record<string, number>, extra: MSlot[]) => {
    const rows = SENT.map(r => ({ ...r, teams: [...r.teams] }));
    for (const [slot, to] of gives) rows.find(r => r.id === slot)!.teams = [to];
    const now = contextOf([...rows, ...extra]);
    const plan = send.planChanges(now, practicesOf(rows));
    return { plan, money: send.changesMoney(now, plan, kept, before, [], { periods, today: '2027-05-02' }) };
  };
  const moved = (base: Record<string, number>, from: string, to: string, cents: number) =>
    ({ ...base, [from]: base[from] - cents, [to]: (base[to] ?? 0) + cents });
  // The club's unsent change elsewhere: a second Saturday for U, made before the give and sent after it.
  const uExtra = mslot('u2', '2027-05-22', 'f3', '09:00', '10:00', [OTHER]);
  const gExtra = mslot('g3', '2027-05-25', 'f1', '18:00', '19:30', [GIVER]);

  it('the rate does not divide evenly (the test means something)', () => {
    assert.notEqual(Math.round(rate * 1e6) % 1e6, 0);
    assert.notEqual(f % 100, 0);
  });
  it('the give itself: the club\'s total (billed less credited less owed back) is unchanged to the cent', () =>
    assert.equal(total(moved(first, GIVER, TAKER, f)), total(first)));
  it('the give reads as no change: Send plans only the club\'s own change', () => {
    const { plan } = sendAfter([['g1', TAKER]], moved(first, GIVER, TAKER, f), [uExtra]);
    assert.deepEqual([...plan.byTeam.keys()], [OTHER]);
    assert.equal(plan.updates.length, 0);
    assert.deepEqual(plan.retire, []);
  });
  it('an unrelated change sent after a give bills only that change: neither the giver nor the taker is billed or credited again', () => {
    const { money } = sendAfter([['g1', TAKER]], moved(first, GIVER, TAKER, f), [uExtra]);
    assert.deepEqual([...money.correction.gains.keys()], [OTHER]);
    assert.equal(money.correction.losses.size, 0);
    const without = sendAfter([], first, [uExtra]).money.correction.gains.get(OTHER)!;
    assert.ok(Math.abs(money.correction.gains.get(OTHER)! - without) <= 1, 'the ruled cent, at most');
  });
  it('a club change to the GIVER sent after a give bills the giver that change only, within the ruled cent; the taker nothing', () => {
    const { money } = sendAfter([['g1', TAKER]], moved(first, GIVER, TAKER, f), [gExtra]);
    assert.deepEqual([...money.correction.gains.keys()], [GIVER]);
    assert.equal(money.correction.losses.size, 0);
    assert.ok(Math.abs(money.correction.gains.get(GIVER)! - figure(gExtra)) <= 1, `billed ${money.correction.gains.get(GIVER)} for a ${figure(gExtra)} practice`);
  });
  it('left unmoved, the baseline would bill the taker the given practice again — why the step moves it', () => {
    const tExtra = mslot('t3', '2027-05-27', 'f2', '18:00', '19:30', [TAKER]);
    const { money } = sendAfter([['g1', TAKER]], first, [tExtra]);
    assert.ok(Math.abs(money.correction.gains.get(TAKER)! - (f + figure(tExtra))) <= 1);
  });
  it('a give back: the baseline returns to the cent, and the next change bills exactly as if nothing had moved', () => {
    const back = moved(moved(first, GIVER, TAKER, f), TAKER, GIVER, f);
    assert.deepEqual(back, first);
    assert.deepEqual([...sendAfter([], back, [gExtra]).money.correction.gains], [...sendAfter([], first, [gExtra]).money.correction.gains]);
  });
  it('an uneven trade: the difference moves both ways, the club\'s total unchanged; a later change to the payer bills only it', () => {
    const fu = figure(SENT[4]);
    // T's 90 minutes for U's hour: U pays the difference (T's bill goes down by the same).
    const after = moved(first, TAKER, OTHER, f - fu);
    assert.equal(total(after), total(first));
    const rows = SENT.map(r => ({ ...r, teams: r.id === 't1' ? [OTHER] : r.id === 'u1' ? [TAKER] : [...r.teams] }));
    const now = contextOf([...rows, uExtra]);
    // Moved in place (mig 567): each practice keeps its own id on the slot it moved to.
    const ids = new Map([['t1', `ev-u1-${OTHER}`], ['u1', `ev-t1-${TAKER}`]]);
    const practices = practicesOf(rows).map(p => ({ ...p, id: ids.get(p.club_schedule_slot_id) ?? p.id }));
    const plan = send.planChanges(now, practices);
    const money = send.changesMoney(now, plan, kept, after, [], { periods, today: '2027-05-02' });
    assert.deepEqual([...plan.byTeam.keys()], [OTHER]);
    assert.equal(money.correction.losses.size, 0);
    assert.ok(Math.abs(money.correction.gains.get(OTHER)! - figure(uExtra)) <= 1);
  });
});

describe('R3: after a TRIMMED give and give back, a later Send moves no cent beyond the club\'s own change', () => {
  // G (15U AAA) gives its whole share of N weekly Tuesdays to T, which holds nothing else; T then gives them all back.
  // Each slot's figure is rounded on its own, a share once. Send re-measures a team only when the club changes its time,
  // so the club's change here is one more 90-minute practice ($56.06) for that team.
  const periods = paymentPeriods('monthly', { firstDue: '2027-05-01', dates: null, lastDay: '2027-12-31' });
  const season = (weeks: number) => {
    const sent = Array.from({ length: weeks }, (_, i) => mslot(`g${i}`, addCalendarDays('2027-05-04', 7 * i), 'f1', '18:00', '19:30', [GIVER]));
    const bs: BillSlot[] = sent.map(r => ({ day: r.s.day, startMs: r.s.startMs, endMs: r.s.endMs, weight: 1, teamIds: r.teams, permitId: MPERMIT }));
    const b = priceTheBill(bs, { hourOf: () => MHOUR, mode: 'one_rate', amount: null, teamOrder: MTEAMS })!;
    const share = b.shares.get(GIVER)!;
    const full = sent.reduce((n, r) => n + slotFigure({ startMs: r.s.startMs, endMs: r.s.endMs, weight: 1, teams: 1, scale: b.rates.get(MPERMIT)! }).cents, 0);
    return { sent, share, full, kept: { scale: b.rate, byPermit: b.rates } as KeptRates };
  };
  type Base = Record<string, number>;
  /** The step's baseline (mig 574; tests/sql/coach-gives-fixture.sql case 13 holds it): the billed team up by the money,
   *  the credited team down by the rows' full figure, never below 0. */
  const step = (v: Base, payer: string, payee: string, money: number, full: number): Base =>
    ({ ...v, [payer]: (v[payer] ?? 0) + money, [payee]: Math.max(0, (v[payee] ?? 0) - full) });
  /** The club adds a practice for `team`, which then holds `holder`'s side of the season, and sends the change. */
  const clubAdds = (s: ReturnType<typeof season>, holder: string, team: string, before: Base) => {
    const rows = s.sent.map(r => ({ ...r, teams: [holder] }));
    const now = contextOf([...rows, mslot('x', '2027-11-25', 'f1', '18:00', '19:30', [team])]);
    const plan = send.planChanges(now, practicesOf(rows));
    const m = send.changesMoney(now, plan, s.kept, before, [], { periods, today: '2027-05-02' });
    return { gains: Object.fromEntries(m.correction.gains), losses: Object.fromEntries(m.correction.losses) };
  };
  for (const [weeks, share, full] of [[3, 16817, 16818], [10, 56055, 56060], [20, 112110, 112120]]) {
    const s = season(weeks);
    const money = trimToRoom(s.full, s.share, weeks);
    const given = step({ [GIVER]: s.share }, TAKER, GIVER, money, s.full);
    // The give back: the room is what the taker was billed, so the same trim.
    const backMoney = trimToRoom(s.full, money, weeks);
    const back = step(given, GIVER, TAKER, backMoney, s.full);
    const only = (team: string) => ({ gains: { [team]: 5606 }, losses: {} });
    it(`${weeks} weeks: share ${share}, slots ${full}; both ways the money is the share`, () => {
      assert.deepEqual([s.share, s.full, money, backMoney], [share, full, share, share]);
      assert.deepEqual([given, back], [{ [GIVER]: 0, [TAKER]: share }, { [GIVER]: share, [TAKER]: 0 }]);
    });
    it(`${weeks} weeks, given: the payer and the giver are each billed the club's change alone`, () => {
      assert.deepEqual(clubAdds(s, TAKER, TAKER, given), only(TAKER));
      assert.deepEqual(clubAdds(s, TAKER, GIVER, given), only(GIVER));
    });
    it(`${weeks} weeks, given back: each is billed the club's change alone`, () => {
      assert.deepEqual(clubAdds(s, GIVER, GIVER, back), only(GIVER));
      assert.deepEqual(clubAdds(s, GIVER, TAKER, back), only(TAKER));
    });
    it(`${weeks} weeks: raised by the rows' full figure instead, the payer would be handed cents it never paid`, () =>
      assert.equal(clubAdds(s, TAKER, TAKER, step({ [GIVER]: s.share }, TAKER, GIVER, s.full, s.full)).gains[TAKER], 5606 - (full - share)));
  }
});

describe('the hand-back cases for a give (Ask 6 A, as Stage 4)', () => {
  const w0 = worldOf(TUESDAYS);
  it('case 1: a practice in a waiting money-back ask can\'t be given until it is withdrawn', () => {
    const w = { ...w0, handBacks: [{ slotId: 'tue0', teamId: GIVER, state: 'waiting', handedBack: false, waiting: true }] };
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON)?.code, 'waiting_ask');
  });
  it('case 3: never given to a team that handed that time back and still pays for it', () => {
    for (const state of ['landed', 'accepted']) {
      const w = { ...w0, handBacks: [{ slotId: 'tue0', teamId: TAKER, state, handedBack: true, waiting: false }] };
      assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON)?.code, 'handed_back');
    }
  });
  it('case 2: a time the giver handed back and took back can be given (its old record closes in the step)', () => {
    const w = { ...w0, handBacks: [{ slotId: 'tue0', teamId: GIVER, state: 'landed', handedBack: true, waiting: false }] };
    assert.equal(giveWhy(w, ev(w, 'tue0', GIVER), TAKER, GIVES_ON), null);
  });
});

describe('the second switch is an add-on to the first (owner 2026-12-01)', () => {
  const off = { trades: false, gives: false };
  const on = { trades: true, gives: false };
  it('a row never reads gives on with trades off', () => {
    assert.deepEqual(readTradeSwitches({ coach_trades_on: false, coach_gives_on: true }), off);
    assert.deepEqual(readTradeSwitches({ coach_trades_on: true, coach_gives_on: true }), { trades: true, gives: true });
    assert.deepEqual(readTradeSwitches(null), off);
  });
  it('gives can\'t be turned on while trades are off', () => assert.equal(tradeSwitchSteps('gives', true, off), null));
  it('gives on never writes trades, so it can\'t undo another admin\'s "off"', () =>
    assert.deepEqual(tradeSwitchSteps('gives', true, on), [['gives', true]]));
  it('trades off turns both off, gives first', () =>
    assert.deepEqual(tradeSwitchSteps('trades', false, { trades: true, gives: true }), [['gives', false], ['trades', false]]));
  it('trades coming on never brings gives with it', () =>
    assert.deepEqual(tradeSwitchSteps('trades', true, off), [['gives', false], ['trades', true]]));
  it('gives off leaves trades alone', () =>
    assert.deepEqual(tradeSwitchSteps('gives', false, { trades: true, gives: true }), [['gives', false]]));
  it('turning trades off asks once, counting every open offer', () => {
    assert.equal(CW.offBody(2, true), '2 open offers end, and both teams’ coaches are told. Gives and uneven trades turn off too. Trades and gives already made stay.');
    assert.equal(CW.offBody(0, true), 'Coaches can no longer offer trades or gives on this schedule. Gives and uneven trades turn off too. Trades and gives already made stay.');
    assert.equal(CW.offBody(1, false), '1 open offer ends, and both teams’ coaches are told. Trades already made stay.');
  });
});

describe('C1 (Scheduling simplicity pass, owner 2026-12-08; mig 619): a cancelled practice is given, never traded', () => {
  const w = worldOf([...TUESDAYS, ...THURSDAYS]);
  const off = ev(w, 'tue0', GIVER);
  (off as { status: string }).status = 'cancelled';
  it('a trade side refuses it', () => {
    assert.equal(sideRefusal(w, off), 'not_a_practice');
    assert.equal(pairRefusal(w, off, ev(w, 'thu0', TAKER), GIVES_ON), 'not_a_practice');
  });
  it('a give takes it, and the taker can have it', () => {
    assert.equal(sideRefusal(w, off, true), null);
    assert.equal(giveWhy(w, off, TAKER, GIVES_ON), null);
    assert.deepEqual(giveTeams(w, off, [GIVER, TAKER], GIVES_ON).teams, [TAKER]);
  });
  it('a live practice reads the same either way', () => assert.equal(sideRefusal(w, ev(w, 'tue1', GIVER), true), sideRefusal(w, ev(w, 'tue1', GIVER))));
});

describe('/review 2026-12-08: a weekly give takes a week its coach cancelled', () => {
  const w = worldOf([...TUESDAYS, ...THURSDAYS]);
  (ev(w, 'tue2', GIVER) as { status: string }).status = 'cancelled';
  it('every Tuesday goes, the cancelled one with them', () => {
    const r = giveWeeks(w, ev(w, 'tue0', GIVER), TAKER, 'weekly', GIVES_ON);
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.gives.map(g => g.give.slotId), ['tue0', 'tue1', 'tue2', 'tue3']);
  });
});
