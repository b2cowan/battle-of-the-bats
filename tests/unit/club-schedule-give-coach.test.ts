import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, functionBody, readCode } from './_source-code.ts';
import { slotDifference, type TradeSlot } from '../../lib/club-schedule-trade-rules.ts';
import { creditApplication } from '../../lib/club-money-figures.ts';
import {
  BILL_WORDS, billClosed, GIVE_NOTICES, GIVE_WORDS, TRADE_NOTICES, TRADE_WORDS, differenceWords, refusalForReader, tradeRefusalWords, unevenCaption, unevenOfferLead,
  type TradeBillLine, type TradeOpenMark,
} from '../../lib/club-schedule-trade-words.ts';
import { waitingOnClubCaption } from '../../lib/club-hand-back-words.ts';
import { NOTIFICATION_EVENT_DESCRIPTIONS } from '../../lib/notification-labels.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * GIVE AND TAKE — THE COACH'S SIDE (Club schedules Stage 5, Session 5C; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md,
 * "Stage 5 build prompt", Session 5C). The giver's "Your bill" preview (the credit step's own order), the words in the four
 * bill states, the unbilled list's "what differs", the Club tab's caption fix, the new refusal words, /legal's "no amount in a
 * notice", and — read as source — the routes' gates (money write for anything that moves money; the scheduler; live season).
 */

const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;
const pay = (id: string, dueDate: string, n: number, amount: number, more: { paidAt?: string; sentAt?: string; credited?: number } = {}) =>
  ({ id, dueDate, installmentNumber: n, amount, credited: more.credited ?? 0, paidAt: more.paidAt ?? null, sentAt: more.sentAt ?? null });

describe('the giver\'s credit preview is the shared one (/review 2026-11-30: no second way to apply a credit)', () => {
  it('"Your bill" reads previewCredit (Send the changes and the hand-back answer use it), with its closed year', () => {
    const body = functionBody(readCode('lib/club-schedule-trade.ts'), 'billLineFor');
    assert.match(body, /await previewCredit\(orgId, pool, -mine\)/);
    assert.match(body, /closedYear: p\.lockedYear/);
    assert.doesNotMatch(readCode('lib/club-schedule-trade-rules.ts'), /export function creditPlan/);
  });
  it('the drawing\'s cases, through the shared order: latest unpaid first (tab 3 A), the rest owed back (B), paid in full (C)', () => {
    const a = creditApplication([pay('a', '2027-01-01', 1, 324, { paidAt: '2027-01-01' }), pay('b', '2027-02-01', 2, 324)], 108);
    assert.deepEqual(a.parts, [{ installmentId: 'b', amount: 108 }]);
    const b = creditApplication([pay('a', '2027-01-01', 1, 324, { paidAt: '2027-01-01' }), pay('b', '2027-02-01', 2, 324)], 432);
    assert.equal(b.credited, 324); assert.equal(b.toPay, 108);
    const c = creditApplication([pay('a', '2027-01-01', 1, 648, { paidAt: '2027-01-01' })], 108);
    assert.equal(c.credited, 0); assert.equal(c.toPay, 108);
    // A payment marked sent counts as paid (tab 3, note 1).
    assert.equal(creditApplication([pay('a', '2027-03-01', 2, 100, { sentAt: '2027-02-20' })], 50).toPay, 50);
  });
  it('a closed fiscal year refuses before Send, in the step\'s words; a weekly choice that would hit one drops out', () => {
    assert.equal(billClosed({ state: 'less', cents: 100, takes: [], owedCents: 0, closedYear: '2026' }), true);
    assert.equal(billClosed({ state: 'less', cents: 100, takes: [], owedCents: 0, closedYear: null }), false);
    assert.equal(billClosed({ state: 'more', cents: 100, dues: [] }), false);
    for (const route of ['events/[eventId]/give', 'events/[eventId]/trade']) {
      const src = readCode(`app/api/coaches/[orgSlug]/teams/[teamId]/${route}/route.ts`);
      assert.match(src, /if \(billClosed\(billOne\)\) return refuse\('year_closed'/);
      assert.match(src, /weekly: billClosed\(billWeekly\) \? null : weekly/);
    }
  });
});

describe('/review 2026-11-30 recorded items, fixed', () => {
  it('the desk month: an offer leads the cell and counts in its three', () => {
    const views = readCode('components/coaches/ScheduleCalendarViews.tsx');
    assert.match(views, /const shownOffers = dayOffers\.slice\(0, 3\);\s*const eventRoom = 3 - shownOffers\.length;/);
    assert.match(views, /dayEvents\.slice\(0, eventRoom\)/);
    // Session 5E (R11): the "+N more" counts the offers the three leave out too.
    assert.match(views, /const hidden = \(dayOffers\.length - shownOffers\.length\) \+ Math\.max\(0, dayEvents\.length - eventRoom\);/);
    assert.match(views, /\+\{hidden\} more/);
  });
  it('a notice opened while already on the Schedule opens the offer (the address is followed, not read once)', () => {
    const page = readCode('app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx');
    assert.match(page, /const offerParam = searchParams\.get\('offer'\);/);
    assert.match(page, /\}, \[offerParam\]\);/);
  });
});

describe('"Your bill", in the four bill states (drawing tab 3)', () => {
  const A: TradeBillLine = { state: 'less', cents: 10_800, takes: [{ dueDate: '2027-02-01', beforeCents: 32_400, afterCents: 21_600 }], owedCents: 0 };
  const B: TradeBillLine = { state: 'less', cents: 43_200, takes: [{ dueDate: '2027-02-01', beforeCents: 32_400, afterCents: 0 }], owedCents: 10_800 };
  const C: TradeBillLine = { state: 'less', cents: 10_800, takes: [], owedCents: 10_800 };
  const D: TradeBillLine = { state: 'unbilled' };
  it('A · one payment still open', () => {
    assert.equal(BILL_WORDS.head(A), '$108.00 less');
    assert.equal(BILL_WORDS.detail(A), 'Comes off your Feb 1 payment: $324.00 becomes $216.00, as your bill stands today.');
  });
  it('B · more than is open: the club owes the rest', () => {
    assert.equal(BILL_WORDS.head(B), '$432.00 less');
    assert.equal(BILL_WORDS.detail(B), '$324.00 comes off your Feb 1 payment. The club owes you the other $108.00 and records paying it.');
  });
  it('C · paid in full', () => {
    assert.equal(BILL_WORDS.head(C), 'The club owes you $108.00');
    assert.equal(BILL_WORDS.detail(C), 'Your bill has no payment left to take this off, so the club records paying it back to your team.');
  });
  it('D · not billed yet', () => {
    assert.equal(BILL_WORDS.head(D), 'Nothing changes');
    assert.equal(BILL_WORDS.detail(D), 'The club hasn’t billed this schedule. Whoever has the practice when it does pays for it.');
  });
  it('the taker: "$108.00 more", due on P1\'s date', () => {
    const more: TradeBillLine = { state: 'more', cents: 10_800, dues: ['2027-02-01'] };
    assert.equal(BILL_WORDS.head(more), '$108.00 more');
    assert.equal(BILL_WORDS.detail(more), 'Due Feb 1');
  });
  it('the uneven list\'s figure (tab 6)', () => {
    assert.equal(BILL_WORDS.rowFigure(0), 'Same price');
    assert.equal(BILL_WORDS.rowFigure(-3_600), '$36.00 less');
    assert.equal(BILL_WORDS.rowFigure(3_600), '$36.00 more');
  });
});

describe('the unbilled uneven list says what differs (the 5C drawing, tab 4; Ask 2 A)', () => {
  const slot = (startH: number, minutes: number, sectionMask: number, teams: number): TradeSlot => ({
    id: `s${startH}`, startMs: startH * 3_600_000, endMs: startH * 3_600_000 + minutes * 60_000, venueId: 'v', facilityId: 'f',
    sectionMask, teamIds: Array.from({ length: teams }, (_, i) => `t${i}`), pricedMinutes: minutes, cents: null,
  });
  const mine = slot(18, 90, 0, 1);
  it('the same, shorter, longer, a share of a field, shared', () => {
    assert.equal(differenceWords(slotDifference(mine, slot(9, 90, 0, 1))), 'The same');
    assert.equal(differenceWords(slotDifference(mine, slot(9, 60, 0, 1))), '30 min shorter');
    assert.equal(differenceWords(slotDifference(mine, slot(9, 120, 0, 1))), '30 min longer');
    assert.equal(differenceWords(slotDifference(mine, slot(9, 90, 3, 1))), 'Half a field');
    assert.equal(differenceWords(slotDifference(mine, slot(9, 60, 3, 1))), '30 min shorter, half a field');
    assert.equal(differenceWords(slotDifference(mine, slot(9, 90, 0, 2))), 'Shared by 2 teams');
  });
  it('never an amount (it shows without money access)', () => {
    for (const s of [slot(9, 60, 3, 2), slot(9, 120, 0, 1)]) assert.doesNotMatch(differenceWords(slotDifference(mine, s)), /\$/);
  });
  it('the caption and the lead say who pays when an unbilled schedule is billed', () => {
    assert.match(unevenCaption('15U AAA', 'differs', 0), /The club hasn’t billed this schedule\. Whoever has each practice when it does pays for it\./);
    assert.doesNotMatch(unevenCaption('15U AAA', 'differs', 0), /nothing either team owes/);
    assert.match(unevenCaption('15U AAA', 'bill', 0), /The amount is the difference to your bill\./);
    assert.match(unevenOfferLead('9U A', false, false), /whoever has each practice when it does pays for it/);
    assert.match(unevenOfferLead('9U A', true, true), /both bills change/);
  });
});

describe('words that became false when money moves (Session 5A\'s list)', () => {
  const open: TradeOpenMark = {
    tradeId: 't', side: 'asked', otherTeam: '15U AAA', cadence: 'one',
    mine: { startsAt: at('2027-01-30', '09:00'), endsAt: at('2027-01-30', '10:00'), place: 'Field 1' },
    theirs: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: 'Field 1' },
    myDays: ['2027-01-30'], theirDays: ['2027-01-26'], notDays: [], theirNotDays: [],
    offeredAt: at('2027-01-05', '16:10'), offeredBy: 'Jordan Reyes', byMe: false, lapsesAt: at('2027-01-26', '18:00'), note: null,
  };
  it('the callout and the Accept lead promise nothing owed changes only when it is true', () => {
    assert.match(TRADE_WORDS.calloutSub(open), /Nothing either team owes changes/);
    const money = { ...open, kind: 'uneven' as const, money: true, bill: { state: 'more', cents: 3_600, dues: ['2027-02-01'] } as TradeBillLine };
    assert.doesNotMatch(TRADE_WORDS.calloutSub(money), /Nothing either team owes/);
    assert.doesNotMatch(TRADE_WORDS.acceptLead(money, true), /Nothing you owe changes/);
    assert.match(TRADE_WORDS.acceptLead(open, true), /Nothing you owe changes/);
  });
  it('/review: a money offer whose bill line could not be read still never says nothing changes', () => {
    const unread = { ...open, kind: 'uneven' as const, money: true, bill: null };
    assert.doesNotMatch(TRADE_WORDS.calloutSub(unread), /Nothing either team owes/);
    assert.doesNotMatch(TRADE_WORDS.acceptLead(unread, true), /Nothing you owe changes/);
  });
  it('the accepted notice\'s preference description no longer promises it', () => {
    assert.doesNotMatch(NOTIFICATION_EVENT_DESCRIPTIONS.club_schedule_trade_accepted, /Nothing either team owes changes/);
    assert.match(NOTIFICATION_EVENT_DESCRIPTIONS.family_game_update, /gets a practice from another team/);
  });
});

describe('/review 2026-11-30 fixes', () => {
  it('T4: a refusal about the OTHER team\'s cap or season is the neutral one; about the reader\'s own team, the real one', () => {
    assert.equal(refusalForReader('over_cap', 'giver', 'taker'), 'cant_trade');
    assert.equal(refusalForReader('over_cap', null, 'taker'), 'cant_trade');
    assert.equal(refusalForReader('season_closed', 'other', 'me'), 'cant_trade');
    assert.equal(refusalForReader('over_cap', 'me', 'me'), 'over_cap');
    assert.equal(refusalForReader('busy', 'other', 'me'), 'busy');
    assert.equal(tradeRefusalWords('cant_trade'), 'One of these practices can’t trade right now.');
  });
  it('two payments due the same day read as one', () => {
    const same: TradeBillLine = { state: 'less', cents: 5_000, takes: [{ dueDate: '2027-02-01', beforeCents: 3_000, afterCents: 0 }, { dueDate: '2027-02-01', beforeCents: 4_000, afterCents: 2_000 }], owedCents: 0 };
    assert.equal(BILL_WORDS.detail(same), 'Comes off your Feb 1 payment: $70.00 becomes $20.00, as your bill stands today.');
  });
  it('a re-priced ending asks only the sender to send again', () => {
    assert.match(TRADE_NOTICES.ended({ reason: 'repriced', otherTeam: 'A', side: 'offered', lapsesAt: null }).body, /Send it again/);
    assert.doesNotMatch(TRADE_NOTICES.ended({ reason: 'repriced', otherTeam: 'A', side: 'asked', lapsesAt: null }).body, /Send it again/);
  });
  it('the unbilled sentence is said only when the schedule is unbilled', () => {
    assert.doesNotMatch(unevenCaption('15U AAA', 'differs', 0, true), /hasn’t billed/);
  });
  it('the routes: "this practice only" decides; refusals pass the T4 filter; the taker\'s route checks ownership before it sweeps', () => {
    const trade = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts');
    const give = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/give/route.ts');
    const offer = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/practice-offers/[tradeId]/route.ts');
    assert.doesNotMatch(trade, /if \(!preview\.ok\) return refuse/);
    assert.doesNotMatch(give, /if \(!weeklyPv\.ok\) return refuse/);
    for (const src of [trade, give, offer]) assert.match(src, /refusalForReader\(out\.code, out\.teamId, teamId\)/);
    assert.match(offer, /t\.asked_team_id !== teamId \|\| t\.kind !== 'give'\) return refuse\('not_open'\);\s*await sweepAndTell/);
    assert.match(offer, /!r\.canMoney\) return refuse\('not_open'\)/);
  });
});

describe('the new refusal codes are said, never the catch-all (Session 5B\'s owed list)', () => {
  for (const code of ['needs_money_access', 'kind_off', 'repriced', 'over_cap', 'year_closed', 'not_priced', 'line_not_found', 'not_a_cost_line', 'bad_cadence']) {
    it(code, () => {
      const w = tradeRefusalWords(code);
      assert.notEqual(w, 'This trade can’t go ahead.');
      // T4: none names another team's bill, payments or dates.
      assert.doesNotMatch(w, /\$|paid|balance/i);
    });
  }
});

describe('/legal: no amount or due date in a coach\'s notice title or body', () => {
  const first = { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: 'Milton dome, Field 1' };
  const all = [
    GIVE_NOTICES.offered({ offeringTeam: '15U AAA', scheduleName: 'Winter dome 2026–27', first, days: ['2027-01-26'], offeredBy: 'Jordan Reyes', lapsesAt: first.startsAt, weekly: false }),
    GIVE_NOTICES.sent({ by: 'Jordan Reyes', askedTeam: '13U AAA', first, weekly: false, days: ['2027-01-26'] }),
    GIVE_NOTICES.takenToOffering({ askedTeam: '13U AAA', first, weekly: false, days: ['2027-01-26'] }),
    GIVE_NOTICES.takenToAsked({ by: 'Priya Nair', offeringTeam: '15U AAA', first, weekly: true, days: ['2027-01-26', '2027-02-02'] }),
    GIVE_NOTICES.declined('13U AAA'), GIVE_NOTICES.withdrawn('15U AAA'),
  ];
  it('the give\'s notices', () => {
    for (const n of all) {
      assert.doesNotMatch(`${n.title} ${n.body}`, /\$|\bdue\b/i);
      assert.doesNotMatch(JSON.stringify(n.facts ?? {}), /\$/);
    }
    assert.equal(all[0].title, '15U AAA offers you a practice');
    assert.equal(all[2].title, '13U AAA took your practice');
  });
  it('the dashed row and the month chip never read as booked (the 5C drawing)', () => {
    assert.equal(GIVE_WORDS.rowName('15U AAA'), '15U AAA’s practice');
    assert.equal(GIVE_WORDS.monthName('15U AAA'), 'Offer: 15U AAA');
    assert.equal(GIVE_WORDS.offerPill, 'Practice offer');
  });
});

describe('the "Waiting on the club" caption (drawing tab 3, note 2: accepted requests were "not yet decided")', () => {
  it('reads each', () => {
    assert.equal(waitingOnClubCaption({ undecided: 0, toYou: 0, accepted: 0 }), 'nothing awaiting a decision');
    assert.equal(waitingOnClubCaption({ undecided: 1, toYou: 0, accepted: 0 }), '1 request, not yet decided');
    assert.equal(waitingOnClubCaption({ undecided: 0, toYou: 1, accepted: 0 }), '1 request, to be paid to you');
    assert.equal(waitingOnClubCaption({ undecided: 1, toYou: 1, accepted: 0 }), '2 requests: 1 to be decided, 1 to be paid to you');
  });
  it('the Club tab reads it, not its own string', () => {
    const panel = readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx');
    assert.match(panel, /caption: standing\.waitingCaption/);
    assert.doesNotMatch(panel, /request\$\{standing\.waitingCount === 1 \? '' : 's'\}, not yet decided/);
  });
});

describe('the routes (read as source)', () => {
  const trade = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts');
  const give = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/give/route.ts');
  const offer = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/practice-offers/[tradeId]/route.ts');
  const events = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts');
  it('every route gates on the schedule write and the scheduler, and reads the money write (Ask 3 A)', () => {
    const gate = between(readCode('lib/club-practice-route.ts'), 'function gateTradeRoute', 'function resolveCoachClubTeam');
    assert.match(gate, /denyUnless\(canManageSchedule\(r\.capabilities\)/);
    assert.match(gate, /clubSchedulerOn\(r\.ctx\.org\.planId\)/);
    assert.match(gate, /canMoney: canWriteMoney\(r\.capabilities\)/);
    for (const src of [trade, give, offer]) {
      assert.match(functionBody(src, 'resolve'), /return r\.ok \? gateTradeRoute\(r\) : r;/);
      assert.doesNotMatch(src, /searchParams\.get\('(year|season)'\)/);
    }
  });
  it('the steps are given the money write (an offer that moves money is refused without it)', () => {
    assert.match(trade, /offerTrade\(\{[\s\S]*?canMoney: r\.canMoney, shownCents: body\.cents/);
    assert.match(trade, /acceptTrade\(\{ \.\.\.p, canMoney: r\.canMoney \}\)/);
    assert.match(give, /offerGive\(\{[\s\S]*?canMoney: r\.canMoney, shownCents: body\.cents/);
    assert.match(offer, /acceptTrade\(\{ \.\.\.p, canMoney: r\.canMoney \}\)/);
  });
  it('decline and withdraw of a money offer need the money write too (the build default)', () => {
    // /review R7: to anyone else it is "no longer open", never a sign the offer exists — accept included.
    assert.match(trade, /if \(await moneyBlocked\(r\.ctx\.org\.id, tradeId, r\.canMoney\)\) return refuse\('not_open'\);[\s\S]*?declineTrade/);
    assert.match(trade, /moneyBlocked\(r\.ctx\.org\.id, tradeId, r\.canMoney\)\) return refuse\('not_open'\);\s*const out = await withdrawTrade/);
    assert.match(trade, /acceptTrade\([^)]*\);[^;]*?if \(!out\.ok && out\.code === 'needs_money_access'\) return refuse\('not_open'\);\s*if \(!out\.ok\) return refuse/);
    assert.doesNotMatch(trade, /refuse\('needs_money_access'\)/);
    // The taker without the money access: "no longer open", as the page and the notice say (/review 2026-11-30).
    assert.match(offer, /Number\(t\.asked_pays_cents\) !== 0 && !r\.canMoney\) return refuse\('not_open'\)/);
  });
  it('the giver\'s practices are read before the accept (the step may delete one), and the families are told', () => {
    assert.match(offer, /const giverFacts = await giverFactsBefore\([^)]*\);\s*const out = await acceptTrade/);
    assert.match(offer, /tellAccepted\(\{[^}]*given: out\.given, giverFacts \}\)/);
    const coach = readCode('lib/club-schedule-trade-coach.ts');
    const given = functionBody(coach, 'tellGiven');
    assert.match(given, /kind: 'cancelled'/);
    assert.match(given, /kind: 'added'/);
  });
  it('the schedule\'s read passes the money write and carries the offered practices (live season only)', () => {
    assert.match(events, /canMoney = canWriteMoney\(capabilities\)/);
    assert.match(events, /coachPracticeOffers\(\{ orgId: ctx\.org\.id, teamId, canMoney, swept \}\)/);
    assert.match(events, /const trading = canManageSchedule\(capabilities\) && programYear\.status === 'active' && clubSchedulerOn/);
  });
  it('an offer that moves money reaches only coaches with the money write', () => {
    const coach = readCode('lib/club-schedule-trade-coach.ts');
    assert.match(functionBody(coach, 'scheduleManagers'), /canManageSchedule\(c\) && \(!money \|\| canWriteMoney\(c\)\)/);
    assert.match(functionBody(coach, 'coachPracticeOffers'), /!movesMoney\(t\) \|\| p\.canMoney/);
  });
});
