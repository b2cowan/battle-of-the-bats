import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  leftOutForCoach, likeForLike, pairRefusal, sideRefusal, tradeBreakLines, tradeCandidates, tradeEdits, tradeWeeks, unsentSlotIds, offerRows,
  type TradeHandBack, type TradePractice, type TradeSlot, type TradeWorld, type TeamBusy,
} from '../../lib/club-schedule-trade-rules.ts';
import { slotKeyOf, type Slot } from '../../lib/club-schedule-engine.ts';
import { paymentPeriods, priceTheBill, type BillSlot, type KeptRates } from '../../lib/club-schedule-bill.ts';
import { mondayOfDay, zonedWallClockToUtc } from '../../lib/timezone.ts';
import { weekdayOf } from '../../lib/permit-time.ts';
import { billingTestLoader } from './_billing-test-loader.ts';

/**
 * COACHES TRADE PRACTICES LIKE FOR LIKE (Club schedules Stage 4, Session 4B; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md,
 * "Stage 4 build prompt, Sessions 4B–4E"). The rules are pure (lib/club-schedule-trade-rules.ts); the database half — the
 * locked step, each refusal under the lock, the one-open index and the endings — is tests/sql/coach-trades-fixture.sql.
 */

const AA = 'team-11u-aa', A = 'team-11u-a', B = 'team-13u', KIN = 'venue-kinsmen';
const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;
const NOW = Date.parse(at('2027-05-01', '09:00'));

interface SlotIn { id: string; day: string; start?: string; end?: string; facility?: string | null; mask?: number; teams: string[]; cents?: number | null }
const slotOf = (s: SlotIn): TradeSlot => {
  const startMs = Date.parse(at(s.day, s.start ?? '18:00')), endMs = Date.parse(at(s.day, s.end ?? '19:30'));
  return { id: s.id, startMs, endMs, venueId: KIN, facilityId: s.facility === undefined ? 'diamond-1' : s.facility, sectionMask: s.mask ?? 0, teamIds: s.teams, pricedMinutes: (endMs - startMs) / 60_000, cents: s.cents === undefined ? 4500 : s.cents };
};
/** Each team holding a slot has its practice on it, as sent. */
const practicesFor = (slots: readonly TradeSlot[]): TradePractice[] => slots.flatMap(s => s.teamIds.filter(t => !t.startsWith('house') && !t.startsWith('event:')).map(t => ({
  id: `ev-${s.id}-${t}`, teamId: t, programYearId: `season-${t}`, slotId: s.id, status: 'scheduled',
  startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(), venueId: s.venueId, facilityId: s.facilityId,
})));

function worldOf(slotsIn: SlotIn[], o: Partial<Omit<TradeWorld, 'slots' | 'busy' | 'keptOut'>> & { busy?: Record<string, TeamBusy[]>; kept?: (team: string, slot: TradeSlot) => boolean; extraPractices?: TradePractice[] } = {}): TradeWorld {
  const slots = slotsIn.map(slotOf);
  const busyMap: Record<string, TeamBusy[]> = o.busy ?? {};
  return {
    nowMs: o.nowMs ?? NOW, billed: o.billed ?? true,
    slots: new Map(slots.map(s => [s.id, s])),
    practices: o.practices ?? [...practicesFor(slots), ...(o.extraPractices ?? [])],
    unsentSlotIds: o.unsentSlotIds ?? new Set(),
    handBacks: o.handBacks ?? [],
    openSlotIds: o.openSlotIds ?? new Set(), openEventIds: o.openEventIds ?? new Set(),
    liveSeason: o.liveSeason ?? (t => `season-${t}`),
    // A team's practices are on its schedule too: busy, the pair's own excepted by the rule.
    busy: t => [...(busyMap[t] ?? []), ...slots.filter(s => s.teamIds.includes(t)).map(s => ({ id: `ev-${s.id}-${t}`, startMs: s.startMs, endMs: s.endMs }))],
    keptOut: o.kept ?? (() => false),
  };
}
const ev = (w: TradeWorld, slotId: string, team: string) => w.practices.find(p => p.slotId === slotId && p.teamId === team)!;

/** Tuesdays at 18:00: AA on diamond 1, A on diamond 2, the same length, part and price. */
const TUESDAY = [{ id: 'x', day: '2027-05-11', teams: [AA] }, { id: 'y', day: '2027-05-11', start: '20:00', end: '21:30', facility: 'diamond-2', teams: [A] }];

describe('like for like (Ask 3 B): the same length, part of the field, teams on it and, with a bill, cents', () => {
  const base = slotOf({ id: 'a', day: '2027-05-11', teams: [AA] });
  it('the same slot elsewhere is like for like', () => assert.equal(likeForLike(base, slotOf({ id: 'b', day: '2027-05-12', facility: 'diamond-2', teams: [A] }), true), true));
  it('a side is never a whole field, even at the same price', () => assert.equal(likeForLike(base, slotOf({ id: 'b', day: '2027-05-12', mask: 3, teams: [A] }), true), false));
  it('a side for the other side is', () => assert.equal(likeForLike(slotOf({ id: 'a', day: '2027-05-11', mask: 3, teams: [AA] }), slotOf({ id: 'b', day: '2027-05-11', mask: 12, teams: [A] }), true), true));
  it('a shared slot only for a shared slot', () => {
    assert.equal(likeForLike(base, slotOf({ id: 'b', day: '2027-05-12', teams: [A, B] }), true), false);
    assert.equal(likeForLike(slotOf({ id: 'a', day: '2027-05-11', teams: [AA, B] }), slotOf({ id: 'b', day: '2027-05-12', teams: [A, 'team-x'] }), true), true);
  });
  it('a longer time is not like for like, though a bill priced it the same', () => assert.equal(likeForLike(base, slotOf({ id: 'b', day: '2027-05-12', end: '20:00', teams: [A] }), true), false));
  it('with a bill, a different price is not; with none, price is not asked', () => {
    const dearer = slotOf({ id: 'b', day: '2027-05-12', teams: [A], cents: 6000 });
    assert.equal(likeForLike(base, dearer, true), false);
    assert.equal(likeForLike(base, dearer, false), true);
  });
});

describe('tradeable (Asks 2, 4, 6, 7, 9 A; T6, T8)', () => {
  it('two like-for-like practices of two live teams trade', () => {
    const w = worldOf(TUESDAY);
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), null);
  });
  it('a team never trades with itself', () => {
    const w = worldOf([{ id: 'x', day: '2027-05-11', teams: [AA] }, { id: 'y', day: '2027-05-12', teams: [AA] }]);
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', AA)), 'same_team');
  });
  it('a practice that has started does not trade', () => {
    const w = worldOf(TUESDAY, { nowMs: Date.parse(at('2027-05-11', '18:30')) });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'started');
  });
  it('a practice off the team’s live season does not trade', () => {
    const w = worldOf(TUESDAY, { liveSeason: t => (t === A ? 'season-next' : `season-${t}`) });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'season_closed');
  });
  it('a practice the club moved off its slot, or whose slot the team no longer holds, is not as sent', () => {
    const w = worldOf(TUESDAY);
    const moved = { ...ev(w, 'y', A), startsAt: at('2027-05-11', '20:30') };
    assert.equal(pairRefusal(w, ev(w, 'x', AA), moved), 'not_as_sent');
    const w2 = worldOf(TUESDAY);
    (w2.slots as Map<string, TradeSlot>).set('y', { ...w2.slots.get('y')!, teamIds: [B] });
    assert.equal(pairRefusal(w2, ev(w2, 'x', AA), ev(w2, 'y', A)), 'not_as_sent');
  });
  it('Ask 4 A: a slot with an unsent club change does not trade', () => {
    const w = worldOf(TUESDAY, { unsentSlotIds: new Set(['y']) });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'unsent_change');
  });
  it('Ask 9 A: a practice or slot in another open trade does not, on either side', () => {
    const w = worldOf(TUESDAY, { openEventIds: new Set(['ev-y-team-11u-a']) });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'in_a_trade');
    const w2 = worldOf(TUESDAY, { openSlotIds: new Set(['x']) });
    assert.equal(pairRefusal(w2, ev(w2, 'x', AA), ev(w2, 'y', A)), 'in_a_trade');
  });
  it('T6: a field kept for another group refuses the team it is not kept for', () => {
    const w = worldOf(TUESDAY, { kept: (team, slot) => slot.facilityId === 'diamond-2' && team !== A });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'kept_out');
  });
  it('Ask 7 A: the receiving team busy at that time (a game, a tournament, another schedule) refuses', () => {
    const game = { id: 'game-1', startMs: Date.parse(at('2027-05-11', '20:30')), endMs: Date.parse(at('2027-05-11', '22:00')) };
    const w = worldOf(TUESDAY, { busy: { [AA]: [game] } });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'busy');
  });
  it('the pair’s own practices never make a team busy (a swap at the same hour on two fields)', () => {
    const w = worldOf([{ id: 'x', day: '2027-05-11', teams: [AA] }, { id: 'y', day: '2027-05-11', facility: 'diamond-2', teams: [A] }]);
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), null);
  });
  it('fact 2: the receiving team’s own practice already on that slot (a cancelled one) refuses', () => {
    const w = worldOf(TUESDAY);
    const leftover: TradePractice = { ...ev(w, 'y', A), id: 'old', teamId: AA, programYearId: `season-${AA}`, status: 'cancelled' };
    const w2 = worldOf(TUESDAY, { extraPractices: [leftover] });
    assert.equal(pairRefusal(w2, ev(w2, 'x', AA), ev(w2, 'y', A)), 'leftover');
  });
  it('the receiving team already on that slot with no practice of its own there refuses (never a second holder)', () => {
    const shared: SlotIn[] = [{ id: 'x', day: '2027-05-11', teams: [AA, B] }, { id: 'y', day: '2027-05-11', start: '20:00', end: '21:30', facility: 'diamond-2', teams: [A, AA] }];
    const base = worldOf(shared);
    const w = worldOf(shared, { practices: base.practices.filter(p => !(p.slotId === 'y' && p.teamId === AA)) });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'leftover');
  });
  it('T8: a slot house league or a club event holds is never a side (no team practice stands on it)', () => {
    const w = worldOf([...TUESDAY, { id: 'h', day: '2027-05-11', facility: 'diamond-3', teams: ['house_league'] }]);
    assert.deepEqual(tradeCandidates(w, ev(w, 'x', AA)).map(p => p.slotId), ['y']);
    assert.equal(sideRefusal(w, { ...ev(w, 'x', AA), slotId: 'h' }), 'not_as_sent');
  });
});

describe('hand-back history (Ask 6 A, facts 3 and 4)', () => {
  const hb = (h: Partial<TradeHandBack>): TradeHandBack => ({ slotId: 'x', teamId: A, state: 'landed', handedBack: true, waiting: false, ...h });
  it('case 1: a slot in a waiting money-back ask refuses until it is withdrawn', () => {
    const w = worldOf(TUESDAY, { handBacks: [hb({ slotId: 'y', teamId: A, state: 'waiting', handedBack: false, waiting: true })] });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'waiting_ask');
  });
  it('case 3: a time the receiving team handed back and still pays for (landed or accepted) refuses', () => {
    for (const state of ['landed', 'accepted']) {
      const w = worldOf(TUESDAY, { handBacks: [hb({ state })] });
      assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), 'handed_back', state);
    }
  });
  it('case 2: a time handed back and TAKEN back (its record no longer counts) trades; so does the giving team’s own', () => {
    const w = worldOf(TUESDAY, { handBacks: [hb({ handedBack: false }), hb({ teamId: AA })] });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), null);
  });
  it('a declined or withdrawn ask is no record of time handed back', () => {
    const w = worldOf(TUESDAY, { handBacks: [hb({ state: 'declined' }), hb({ state: 'withdrawn' })] });
    assert.equal(pairRefusal(w, ev(w, 'x', AA), ev(w, 'y', A)), null);
  });
});

describe('the weeks of a trade (Ask 1 A)', () => {
  // Six Tuesdays; A has no practice on May 25 (a date off), and on June 8 AA has a game at A's time.
  const days = ['2027-05-11', '2027-05-18', '2027-05-25', '2027-06-01', '2027-06-08', '2027-06-15'];
  const slots: SlotIn[] = days.flatMap((d, i) => [
    { id: `x${i}`, day: d, teams: [AA] },
    ...(d === '2027-05-25' ? [] : [{ id: `y${i}`, day: d, start: '20:00', end: '21:30', facility: 'diamond-2', teams: [A] }]),
  ]);
  const game = { id: 'game', startMs: Date.parse(at('2027-06-08', '20:15')), endMs: Date.parse(at('2027-06-08', '21:45')) };
  const w = worldOf(slots, { busy: { [AA]: [game] } });
  it('one: the chosen pair only', () => {
    const r = tradeWeeks(w, ev(w, 'x0', AA), ev(w, 'y0', A), 'one');
    assert.ok(r.ok);
    assert.deepEqual(r.pairs.map(p => p.week), [0]);
  });
  it('weekly: pair k is each team’s practice 7k days on; a week that can’t pair is named and left out', () => {
    const r = tradeWeeks(w, ev(w, 'x1', AA), ev(w, 'y1', A), 'weekly');
    assert.ok(r.ok);
    assert.deepEqual(r.pairs.map(p => [p.week, p.give.slotId, p.take.slotId]), [[0, 'x1', 'y1'], [2, 'x3', 'y3'], [4, 'x5', 'y5']]);
    assert.deepEqual(r.leftOut, [{ week: 1, day: '2027-05-25', reason: 'missing', teamId: null }, { week: 3, day: '2027-06-08', reason: 'busy', teamId: AA }]);
    // T4 (/review, Session 4E): AA's own game reads as itself to AA; to any other team it is the other team's business.
    assert.deepEqual(leftOutForCoach(r.leftOut, AA), [{ day: '2027-05-25', reason: 'missing' }, { day: '2027-06-08', reason: 'busy' }]);
    assert.deepEqual(leftOutForCoach(r.leftOut, A), [{ day: '2027-05-25', reason: 'missing' }, { day: '2027-06-08', reason: 'other_team' }]);
  });
  it('weekly runs from the chosen pair forward only', () => {
    const r = tradeWeeks(w, ev(w, 'x3', AA), ev(w, 'y3', A), 'weekly');
    assert.ok(r.ok);
    assert.deepEqual(r.pairs.map(p => [p.week, p.give.slotId, p.take.slotId]), [[0, 'x3', 'y3'], [2, 'x5', 'y5']]);
    assert.deepEqual(r.leftOut, [{ week: 1, day: '2027-06-08', reason: 'busy', teamId: AA }]);
  });
  it('across the clock change (14 March 2027): each week pairs at the same clock on the club’s calendar', () => {
    const march = ['2027-03-09', '2027-03-16', '2027-03-23'].flatMap((d, i) => [
      { id: `m${i}`, day: d, teams: [AA] }, { id: `n${i}`, day: d, start: '20:00', end: '21:30', facility: 'diamond-2', teams: [A] },
    ]);
    const wm = worldOf(march, { nowMs: Date.parse(at('2027-03-01', '09:00')) });
    const r = tradeWeeks(wm, ev(wm, 'm0', AA), ev(wm, 'n0', A), 'weekly');
    assert.ok(r.ok);
    assert.deepEqual(r.pairs.map(p => [p.week, p.give.slotId, p.take.slotId]), [[0, 'm0', 'n0'], [1, 'm1', 'n1'], [2, 'm2', 'n2']]);
    assert.deepEqual(r.leftOut, []);
  });
  it('a give on Tuesday for a take on Thursday: a missing side’s week names the other’s day; a week with neither is none', () => {
    const tt: SlotIn[] = [
      { id: 'g0', day: '2027-05-11', teams: [AA] }, { id: 't0', day: '2027-05-13', facility: 'diamond-2', teams: [A] },
      /* week 1: AA has none */                     { id: 't1', day: '2027-05-20', facility: 'diamond-2', teams: [A] },
      /* week 2: neither */
      { id: 'g3', day: '2027-06-01', teams: [AA] }, { id: 't3', day: '2027-06-03', facility: 'diamond-2', teams: [A] },
    ];
    const wt = worldOf(tt);
    const r = tradeWeeks(wt, ev(wt, 'g0', AA), ev(wt, 't0', A), 'weekly');
    assert.ok(r.ok);
    assert.deepEqual(r.pairs.map(p => [p.week, p.give.slotId, p.take.slotId]), [[0, 'g0', 't0'], [3, 'g3', 't3']]);
    assert.deepEqual(r.leftOut, [{ week: 1, day: '2027-05-20', reason: 'missing', teamId: null }]);
  });
  it('a chosen pair that can’t trade says why', () => {
    const r = tradeWeeks(w, ev(w, 'x4', AA), ev(w, 'y4', A), 'weekly');
    assert.deepEqual(r, { ok: false, refusal: 'busy' });
  });
  it('the offer rows: two per week, each with its slot’s teams and figure', () => {
    const r = tradeWeeks(w, ev(w, 'x1', AA), ev(w, 'y1', A), 'weekly');
    assert.ok(r.ok);
    const rows = offerRows(w, r.pairs);
    assert.equal(rows.length, 6);
    assert.deepEqual(rows.slice(0, 2).map(x => [x.week, x.side, x.slotId, x.slotTeams, x.cents]), [[0, 'offered', 'x1', 1, 4500], [0, 'asked', 'y1', 1, 4500]]);
  });
});

describe('the pick list (Ask 2 A): only times that could trade', () => {
  it('lists every other team’s like-for-like practice the team is free for, soonest first, and nothing else', () => {
    const w = worldOf([
      { id: 'x', day: '2027-05-11', teams: [AA] },
      { id: 'y', day: '2027-05-13', facility: 'diamond-2', teams: [A] },
      { id: 'z', day: '2027-05-12', facility: 'diamond-3', teams: [B] },
      { id: 'side', day: '2027-05-14', mask: 3, teams: [B] },               // a side: not like for like
      { id: 'long', day: '2027-05-15', end: '20:00', teams: [A] },        // longer
    ]);
    assert.deepEqual(tradeCandidates(w, ev(w, 'x', AA)).map(p => p.slotId), ['z', 'y']);
  });
  it('a practice that can’t trade lists nothing', () => {
    const w = worldOf(TUESDAY, { unsentSlotIds: new Set(['x']) });
    assert.deepEqual(tradeCandidates(w, ev(w, 'x', AA)), []);
  });
});

describe('what a trade changes and breaks', () => {
  it('the holder edits swap the two teams and keep a shared slot’s other team', () => {
    const w = worldOf([{ id: 'x', day: '2027-05-11', teams: [AA, B] }, { id: 'y', day: '2027-05-12', teams: [A, 'team-x'] }]);
    assert.deepEqual(tradeEdits(w, [{ give: ev(w, 'x', AA), take: ev(w, 'y', A) }]), [
      { slotId: 'x', teamIds: [A, B] }, { slotId: 'y', teamIds: [AA, 'team-x'] },
    ]);
  });
  it('the club’s notice says each break its own way, and nothing when nothing breaks', () => {
    const name = (id: string) => ({ [AA]: '11U AA', [A]: '11U A', [B]: '13U' } as Record<string, string>)[id] ?? id;
    assert.deepEqual(tradeBreakLines([], name, d => d), []);
    assert.deepEqual(tradeBreakLines([
      { when: 'same', teamId: AA, others: [B], times: [{ day: '2027-05-18', startClock: '18:00', weekday: 2 }, { day: '2027-05-11', startClock: '18:00', weekday: 2 }] },
      { when: 'never', teamId: A, others: [B], times: [{ day: '2027-05-11', startClock: '18:00', weekday: 2 }] },
    ], name, d => `Tue ${d}`), [
      '11U AA is no longer at the same time as 13U on 2 days from Tue 2027-05-11.',
      '11U A is now at the same time as 13U on Tue 2027-05-11, which a rule keeps apart.',
    ]);
  });
  it('an unsent change marks every slot it touches', () => {
    const ids = unsentSlotIds({ moves: [{ practiceId: 'p1', toKey: 'k2' }], gains: [{ key: 'k3' }], losses: [{ practiceId: 'p4' }] },
      k => ({ k2: 's2', k3: 's3' } as Record<string, string>)[k], p => ({ p1: 's1', p4: 's4' } as Record<string, string>)[p]);
    assert.deepEqual([...ids].sort(), ['s1', 's2', 's3', 's4']);
  });
});

// ── THE REQUIRED MONEY TEST (build prompt, Session 4B): a trade, then an unrelated club change sent, bills only the club's
// change. Send the changes' own planning and money (`planChanges`, `changesMoney`), the database stubbed out, as
// tests/unit/club-schedule-add-time-send.test.ts runs them. ──

const stub = new Proxy({}, { get: () => () => { throw new Error('no database in this test'); } });
const send = billingTestLoader({ './supabase-admin': { supabaseAdmin: stub }, '@/lib/supabase-admin': { supabaseAdmin: stub } })('lib/club-schedule-send.ts') as {
  planChanges: (c: unknown, practices: unknown[]) => { byTeam: Map<string, unknown[]>; gainedSlots: Map<string, BillSlot[]>; inserts: { teamId: string }[]; retire: string[]; updates: unknown[] };
  changesMoney: (c: unknown, plan: unknown, kept: KeptRates, before: Record<string, number>, handBacks: unknown[], o: { periods: unknown[]; today: string }) => {
    now: Map<string, number>; correction: { gains: Map<string, number>; losses: Map<string, number> };
  };
};

const PERMIT = 'permit-milton', HOUR = 40, TEAMS = [AA, A, B];
const mslot = (id: string, day: string, facilityId: string, start: string, end: string, teams: string[]) => {
  const startMs = Date.parse(at(day, start)), endMs = Date.parse(at(day, end));
  const weekday = weekdayOf(day);
  const s: Slot = {
    key: slotKeyOf(KIN, facilityId, startMs), venueId: KIN, facilityId, blockIndex: 0, day, weekday, week: mondayOfDay(day),
    startClock: start, endClock: end, startMs, endMs, pos: `${weekday}|${start}|${KIN}|${facilityId}`, prime: false, weight: 1, permitId: PERMIT,
  };
  return { id, s, teams };
};
type MSlot = ReturnType<typeof mslot>;
const contextOf = (rows: MSlot[]) => ({
  orgId: 'org', orgName: 'Club', orgSlug: 'club', senderId: 'u', senderEmail: null, loaded: { row: { ends_on: '2027-06-30' } },
  teams: TEAMS.map(id => ({ id, name: id, groupId: null, groupName: null, color: null, groupOrder: 0, season: { id: `season-${id}`, name: '2027' } })),
  places: { byVenue: new Map([[KIN, ['d1', 'd2', 'd3']]]), order: new Map(), venueName: new Map([[KIN, 'Kinsmen Park']]), facilityName: new Map([['d1', 'Diamond 1'], ['d2', 'Diamond 2'], ['d3', 'Diamond 3']]), sectionsOf: new Map() },
  slots: rows.map(r => r.s),
  assignments: new Map(rows.map(r => [r.s.key, r.teams])),
  slotIdOf: new Map(rows.map(r => [r.s.key, r.id])),
  weightOf: () => 1,
  prices: { hourOf: () => HOUR, priceKeyOf: (p: string | null) => p, weightOf: () => 1 },
  venueAddress: new Map(),
});
/** The practices as they stand: each one's id stays with its team (a trade moves a practice IN PLACE, mig 567). */
const practicesOf = (rows: MSlot[], ids: Map<string, string>) => rows.flatMap(r => r.teams.map(t => ({
  id: ids.get(`${r.id}|${t}`) ?? `ev-${r.id}-${t}`, team_id: t, program_year_id: `season-${t}`, club_schedule_slot_id: r.id,
  status: 'scheduled', starts_at: new Date(r.s.startMs).toISOString(), ends_at: new Date(r.s.endMs).toISOString(),
})));

describe('the required money test: a trade, then an unrelated club change sent, bills only the club’s change', () => {
  // As sent: AA on Diamond 1 Tuesdays, A on Diamond 2 Tuesdays later, 13U Thursdays; one handed-back Sunday of AA's that
  // the club gave back to it (z).
  const SENT = [
    mslot('x', '2027-05-11', 'd1', '18:00', '19:30', [AA]), mslot('y', '2027-05-11', 'd2', '20:00', '21:30', [A]),
    mslot('x2', '2027-05-18', 'd1', '18:00', '19:30', [AA]), mslot('y2', '2027-05-18', 'd2', '20:00', '21:30', [A]),
    mslot('z', '2027-05-16', 'd3', '10:00', '11:30', [AA]), mslot('w', '2027-05-16', 'd2', '10:00', '11:30', [A]),
    mslot('t', '2027-05-13', 'd1', '18:00', '19:30', [B]),
  ];
  const finalize = () => {
    const bs: BillSlot[] = SENT.map(r => ({ day: r.s.day, startMs: r.s.startMs, endMs: r.s.endMs, weight: 1, teamIds: r.teams, permitId: PERMIT }));
    const b = priceTheBill(bs, { hourOf: () => HOUR, mode: 'one_rate', amount: null, teamOrder: TEAMS })!;
    return { before: Object.fromEntries(b.shares) as Record<string, number>, kept: { scale: b.rate, byPermit: b.rates } satisfies KeptRates };
  };
  /** Trade the given slot pairs (AA ↔ A), then the club adds one Thursday for AA, and Send the changes runs. */
  const run = (swaps: [string, string][], handBacks: unknown[]) => {
    const { before, kept } = finalize();
    const ids = new Map<string, string>();
    const traded = SENT.map(r => ({ ...r, teams: [...r.teams] }));
    for (const [gx, gy] of swaps) {
      const x = traded.find(r => r.id === gx)!, y = traded.find(r => r.id === gy)!;
      ids.set(`${gy}|${AA}`, `ev-${gx}-${AA}`); ids.set(`${gx}|${A}`, `ev-${gy}-${A}`);
      x.teams = [A]; y.teams = [AA];
    }
    const practices = practicesOf(traded, ids);   // what the teams have after the trade: in step with the holders
    const extra = mslot('new', '2027-05-20', 'd1', '18:00', '19:30', [AA]);
    const now = contextOf([...traded, extra]);
    const plan = send.planChanges(now, practices);
    const periods = paymentPeriods('monthly', { firstDue: '2027-05-01', dates: null, lastDay: '2027-06-30' });
    return { before, plan, money: send.changesMoney(now, plan, kept, before, handBacks, { periods, today: '2027-05-02' }) };
  };
  const evening = Math.round(1.5 * HOUR * 100);

  it('the trade reads as no change at all: Send plans only the club’s new Thursday', () => {
    const { plan } = run([['x', 'y'], ['x2', 'y2']], []);
    assert.deepEqual(plan.inserts.map(i => i.teamId), [AA]);
    assert.equal(plan.updates.length, 0);
    assert.deepEqual(plan.retire, []);
    assert.deepEqual([...plan.byTeam.keys()], [AA]);
  });
  it('and bills AA the new Thursday only — the traded team is measured again and its trade costs nothing', () => {
    const { money } = run([['x', 'y'], ['x2', 'y2']], []);
    assert.deepEqual([...money.correction.gains], [[AA, evening]]);
    assert.equal(money.correction.losses.size, 0);
  });
  // Case 2: AA handed Sunday z back (no money) and the club gave it back; AA trades z for A's Sunday w.
  const landed = (closed: boolean) => closed ? [] : [{ slot_id: 'z', priced_minutes: 90, club_schedule_hand_backs: { team_id: AA, state: 'landed', asked_at: '2027-05-03T12:00:00Z', closed_at: null } }];
  it('case 2: with the old hand-back closed by the trade (mig 567), still only the new Thursday is billed', () => {
    const { money } = run([['z', 'w']], landed(true));
    assert.deepEqual([...money.correction.gains], [[AA, evening]]);
    assert.equal(money.correction.losses.size, 0);
  });
  it('case 2, why it is closed: left open, the next send would bill AA for the Sunday it traded away as well', () => {
    const { money } = run([['z', 'w']], landed(false));
    assert.deepEqual([...money.correction.gains], [[AA, 2 * evening]]);
  });
  // Case 2 with two records (owner 2026-11-29, the 4B question, "A"): z handed back WITH money back (accepted), given back,
  // handed back again (landed), given back again, then traded. The measure reads only z's latest record, so the landed one
  // stood in front of the accepted one.
  const accepted = { slot_id: 'z', priced_minutes: 90, club_schedule_hand_backs: { team_id: AA, state: 'accepted', asked_at: '2027-04-20T12:00:00Z', closed_at: '2027-04-21T12:00:00Z' } };
  it('case 2, two records: the accept closes the older accepted one too, and still only the new Thursday is billed', () => {
    const { money } = run([['z', 'w']], []);
    assert.deepEqual([...money.correction.gains], [[AA, evening]]);
    assert.equal(money.correction.losses.size, 0);
  });
  it('case 2, two records, why both close: closing the landed one alone uncovers the accepted one and bills z again', () => {
    const { money } = run([['z', 'w']], [accepted]);
    assert.deepEqual([...money.correction.gains], [[AA, 2 * evening]]);
  });
  it('case 2, two records, before the trade: the landed one stands in front, so the accepted one adds nothing', () => {
    const { money } = run([], [accepted, ...landed(false)]);
    assert.deepEqual([...money.correction.gains], [[AA, evening]]);
  });
});
