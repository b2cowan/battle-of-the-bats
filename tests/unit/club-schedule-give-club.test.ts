import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import {
  CLUB_TRADE_NOTICE_LINES as L, CLUB_TRADE_WORDS as W, REQUEST_TRADE_WORDS as RT, TRADE_NEEDS_MONEY_NOTICE, TRADE_NOTICES, TRADE_OWED_NOTICE,
  tradeRefusalWords, type ClubTradeRow, type RequestTrade, type TradeNoticeFacts,
} from '../../lib/club-schedule-trade-words.ts';
import { FACT_LABELS, factsHaveMoney, metaWithoutMoney, readNoticeFacts } from '../../lib/notification-facts.ts';
import { NEEDS_ATTENTION_KINDS, NOTIFICATION_CATEGORY, NOTIFICATION_EVENT_DESCRIPTIONS, NOTIFICATION_EVENT_LABELS, NOTIFICATION_SECTIONS, PUSH_DEFAULT_ON_EVENTS } from '../../lib/notification-labels.ts';
import { EVENT_ICONS } from '../../lib/notification-view.ts';
import { teamResults, type Slot } from '../../lib/club-schedule-engine.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * GIVE AND TAKE — THE CLUB'S SIDE (Club schedules Stage 5, Session 5D; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md,
 * "Session 5D"; drawing SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html tab 7). The words (pure), the money check on an
 * opened notice, the share measure, and — read as source — who hears what and the gates.
 */

const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;
const VOCAB = new Set<string>(Object.values(FACT_LABELS));
const span = (src: string, name: string) => {
  const i = src.indexOf(`function ${name}(`);
  assert.ok(i >= 0, name);
  const j = src.indexOf('\nexport ', i + 1);
  return src.slice(i, j < 0 ? undefined : j);
};

const give = (over: Partial<TradeNoticeFacts> = {}): TradeNoticeFacts => ({
  scheduleName: 'Winter dome 2026–27', offeringTeam: '15U AAA', askedTeam: '13U AAA', cadence: 'one',
  give: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: 'Field 1' },
  take: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: 'Field 1' },
  giveDays: ['2027-01-26'], takeDays: [], ...over,
});

describe('the builders\' notice for a give (drawing tab 7)', () => {
  const bills = [L.billed('13U AAA', 10800, ['2027-02-01']), L.credited('15U AAA', 10800, 0)];
  const shares = [L.share('13U AAA', 6, 1, 0), L.share('15U AAA', 5, 0, 1)];
  it('says who gave whom what, as drawn', () => {
    const n = TRADE_NOTICES.club({ ...give(), kind: 'give', money: true, offeredBy: 'Jordan Reyes', acceptedBy: 'Priya Nair', breakLines: [], shareLines: shares });
    assert.equal(n.title, '15U AAA gave 13U AAA a practice');
    assert.equal(n.body, 'Winter dome 2026–27: Tue, Jan 26.');
    const read = readNoticeFacts({ facts: n.facts })!;
    for (const r of read.rows) assert.ok(VOCAB.has(r.label), r.label);
    assert.deepEqual(read.rows.find(r => r.label === FACT_LABELS.now)!.list!.lines, [{ text: '13U AAA', lead: 'Tue, Jan 26, 6:00–7:30 p.m., Field 1' }]);
    assert.deepEqual(read.rows.find(r => r.label === FACT_LABELS.from), { label: 'From', value: 'Jordan Reyes', detail: '15U AAA' });
    assert.deepEqual(read.rows.find(r => r.label === FACT_LABELS.shares)!.list!.lines, [
      { text: '13U AAA', lead: '6 slots', detail: '1 over its share' },
      { text: '15U AAA', lead: '5 slots', detail: '1 short of its share' },
    ]);
  });
  it('a weekly give counts its practices', () => {
    const n = TRADE_NOTICES.club({ ...give({ cadence: 'weekly', giveDays: ['2027-01-26', '2027-02-02', '2027-02-09'] }), kind: 'give', offeredBy: null, acceptedBy: null, breakLines: [] });
    assert.equal(n.title, '15U AAA gave 13U AAA practices');
    assert.equal(n.body, 'Winter dome 2026–27: 3 practices, from Tue, Jan 26.');
  });
  it('the Bills row is a MONEY row (the bell drops it for a reader who can\'t move the club\'s money); Shares is not', () => {
    const n = TRADE_NOTICES.club({ ...give(), kind: 'give', offeredBy: null, acceptedBy: null, breakLines: [], billLines: bills, shareLines: shares });
    const read = readNoticeFacts({ facts: n.facts })!;
    const billRow = read.rows.find(r => r.label === FACT_LABELS.bills)!;
    assert.equal(billRow.money, true, 'the flag survives the stored read');
    assert.deepEqual(billRow.list!.lines, [
      { text: '13U AAA', lead: 'Billed $108.00', detail: 'due Feb 1' },
      { text: '15U AAA', lead: '$108.00 off its bill' },
    ]);
    assert.equal(read.rows.find(r => r.label === FACT_LABELS.shares)!.money, undefined);
    // Without bill lines (a builder without money access) there is no Bills row at all.
    const plain = TRADE_NOTICES.club({ ...give(), kind: 'give', offeredBy: null, acceptedBy: null, breakLines: [], shareLines: shares });
    assert.ok(!plain.facts!.rows.some(r => r.label === FACT_LABELS.bills));
    assert.ok(!factsHaveMoney({ facts: plain.facts }));
  });
  it('the credited team\'s line, part off and part owed, and all owed', () => {
    assert.deepEqual(L.credited('15U AAA', 6000, 4800), { text: '15U AAA', lead: '$60.00 off its bill', detail: 'the club owes it the other $48.00' });
    assert.deepEqual(L.credited('15U AAA', 0, 10800), { text: '15U AAA', lead: 'The club owes it $108.00' });
  });
  it('an uneven trade that moved money no longer says nothing either team owes changes; one that moved none still does', () => {
    const base = { ...give({ cadence: 'one', take: { startsAt: at('2027-01-30', '09:00'), endsAt: at('2027-01-30', '10:00'), place: 'Field 2' }, takeDays: ['2027-01-30'] }), offeredBy: null, acceptedBy: null, breakLines: [] };
    assert.doesNotMatch(TRADE_NOTICES.club({ ...base, kind: 'uneven', money: true }).body, /Nothing either team owes changes/);
    assert.match(TRADE_NOTICES.club({ ...base, kind: 'uneven', money: false }).body, /Nothing either team owes changes\.$/);
    assert.match(TRADE_NOTICES.club(base).body, /Nothing either team owes changes\.$/, 'like for like, as Stage 4');
  });
  it('never the coaches\' note', () => {
    assert.doesNotMatch(span(readCode('lib/club-schedule-trade-coach.ts'), 'tellClubOfTrade'), /\bnote\b/);
    assert.doesNotMatch(span(readCode('lib/club-schedule-trade-coach.ts'), 'tellOwed'), /\bnote\b/);
  });
});

describe('a club money row is checked again when the notice is read (/legal)', () => {
  it('drops the money rows and keeps the rest; a notice left empty keeps its paragraph', () => {
    const meta = { scheduleId: 's', facts: { rows: [{ label: 'Now', value: 'x' }, { label: 'Bills', value: '', money: true, list: { lines: ['a'], noun: { one: 'team', many: 'teams' } } }] } };
    assert.ok(factsHaveMoney(meta));
    assert.deepEqual(metaWithoutMoney(meta), { scheduleId: 's', facts: { rows: [{ label: 'Now', value: 'x' }] } });
    assert.deepEqual(metaWithoutMoney({ facts: { rows: [{ label: 'Amount', value: '$1.00', money: true }] } }), {});
    assert.ok(!factsHaveMoney({ facts: { rows: [{ label: 'Now', value: 'x' }] } }));
  });
  it('the bell applies it to every list it returns, and fails closed', () => {
    const route = readCode('app/api/notifications/route.ts');
    assert.match(route, /const rows = await withoutMoneyFacts\(data \?\? \[\], user\.id\);/);
    const lib = readCode('lib/notification-money-facts.ts');
    assert.match(lib, /canMoveClubMoney\(/);
    assert.match(lib, /catch \(e\) \{[\s\S]*return new Set\(\);/, 'a failed read drops every money row');
  });
  it('the builders\' Bills row is sent only to a builder who can move the club\'s money', () => {
    const tell = span(readCode('lib/club-schedule-send.ts'), 'tellBuilders');
    assert.match(tell, /canMoveClubMoney\(\{ role: m\.role, capabilities: m\.capabilities \}, org\)/);
    assert.match(tell, /\[\[p\.moneyFacts, told\.filter\(m => movers\.has\(m\.user_id\)\)\], \[p\.facts, told\.filter\(m => !movers\.has\(m\.user_id\)\)\]\]/);
    assert.match(span(readCode('lib/club-schedule-trade-coach.ts'), 'tellClubOfTrade'), /moneyFacts: billLines\.length \?/);
  });
});

describe('the share measure (T6): over mirrors short', () => {
  const slot = (key: string, day: string): Slot => ({
    key, day, weekday: 2, week: day, startClock: '18:00', endClock: '19:30', startMs: Date.parse(`${day}T23:00:00Z`), endMs: Date.parse(`${day}T23:30:00Z`),
    venueId: 'v', facilityId: 'f', prime: false, weight: 1,
  } as unknown as Slot);
  const slots = [slot('a', '2027-01-05'), slot('b', '2027-01-12'), slot('c', '2027-01-19')];
  const teams = [{ id: 'A' }, { id: 'B' }] as never;
  it('a team with one more than its share is 1 over; one with one fewer is 1 short; a team with no share is never over', () => {
    const targets = { slots: new Map([['A', 1], ['B', 2]]), prime: new Map(), counts: 'practices' as const };
    const r = teamResults(slots, new Map([['a', ['A']], ['b', ['A']], ['c', ['B']]]), teams, targets);
    assert.deepEqual(r.map(x => [x.teamId, x.got, x.over, x.short]), [['A', 2, 1, 0], ['B', 1, 0, 1]]);
    const none = teamResults(slots, new Map([['a', ['A']]]), teams, { slots: new Map(), prime: new Map(), counts: 'practices' });
    assert.equal(none[0].over, 0);
  });
});

describe('the money people\'s notice (drawing tab 7; Ask 4 A)', () => {
  it('as drawn: the club owes the team, for a practice given', () => {
    const n = TRADE_OWED_NOTICE({ kind: 'give', team: '15U AAA', otherTeam: '13U AAA', cents: 10800, first: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30'), place: '' }, weekly: false, days: ['2027-01-26'] });
    // The amount never in the title: it goes by email and push and can't be checked again on open (/review 5D).
    assert.equal(n.title, 'The club owes 15U AAA money');
    assert.doesNotMatch(`${n.title} ${n.body}`, /\$/);
    assert.equal(n.body, 'They gave 13U AAA a practice they had paid for.');
    const read = readNoticeFacts({ facts: n.facts })!;
    assert.deepEqual(read.rows.map(r => r.label), ['Team', 'Amount', 'For']);
    assert.equal(read.rows[1].money, true);
    assert.deepEqual(read.rows[2], { label: 'For', value: 'A practice given to 13U AAA', detail: 'Tue, Jan 26' });
  });
  it('is a Needs-attention kind with its own resolver, on the club\'s Accounting card, and leaves when the payment is recorded', () => {
    const k = 'club_schedule_trade_owed' as const;
    assert.ok(NEEDS_ATTENTION_KINDS.includes(k));
    assert.equal(NOTIFICATION_CATEGORY[k], 'act');
    assert.ok(NOTIFICATION_EVENT_LABELS[k] && NOTIFICATION_EVENT_DESCRIPTIONS[k] && EVENT_ICONS[k] && PUSH_DEFAULT_ON_EVENTS.has(k));
    assert.equal(NOTIFICATION_SECTIONS.find(s => s.eventTypes.includes(k))!.label, 'Accounting');
    assert.match(readCode('lib/needs-attention.ts'), /club_schedule_trade_owed: tradeOwed,/);
    assert.match(span(readCode('lib/club-money-moves.ts'), 'clubApproveRequest'), /kinds: \[[^\]]*'club_schedule_trade_owed'\]/);
    assert.match(readCode('supabase/migrations/574_a_coach_gives_a_practice_and_the_bill_follows.sql'), /'club_schedule_trade_owed'/, 'in the needs-attention indexes');
  });
  it('reaches the club\'s Accounting people for that team, opens the request, and only when the club owes something', () => {
    const coach = readCode('lib/club-schedule-trade-coach.ts');
    assert.match(span(coach, 'tellOwed'), /clubAccountingUserIds\(p\.org,/);
    assert.match(span(coach, 'tellOwed'), /link: clubMoneyLinks\.requests\(p\.org\.slug, req\.id as string\)/);
    assert.match(span(coach, 'tellClubOfTrade'), /if \(p\.money && p\.money\.toPay > 0 && t\.kind !== 'like'\)/);
  });
});

describe('the offer nobody on the team can answer (owner 2026-11-30)', () => {
  it('names the offering team and the day — no amount, date due, note or bill', () => {
    const n = TRADE_NEEDS_MONEY_NOTICE({ offeringTeam: '15U AAA', scheduleName: 'Winter dome 2026–27', firstStartsAt: at('2027-01-26', '18:00'), give: true });
    assert.equal(n.title, '15U AAA sent your team a practice offer');
    assert.match(n.body, /^Winter dome 2026–27: Tue, Jan 26\. /);
    assert.doesNotMatch(JSON.stringify(n), /\$|due|note|bill/i);
  });
  it('a know kind, to the head coach only when the money offer reached nobody, opening the schedule (never the offer)', () => {
    const k = 'club_schedule_trade_needs_money' as const;
    assert.equal(NOTIFICATION_CATEGORY[k], 'know');
    assert.ok(!(NEEDS_ATTENTION_KINDS as readonly string[]).includes(k));
    assert.ok(NOTIFICATION_EVENT_LABELS[k] && NOTIFICATION_EVENT_DESCRIPTIONS[k] && EVENT_ICONS[k] && PUSH_DEFAULT_ON_EVENTS.has(k));
    assert.match(readCode('app/(consumer)/account/notifications/AccountNotificationsClient.tsx'), /'club_schedule_trade_needs_money'/);
    const coach = readCode('lib/club-schedule-trade-coach.ts');
    assert.match(span(coach, 'tellOffered'), /money && !told\.length/);
    const head = span(coach, 'tellHeadCoachNobodyCan');
    assert.match(head, /m\.coachRole === 'head_coach'/);
    assert.match(head, /link: `\/\$\{p\.org\.slug\}\/coaches\/teams\/\$\{p\.teamId\}\/schedule`/);
    assert.doesNotMatch(head, /offer=/);
  });
});

describe('the club\'s window (drawing tab 7)', () => {
  const row: ClubTradeRow = {
    tradeId: 't', offeringTeam: '15U AAA', askedTeam: '13U AAA', cadence: 'one', count: 1, kind: 'give',
    giveStartsAt: at('2027-01-26', '18:00'), takeStartsAt: at('2027-01-26', '18:00'), at: at('2027-01-05', '16:31'), by: 'Priya Nair', lapsesAt: null,
    moved: { cents: 10800, payer: '13U AAA' },
  };
  it('a give reads as one team to another, "1 given" on its day; the money column says who pays', () => {
    assert.equal(W.giveTeams(row), '15U AAA to 13U AAA');
    assert.equal(W.practices(row, false), '1 given');
    assert.equal(W.practices(row, true), '1 offered');
    assert.equal(W.which(row), 'Tue, Jan 26');
    assert.equal(W.movedCents(row.moved!.cents), '$108.00');
    assert.equal(W.movedPays('13U AAA'), '13U AAA pays');
    assert.equal(W.practices({ ...row, kind: 'like', count: 6 }, false), '6 each');
  });
  it('the second switch, as drawn, and the first switch\'s hint says "and price"', () => {
    assert.equal(W.givesName, 'Coaches can give practices and make uneven trades');
    assert.match(W.switchHint, /same length, share of a field and price/);
    assert.equal(W.givesOffBody(1), '1 open offer ends, and both teams’ coaches are told. Gives and trades already made stay.');
  });
  it('the route sends the figures only to a reader with the club\'s money access, and the window draws the column only then', () => {
    const route = readCode('app/api/admin/schedules/[scheduleId]/trades/route.ts');
    assert.equal((route.match(/clubTradesView\(r\.ctx\.org\.id, f\.ids, r\.canMoney\)/g) ?? []).length, 2);
    assert.match(span(readCode('lib/club-schedule-trade-coach.ts'), 'clubTradesView'), /\.\.\.\(canMoney \? \{ moved:/);
    const win = readCode('components/admin/kit/club/schedules/CoachTradesWindow.tsx');
    assert.match(win, /\{money && <th scope="col"/);
    assert.match(win, /jsonInit\('PATCH', which === 'gives' \? \{ gives: on \} : \{ on \}\)/);
  });
  it('a give is no longer dropped from the club\'s tables', () => {
    assert.match(span(readCode('lib/club-schedule-trade-coach.ts'), 'clubTradesView'), /if \(!give \|\| \(!take && t\.kind !== 'give'\)\) return null;/);
  });
  it('each switch ends only its own kinds\' offers, and the ended notice says which switch', () => {
    assert.match(span(readCode('lib/club-schedule-trade-coach.ts'), 'setScheduleTrades'), /const set = p\.which === 'gives' \? setCoachGives : setCoachTrades;/);
    assert.equal(TRADE_NOTICES.ended({ reason: 'switched_off', otherTeam: 'x', side: 'offered', lapsesAt: null, kind: 'give' }).body, 'The club turned off gives and uneven trades for this schedule.');
    assert.equal(TRADE_NOTICES.ended({ reason: 'switched_off', otherTeam: 'x', side: 'offered', lapsesAt: null, kind: 'like' }).body, 'The club turned trades off for this schedule.');
    assert.equal(tradeRefusalWords('switched_off'), 'The club has turned this kind of offer off for this schedule.');
  });
  it('the slot window and grid say "Given by" for a give', () => {
    assert.equal(W.slotGivenLine('15U AAA', at('2027-01-05', '16:31')), 'Given by 15U AAA on Jan 5; it was 15U AAA’s.');
    assert.match(span(readCode('lib/club-schedule-server.ts'), 'tradedSlots'), /t\.kind === 'give' \? \{ given: true \} : \{\}/);
    assert.match(readCode('components/admin/kit/club/schedules/ScheduleWindows.tsx'), /slot\.traded\.given/);
  });
});

describe('the request (drawing tab 7, "The request")', () => {
  const t: RequestTrade = {
    kind: 'give', otherTeam: '13U AAA', scheduleName: 'Winter dome 2026–27',
    first: { startsAt: at('2027-01-26', '18:00'), endsAt: at('2027-01-26', '19:30') }, days: ['2027-01-26'],
    agreedBy: ['Jordan Reyes', 'Priya Nair'], agreedTeams: ['15U AAA', '13U AAA'], agreedAt: at('2027-01-05', '16:31'),
  };
  it('titled for what it is, with For and Agreed by as drawn', () => {
    assert.equal(RT.title('15U AAA', '$108.00'), 'The club owes 15U AAA $108.00');
    assert.equal(RT.forDetail(t), 'Tue, Jan 26, 6:00–7:30 p.m., Winter dome 2026–27');
    assert.equal(RT.agreedBy(t), 'Jordan Reyes and Priya Nair');
    assert.equal(RT.agreedDetail(t), '15U AAA and 13U AAA, Jan 5');
    assert.equal(RT.agreedBy({ ...t, agreedBy: [null, 'Priya Nair'] }), 'A 15U AAA coach and Priya Nair');
  });
  it('the window uses them only for a trade\'s request', () => {
    const win = readCode('components/admin/kit/club/money/RequestWindows.tsx');
    assert.match(win, /trade \? RT\.title\(r\.teamName, money\(r\.amount\)\) : `\$\{r\.teamName\} asks the club for/);
    assert.match(readCode('app/api/admin/accounting/payment-requests/route.ts'), /tradesForRequests\(ctx\.org\.id, rawRows\)/);
  });
});
