/**
 * CAMPS ANSWERS, SESSION 1 (owner ruled 2026-12-25; docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md, answers 3 to 5).
 *   3. a camp takes sign-ups until its LAST session still on starts, or the end of "Sign up by" when that is earlier;
 *   4. a child still waiting for review keeps Approve and Decline until the camp ends, and every count includes them;
 *   5. Move and Put on the waitlist email the family where the child now stands and what they owe or are owed.
 */
import './_camps-open-for-test.ts';
import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { readFileSync } from 'node:fs';
import { campSignupByDay, lastSessionStartDay, lastSessionStartsAt, type CampSession } from '../../lib/club-event-camp.ts';
import { CAMP_WORDS } from '../../lib/club-event-camp-words.ts';
import { FREE_PRICE_DRAFT, checkEventDraft, type ClubEvent, type ClubEventDraft } from '../../lib/club-events.ts';
import { signupByDay, signupClosesAt, signupTakesChanges } from '../../lib/club-event-signup.ts';
import {
  CAMP_SIGNUP_WORDS as W, campMoveChoice, campMoveLine, campMoveOwes, campPressOpen, campRowActs, campWaitingCount, familyStateWords, type CampAdminRow, type CampAdminCamp, type CampAdminSession, type CampChildState,
} from '../../lib/club-camp-signup.ts';
import { campCounted, campLateFrom, campRestLate } from '../../lib/club-camp-money.ts';
import { CAMP_MONEY_WORDS as MW, campChangeMoneyLine } from '../../lib/club-camp-money-words.ts';
import { billingTestLoader } from './_billing-test-loader.ts';

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const ID3 = '44444444-4444-4444-8444-444444444444';
const VENUE = '33333333-3333-4333-8333-333333333333';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

const session = (id: string, name: string, days: string[], cancelled = false): CampSession =>
  ({ id, name, days, startTime: '09:00', endTime: '15:00', spots: 24, priceCents: 20000, earlyPriceCents: null, depositCents: null, ...(cancelled ? { cancelled } : {}) }) as CampSession;
const WEEK1 = session(ID1, 'Week 1', ['2027-07-05', '2027-07-06', '2027-07-07']);
const WEEK2 = session(ID2, 'Week 2', ['2027-07-12', '2027-07-13']);
const WEEK3 = session(ID3, 'Week 3', ['2027-07-19', '2027-07-20']);

/** The camp's row copies its FIRST session's day and time (mig 660), whatever is cancelled. */
const camp = (sessions: CampSession[], closesOn: string | null = null, extra: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e1', name: 'Summer skills camp', kind: 'camp', startsOn: '2027-07-05', endsOn: '2027-07-20', allDay: false, startTime: '09:00', endTime: '15:00',
  cancelledAt: null, shownTo: 'everyone', signup: { on: true, who: 'family', spots: null, closesOn }, paid: null,
  camp: { settings: { bornFrom: null, bornTo: null, overnight: false, earlyBirdUntil: null, restDueOn: null, autoAccept: false, offerDays: 3 }, sessions }, ...extra,
}) as unknown as ClubEvent;

describe('3 · sign-ups stay open until the last session still on starts', () => {
  it('a three-week camp takes sign-ups after week 1 starts, and stops when week 3 does (9:00 a.m. Toronto)', () => {
    const c = camp([WEEK1, WEEK2, WEEK3]);
    assert.equal(signupClosesAt(c), '2027-07-19T13:00:00.000Z');
    assert.equal(signupTakesChanges(c, '2027-07-08T12:00:00.000Z'), true, 'after week 1 began');
    assert.equal(signupTakesChanges(c, '2027-07-19T12:59:00.000Z'), true);
    assert.equal(signupTakesChanges(c, '2027-07-19T13:00:00.000Z'), false);
  });
  it('a cancelled last session doesn\'t hold it open; every session cancelled falls back to the camp\'s own start', () => {
    assert.equal(signupClosesAt(camp([WEEK1, WEEK2, { ...WEEK3, cancelled: true }])), '2027-07-12T13:00:00.000Z');
    assert.equal(signupClosesAt(camp([{ ...WEEK1, cancelled: true }])), '2027-07-05T13:00:00.000Z');
    assert.equal(lastSessionStartsAt([{ ...WEEK1, cancelled: true }]), null);
  });
  it('"Sign up by" closes it at the end of that day when earlier, before or after the first session', () => {
    assert.equal(signupClosesAt(camp([WEEK1, WEEK2, WEEK3], '2027-06-30')), '2027-07-01T04:00:00.000Z');
    assert.equal(signupClosesAt(camp([WEEK1, WEEK2, WEEK3], '2027-07-10')), '2027-07-11T04:00:00.000Z');
  });
  it('"Sign up by" later than the last start changes nothing: the last session\'s start is sooner', () => {
    assert.equal(signupClosesAt(camp([WEEK1, WEEK2, { ...WEEK3, cancelled: true }], '2027-07-19')), '2027-07-12T13:00:00.000Z');
    assert.equal(signupClosesAt(camp([WEEK1, WEEK2], '2027-07-12')), '2027-07-12T13:00:00.000Z', 'on the last day, the start comes first');
  });
  it('an event that isn\'t a camp still closes when it starts', () => {
    const banquet = camp([], null, { kind: 'banquet', camp: null } as Partial<ClubEvent>);
    assert.equal(signupClosesAt(banquet), '2027-07-05T13:00:00.000Z');
  });
  it('the day a family reads is the last day they really can sign up', () => {
    assert.equal(campSignupByDay(null, [WEEK1, WEEK2]), '2027-07-12');
    assert.equal(campSignupByDay('2027-07-10', [WEEK1, WEEK2]), '2027-07-10');
    assert.equal(campSignupByDay('2027-07-12', [WEEK1, { ...WEEK2, cancelled: true }]), '2027-07-05', 'the session it named was cancelled');
    assert.equal(signupByDay(camp([WEEK1, { ...WEEK2, cancelled: true }], '2027-07-12')), '2027-07-05', 'the club\'s own page says the same');
    assert.equal(signupByDay(camp([WEEK1, WEEK2])), '2027-07-12');
    assert.equal(lastSessionStartDay([WEEK2, WEEK1]), '2027-07-12', 'by first day, not by order');
  });

  const draft = (signupClosesOn: string, extra: Partial<ClubEventDraft> = {}): ClubEventDraft => ({
    name: 'Summer skills camp', kind: 'camp', startsOn: '', endsOn: '', severalDays: false, allDay: false, startTime: '', endTime: '',
    venueId: VENUE, shownTo: 'everyone', about: '', signupsOn: true, signupSpots: '', signupClosesOn, signupWho: 'family', ...FREE_PRICE_DRAFT, taxClass: '',
    sessions: [
      { id: ID1, name: 'Week 1', mode: 'run', firstDay: '2027-07-05', lastDay: '2027-07-09', dates: [], startTime: '09:00', endTime: '15:00', spots: '24', price: '', earlyPrice: '' },
      { id: ID2, name: 'Week 2', mode: 'run', firstDay: '2027-07-12', lastDay: '2027-07-16', dates: [], startTime: '09:00', endTime: '15:00', spots: '24', price: '', earlyPrice: '' },
    ], bornFrom: '2015', bornTo: '2019', ...extra,
  });
  it('the club\'s window takes a "Sign up by" up to the last session\'s first day, and refuses one after it', () => {
    const between = checkEventDraft(draft('2027-07-10'));
    assert.ok(between.ok, JSON.stringify(!between.ok && between.errors));
    assert.equal(between.value.signup.closesOn, '2027-07-10');
    assert.ok(checkEventDraft(draft('2027-07-12')).ok, 'the last session\'s first day itself');
    const after = checkEventDraft(draft('2027-07-13'));
    assert.equal(after.ok, false);
    if (!after.ok) assert.equal(after.errors.signupClosesOn, CAMP_WORDS.check.signUpByAfter);
  });
  it('the database asks the same: the latest start among sessions not cancelled, the earlier of that and "Sign up by"', () => {
    const sql = read('supabase/migrations/679_a_camp_takes_sign_ups_until_its_last_session.sql');
    assert.match(sql, /select max\(club_camp_session_starts_at\(s\)\) from club_event_sessions s where s\.event_id = e\.id and s\.cancelled_at is null/);
    assert.match(sql, /select least\(u\.latest, coalesce\(/);
    assert.match(sql, /signup_closes_on is null or kind in \('camp', 'clinic'\) or signup_closes_on <= starts_on/);
  });
});

const listSession = (o: Partial<CampAdminSession> = {}): CampAdminSession =>
  ({ id: ID1, name: 'Week 1', when: '', spots: 24, held: 10, waiting: 0, cancelled: false, started: true, firstDay: '2027-07-05', priceCents: null, earlyPriceCents: null, ...o });
const listCamp = (o: Partial<CampAdminCamp> = {}): CampAdminCamp => ({
  id: 'e1', name: 'Summer skills camp', kind: 'camp', endsOn: '2027-07-20', cancelled: false, ended: false, signupsOn: true, closesOn: null,
  autoAccept: false, offerDays: 3, earlyBirdUntil: null, sessions: [listSession(), listSession({ id: ID2, name: 'Week 2', started: false })], ...o,
});

describe('4 · a child still waiting on a session that has started', () => {
  const acts = (state: CampChildState, s: Partial<CampAdminSession> = {}, c: Partial<CampAdminCamp> = {}) =>
    campRowActs({ state, waitlistPosition: 1 }, listSession(s), listCamp(c));
  it('keeps Approve and Decline, and gets nothing else back', () => {
    assert.deepEqual(acts('review'), { primary: 'approve', menu: ['decline', 'send_link'] });
  });
  it('loses them once the camp ends, or when the session or camp is cancelled', () => {
    const linkOnly = { primary: null, menu: ['send_link'] };
    assert.deepEqual(acts('review', {}, { ended: true }), linkOnly);
    assert.deepEqual(acts('review', { cancelled: true }), linkOnly);
    assert.deepEqual(acts('review', {}, { cancelled: true }), linkOnly);
  });
  it('a child accepted, waiting in line or offered there is as before: only the link', () => {
    for (const state of ['accepted', 'waitlist', 'offered'] as const) assert.deepEqual(acts(state), { primary: null, menu: ['send_link'] }, state);
  });
  it('a page left open can\'t press what the list no longer offers', () => {
    const started = { cancelled: false, started: true };
    const on = { cancelled: false, ended: false };
    assert.equal(campPressOpen('approve', 'review', started, on), true);
    assert.equal(campPressOpen('decline', 'review', started, on), true);
    assert.equal(campPressOpen('move', 'review', started, on), false);
    assert.equal(campPressOpen('waitlist', 'review', started, on), false);
    assert.equal(campPressOpen('decline', 'accepted', started, on), false);
    assert.equal(campPressOpen('approve', 'review', started, { cancelled: false, ended: true }), false);
    assert.equal(campPressOpen('approve', 'review', undefined, on), false);
  });
  it('a child approved after the rest-due day is late from the day after they were accepted, never before', () => {
    assert.equal(campLateFrom('2027-06-28', '2027-07-07T14:00:00Z'), '2027-07-07');
    assert.equal(campLateFrom('2027-06-28', '2027-05-20T14:00:00Z'), '2027-06-28');
    assert.equal(campLateFrom(null, '2027-07-07T14:00:00Z'), null, 'a camp with no rest-due day has no late');
    assert.equal(campRestLate('accepted', 20000, campLateFrom('2027-06-28', '2027-07-07T14:00:00Z'), '2027-07-07'), false);
    assert.equal(campRestLate('accepted', 20000, campLateFrom('2027-06-28', '2027-07-07T14:00:00Z'), '2027-07-08'), true);
  });
  it('the waiting count includes them until the camp ends, never a cancelled session\'s', () => {
    const rows = [{ state: 'review' as const, sessionId: ID1 }, { state: 'review' as const, sessionId: ID2 }, { state: 'accepted' as const, sessionId: ID1 }];
    assert.equal(campWaitingCount([listCamp()], rows), 2);
    assert.equal(campWaitingCount([listCamp({ ended: true })], rows), 0);
    assert.equal(campWaitingCount([listCamp({ sessions: [listSession({ cancelled: true }), listSession({ id: ID2, started: false })] })], rows), 1);
  });
  it('the sidebar, This morning and Today ask one server count, and it leaves out what can\'t be pressed', () => {
    const src = read('lib/club-camp-signup-server.ts');
    assert.match(src, /\.eq\('state', 'review'\)\.gte\('camp\.ends_on', today\)\.is\('camp\.cancelled_at', null\)\.is\('session\.cancelled_at', null\)/);
    assert.match(read('lib/club-brief.ts'), /countCampToReview/);
    for (const f of ['lib/club-brief.ts', 'lib/club-camp-signup-server.ts']) assert.doesNotMatch(read(f), /countCampSignupsWaiting/, f);
  });
});

describe('5 · what the family is told after a move or a place on the waitlist', () => {
  const line = (state: string, priceCents: number, heldCents: number, dueCents?: number, restDueOn: string | null = null, o: { clearing?: boolean } = {}) => {
    const owedCents = state === 'accepted' ? Math.max(0, priceCents - heldCents) : 0;
    return campChangeMoneyLine(state, { session: 'Week 2', club: 'Riverdale', priceCents, heldCents, owedCents, dueCents: dueCents ?? owedCents, restDueOn, clearing: false, ...o });
  };
  it('a dearer session: the price, what is still owed, and when', () => {
    assert.equal(line('accepted', 25000, 20000), 'Week 2 costs $250.00, and $50.00 of it is still owed, due now. Your sign-up page shows how to pay.');
    assert.equal(line('accepted', 25000, 20000, 0, '2027-06-28'), 'Week 2 costs $250.00, and $50.00 of it is still owed, by Mon, Jun 28. Your sign-up page shows how to pay.');
  });
  it('a cheaper session: the club owes the difference; a free one owes it all back', () => {
    assert.equal(line('accepted', 15000, 20000), 'Week 2 costs $150.00, $50.00 less than you paid. Riverdale owes you the difference. We’ll email you when it’s refunded.');
    assert.equal(line('accepted', 0, 20000), 'Week 2 is free, so Riverdale owes you $200.00 back. We’ll email you when it’s refunded.');
  });
  it('a bank payment still on its way is never called money paid', () => {
    assert.equal(line('accepted', 15000, 20000, 0, null, { clearing: true }), 'Week 2 costs $150.00, $50.00 less than your payments. Your bank payment hasn’t cleared yet. Once it does, Riverdale owes you $50.00 back, and we’ll email you when it’s refunded.');
  });
  it('the same price with it paid: nothing more is owed; nothing paid: the whole price', () => {
    assert.equal(line('accepted', 20000, 20000), 'Week 2 costs $200.00, and nothing more is owed.');
    assert.equal(line('accepted', 20000, 0), 'Week 2 costs $200.00, due now. Your sign-up page shows how to pay.');
  });
  it('a full session: on its waitlist, and nothing is owed unless a spot opens; waiting for review, unless accepted', () => {
    assert.equal(line('waitlist', 20000, 0), 'Week 2 costs $200.00. Nothing is owed unless your child gets a spot.');
    assert.equal(line('review', 20000, 0), 'Week 2 costs $200.00. Nothing is owed unless your child is accepted.');
    assert.equal(line('waitlist', 0, 0), 'Week 2 is free, so nothing is owed for it.');
  });
  it('says where the child now stands, and never names a child', () => {
    const E = W.email.changed;
    assert.equal(E.place('accepted', 'Riverdale', 'Week 2', null), 'Your child is accepted in Week 2.');
    assert.match(E.place('review', 'Riverdale', 'Week 2', null)!, /^Riverdale hasn’t accepted your child in Week 2 yet\./);
    assert.match(E.place('waitlist', 'Riverdale', 'Week 2', 3)!, /^Your child is 3rd on the waitlist for Week 2\./);
    assert.equal(E.moved('Riverdale', 'Week 1', 'Week 2', 'Summer skills camp', 'Mon to Fri, Jul 12–16'), 'Riverdale moved a child on your sign-up from Week 1 to Week 2 of Summer skills camp, Mon to Fri, Jul 12–16.');
    const src = read('lib/club-camp-signup-server.ts');
    const body = src.slice(src.indexOf('export async function sendCampChange'), src.indexOf('// ─── Your sign-up'));
    assert.doesNotMatch(body, /first_name|last_name|birth_year/);
  });
  it('a dearer session the family didn\'t ask for says how to say no; an approval after the start says it has started', () => {
    assert.equal(W.email.changed.dearer('Riverdale', true), 'If you don’t want this change, contact Riverdale before you pay. You can also take your child off, or ask to withdraw, on your sign-up page.');
    assert.equal(W.email.accepted.started('Week 1', 'Riverdale', true), 'Week 1 has already started. If your child can’t attend, contact Riverdale before you pay.');
    assert.equal(W.email.accepted.started('Week 1', 'Riverdale', false), 'Week 1 has already started. If your child can’t attend, contact Riverdale.');
    const src = read('lib/club-camp-signup-server.ts');
    assert.match(src, /sessionStarted\(s\) \? \[W\.email\.accepted\.started\(/);
    assert.match(src, /if \(\(r\.price_cents \?\? 0\) <= change\.fromPriceCents\) return null;/);
  });
  it('Move and Put on the waitlist start with Email the family ticked', () => {
    for (const f of ['CampMoveWindow', 'CampSignupsScreen']) assert.match(read(`components/admin/kit/club/events/${f}.tsx`), /useState\(true\)|setTell\(true\)/, `${f}: ticked to start`);
  });
});

describe('the Move window says the money before the press (owner yes 2026-12-30)', () => {
  type Who = Pick<CampAdminRow, 'state' | 'signedUpOn' | 'priceCents' | 'money'>;
  /** Dev, accepted in a $250.00 session. `paid` counts toward the price and is held, unless a case says otherwise. */
  const dev = (paid: number, o: Partial<Who> = {}, m: object = {}): Who => ({ state: 'accepted', signedUpOn: '2027-05-20', priceCents: 25000,
    money: { priceCents: 25000, heldCents: paid, countedCents: paid, owedCents: Math.max(0, 25000 - paid), clearingCents: 0, paying: false, giveBackCents: 0, lateSince: null, asks: false, toSend: 0, fullBack: false, ...m }, ...o });
  const to = (o: Partial<CampAdminSession> = {}) => listSession({ started: false, priceCents: 25000, ...o });
  const camp = (o: Partial<CampAdminCamp> = {}) => listCamp(o);
  const line = (w: Who, s: CampAdminSession, c = camp()) => campMoveLine(w, campMoveChoice(w, s, c), 'Dev');
  const full = { held: 24 };

  it('paid: a cheaper session owes the family back, a dearer one is owed, the same price owes nothing', () => {
    assert.equal(line(dev(25000), to({ priceCents: 20000 })), '$50.00 less than Dev’s family paid. You’ll owe them $50.00 back.');
    assert.equal(line(dev(25000), to({ priceCents: 30000 })), '$50.00 more. Dev’s family will owe $50.00.');
    assert.equal(line(dev(25000), to()), 'Same price. Nothing more is owed.');
    assert.equal(line(dev(25000), to({ priceCents: null })), '$250.00 less than Dev’s family paid. You’ll owe them $250.00 back.');
    assert.equal(line(dev(25000, {}, { clearingCents: 25000 }), to({ priceCents: 20000 })), '$50.00 less than Dev’s family paid. You’ll owe them $50.00 back once their bank payment clears.');
  });
  it('a deposit paid, or nothing paid: what will be owed in all', () => {
    assert.equal(line(dev(10000), to({ priceCents: 30000 })), '$50.00 more. Dev’s family will owe $200.00.');
    assert.equal(line(dev(20000), to({ priceCents: 20000 })), '$50.00 less. What you received covers it.');
    assert.equal(line(dev(0), to()), 'Same price. Dev’s family will owe $250.00.');
    assert.equal(line(dev(0), to({ priceCents: null })), 'This session is free. Nothing is owed for it.');
  });
  it('money given back for good isn\'t owed again: the figure is the database\'s, not price less held', () => {
    assert.equal(line(dev(20000, {}, { countedCents: 25000, owedCents: 0 }), to({ priceCents: 30000 })), '$50.00 more. Dev’s family will owe $50.00.');
  });
  it('a child in a free session whose money went back owes a priced session in full (owner 2026-12-30)', () => {
    // Paid $100.00, moved to a free session, given the $100.00 difference back: none of it counts toward the next price.
    const counted = campCounted({ paidCents: 10000, clearingCents: 0, backOwedCents: 10000 });
    assert.equal(counted, 0);
    assert.equal(line(dev(0, { priceCents: null }, { priceCents: 0, countedCents: counted, owedCents: 0 }), to({ priceCents: 15000 })), '$150.00 more. Dev’s family will owe $150.00.');
    assert.equal(campCounted({ paidCents: 10000, clearingCents: 5000, backOwedCents: 10000 }), 5000, 'a cancel\'s refund is owed again too');
    const src = read('lib/club-camp-money-club-server.ts');
    assert.match(src, /m\.priceCents <= 0 && counted <= 0 && !asks && !toSend\) continue;/);
    assert.match(src, /countedCents: counted,/);
    assert.match(read('lib/club-camp-money-server.ts'), /backOwedCents: cents\(r\.back_owed_cents\)/);
  });
  it('a child not accepted there owes nothing yet; a camp that accepts by itself takes them in', () => {
    const waiting = dev(0, { state: 'review' });
    assert.equal(line(waiting, to({ priceCents: 30000 })), '$300.00 is owed only if Dev is accepted.');
    assert.equal(line(waiting, to({ priceCents: 30000 }), camp({ autoAccept: true })), '$50.00 more. Dev’s family will owe $300.00.');
    assert.equal(line(dev(0), to(full)), 'Dev goes to the back of its waitlist. $250.00 is owed only if Dev gets a spot.');
  });
  it('a full session, or one with a line, can\'t be picked once money was received', () => {
    for (const s of [to(full), to({ waiting: 1 })]) {
      assert.equal(campMoveChoice(dev(25000), s, camp()).blocked, true);
      assert.equal(campMoveChoice(dev(0), s, camp()).blocked, false);
    }
    assert.equal(campMoveChoice(dev(25000), to(), camp()).blocked, false);
  });
  it('the price is the one this child would be charged: early bird by their own sign-up day, its last day included', () => {
    const s = to({ priceCents: 30000, earlyPriceCents: 22500 });
    const price = (until: string | null) => { const c = campMoveChoice(dev(0), s, camp({ earlyBirdUntil: until })); return [c.cents, c.early]; };
    assert.deepEqual([price('2027-05-20'), price('2027-05-19'), price(null)], [[22500, true], [30000, false], [30000, false]]);
  });
  it('a camp with no prices says nothing about money, and still says the waitlist', () => {
    const free: Who = { state: 'accepted', signedUpOn: '2027-05-20', priceCents: null, money: null };
    assert.equal(line(free, to({ priceCents: null })), null);
    assert.equal(line(free, to({ priceCents: null, ...full })), 'Dev goes to the back of its waitlist.');
  });
  it('the database still charges and lands a move by the rules copied here', () => {
    const sql = read('supabase/migrations/683_a_moved_child_can_pay_leave_or_have_it_all_back.sql');
    const fn = sql.slice(sql.indexOf('FUNCTION public.club_camp_move_child('));
    assert.match(fn, /v_r\.signed_up_on <= v_e\.early_bird_until/);
    assert.match(fn, /coalesce\(v_held, 0\) > 0 and \(club_camp_session_held\(p_session\) >= v_s\.spots\s+or exists \([^;]+w\.state = 'waitlist'\)\)\) then\s+raise exception using errcode = 'ES096'/);
    assert.match(fn, /when v_r\.state in \('accepted', 'offered'\) or v_e\.camp_auto_accept then 'accepted' else 'review'/);
    assert.match(sql, /r\.price - coalesce\(g\.paid, 0\) - coalesce\(g\.clearing, 0\) \+ coalesce\(b\.back_owed, 0\)/);
  });
});

describe('the club\'s presses, on the server', () => {
  afterEach(() => mock.timers.reset());
  /** Week 1 is under way (Wednesday, July 7) unless a test says otherwise. */
  function server(row: { session_id: string; state: CampChildState; price_cents?: number }, opts: { offered?: string[]; told?: boolean; owesMore?: boolean; fullBack?: boolean; promiseEnded?: boolean; record?: boolean; terms?: unknown; rpcError?: { code: string; details?: string } } = {}) {
    const sent: unknown[] = [];
    const calls: string[] = [];
    const args: Record<string, unknown>[] = [];
    const chain = (data: unknown) => { const q: Record<string, unknown> = { maybeSingle: async () => ({ data, error: null }) }; q.eq = () => q; q.select = () => q; return q; };
    const load = billingTestLoader({
      './supabase-admin': { supabaseAdmin: {
        from: () => ({ select: () => chain({ id: 'r1', event_id: 'e1', signup_id: 'u1', child: { first_name: 'Maya' }, ...row }) }),
        rpc: async (fn: string, a: Record<string, unknown>) => {
          calls.push(fn); args.push(a);
          return opts.rpcError ? { data: null, error: opts.rpcError }
            : { data: { offered: opts.offered ?? [], row: 'new-row', owesMore: opts.owesMore ?? false, fullBack: opts.fullBack ?? false, promiseEnded: opts.promiseEnded ?? false }, error: null };
        },
      } },
      './camps-open': { campsOpen: () => true },
      './org-audit': { writeOrgAudit: async () => {}, writeOrgAuditFirst: async () => {} },
      './club-form-server': {}, './club-form-staff': {}, './club-events-server': {}, './club-camp-terms-server': { readCampTerms: async () => opts.terms ?? null }, './club-camp-money-club-server': {},
      './club-camp-money-server': { closeCampPageOf: async () => ({}), campRecordOfSignup: async () => (opts.record ? { id: 'rec' } : null) },
      './club-camp-signup-server': {
        sendCampDecision: async (id: string, kind: string) => { sent.push([id, kind]); return true; },
        sendCampChange: async (id: string, change: unknown) => { sent.push([id, change]); return opts.told ?? true; },
        sendCampOffersQuietly: async (ids: string[]) => { if (ids.length) sent.push(['offers', ids]); },
      },
    });
    return { ...(load('lib/club-camp-admin-server.ts') as typeof import('../../lib/club-camp-admin-server.ts')), sent, calls, args };
  }
  const org = { id: 'o1', name: 'Riverdale', slug: 'riverdale', planId: 'club' as const, subscriptionStatus: 'active' as const, enabledAddons: [] };
  const three = camp([WEEK1, WEEK2, WEEK3]);
  const at = (now: string) => mock.timers.enable({ apis: ['Date'], now: new Date(now) });

  it('Approve after the session started goes through; after the camp ended it is refused before the database is asked', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID1, state: 'review' });
    assert.equal((await s.campClubDecide(org, three, 'r1', 'approve', 'me')).ok, true);
    assert.deepEqual(s.sent, [['r1', 'accepted']]);
    mock.timers.reset();
    at('2027-07-21T12:00:00Z');
    const late = server({ session_id: ID1, state: 'review' });
    const r = await late.campClubDecide(org, three, 'r1', 'approve', 'me');
    assert.deepEqual([r.ok, !r.ok && r.status, late.calls], [false, 409, []]);
  });
  it('Move and Put on the waitlist stay closed on a started session', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID1, state: 'review' });
    assert.equal((await s.campClubMove(org, three, 'r1', ID2, 'me', true)).ok, false);
    assert.equal((await s.campClubDecide(org, three, 'r1', 'waitlist', 'me', true)).ok, false);
    assert.deepEqual([s.sent, s.calls], [[], []]);
  });
  it('a move to a session that has started or was cancelled is refused, and says which', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID2, state: 'accepted' });
    for (const [event, to] of [[three, ID1], [camp([WEEK1, WEEK2, { ...WEEK3, cancelled: true }]), ID3]] as const) {
      const r = await s.campClubMove(org, event, 'r1', to, 'me', true);
      assert.equal(!r.ok && r.error, W.check.sessionClosed(to === ID1 ? 'Week 1' : 'Week 3'));
    }
    assert.deepEqual(s.calls, []);
  });
  it('a move emails the family about the NEW row, before the freed spot\'s offer; unticked, nobody is emailed', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID2, state: 'accepted', price_cents: 20000 }, { offered: ['r9'] });
    assert.deepEqual(await s.campClubMove(org, three, 'r1', ID3, 'me', true), { ok: true, told: true });
    assert.deepEqual(s.sent, [['new-row', { kind: 'moved', from: 'Week 2', fromPriceCents: 20000, asked: false, fullBack: false, promiseEnded: false }], ['offers', ['r9']]]);
    const quiet = server({ session_id: ID2, state: 'accepted' });
    assert.deepEqual(await quiet.campClubMove(org, three, 'r1', ID3, 'me', false), { ok: true, told: undefined });
    assert.deepEqual(quiet.sent, []);
  });
  it('Put on the waitlist emails when ticked, and an email that didn\'t go never undoes the press', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID2, state: 'accepted' }, { told: false });
    assert.deepEqual(await s.campClubDecide(org, three, 'r1', 'waitlist', 'me', true), { ok: true, told: false });
    assert.deepEqual(s.sent, [['r1', { kind: 'waitlisted' }]]);
  });
  it('a paid child moved to a full session is refused by the database, and nobody is emailed', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID2, state: 'accepted' }, { rpcError: { code: 'ES096', details: 'full' } });
    const r = await s.campClubMove(org, three, 'r1', ID3, 'me', true);
    assert.equal(r.ok, false);
    assert.deepEqual(s.sent, []);
  });

  it('a move that leaves the family owing more is emailed though the tick was cleared, and says whether everything goes back', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID2, state: 'accepted', price_cents: 20000 }, { owesMore: true, fullBack: true, record: true });
    assert.deepEqual(await s.campClubMove(org, three, 'r1', ID3, 'me', false), { ok: true, told: true });
    assert.deepEqual(s.sent, [['new-row', { kind: 'moved', from: 'Week 2', fromPriceCents: 20000, asked: false, fullBack: true, promiseEnded: false }]]);
    assert.deepEqual([s.args[0].p_asked, s.args[0].p_terms], [false, null], 'a sign-up with a money record keeps its own terms');
    const asked = server({ session_id: ID2, state: 'accepted' }, { owesMore: true });
    await asked.campClubMove(org, three, 'r1', ID3, 'me', false, true);
    assert.equal(asked.args[0].p_asked, true);
    const over = server({ session_id: ID2, state: 'accepted', price_cents: 20000 }, { promiseEnded: true, record: true });
    assert.deepEqual(await over.campClubMove(org, three, 'r1', ID3, 'me', false, true), { ok: true, told: true }, 'a promise in writing never ends in silence');
    assert.deepEqual(over.sent, [['new-row', { kind: 'moved', from: 'Week 2', fromPriceCents: 20000, asked: true, fullBack: false, promiseEnded: true }]]);
    assert.equal(W.email.changed.promiseEnded('Riverdale'), 'Because you asked for this change, the full refund Riverdale promised after the earlier move no longer applies. If you didn’t ask for it, contact Riverdale.');
  });
  it('a sign-up that never had a price takes its terms with the move; a club without them is told what is missing', async () => {
    at('2027-07-07T12:00:00Z');
    const terms = { refundPolicy: 'Full refund up to 14 days before.' };
    const s = server({ session_id: ID2, state: 'accepted' }, { terms });
    await s.campClubMove(org, three, 'r1', ID3, 'me', true);
    assert.deepEqual(s.args[0].p_terms, terms);
    const shut = server({ session_id: ID2, state: 'accepted' }, { terms: 'shut', rpcError: { code: 'ES001' } });
    const r = await shut.campClubMove(org, three, 'r1', ID3, 'me', true);
    assert.deepEqual([!r.ok && r.error, shut.args[0].p_terms, shut.sent], [MW.check.noTerms, null, []]);
  });
  it('Take off: on a child who is in, once the session has started, and after the camp ended too', async () => {
    at('2027-07-07T12:00:00Z');
    const s = server({ session_id: ID1, state: 'accepted' });
    assert.equal((await s.campClubDecide(org, three, 'r1', 'take_off', 'me')).ok, true);
    assert.deepEqual([s.sent, s.args[0].p_act], [[['r1', 'taken_off']], 'take_off']);
    for (const row of [{ session_id: ID2, state: 'accepted' as const }, { session_id: ID1, state: 'review' as const }]) {
      const no = server(row);
      assert.equal((await no.campClubDecide(org, three, 'r1', 'take_off', 'me')).ok, false);
      assert.deepEqual(no.calls, []);
    }
    mock.timers.reset();
    at('2027-07-31T12:00:00Z');
    assert.equal((await server({ session_id: ID1, state: 'accepted' }).campClubDecide(org, three, 'r1', 'take_off', 'me')).ok, true);
  });
});

describe('the four calls of walk §735 and the refund rule (owner 2026-12-30)', () => {
  const m = (o: object = {}) => ({ priceCents: 20000, heldCents: 0, countedCents: 0, owedCents: 20000, clearingCents: 0, paying: false, giveBackCents: 0, lateSince: null, asks: false, toSend: 0, ...o });
  const started = listSession({ started: true });
  it('Take off is offered while an unpaid child in a started session owes, and nowhere else', () => {
    const acts = (money: object | null, s = started, c = listCamp(), state: CampChildState = 'accepted') => {
      const a = campRowActs({ state, waitlistPosition: null, money: money as never }, s, c);
      return [a.primary, ...a.menu];
    };
    assert.deepEqual(acts(m()), ['received', 'take_off', 'send_link']);
    assert.deepEqual(acts(m(), started, listCamp({ ended: true })), ['received', 'take_off', 'send_link'], 'the fee outlives the camp');
    for (const [why, money, s, c] of [
      ['paid something: Refund takes them off', m({ heldCents: 5000, owedCents: 15000 }), started, listCamp()],
      ['nothing owed', m({ owedCents: 0 }), started, listCamp()], ['on the payment page', m({ paying: true }), started, listCamp()],
      ['not started: Decline does it', m(), listSession({ started: false }), listCamp()], ['a free session', null, started, listCamp()],
      ['a cancelled session', m({ owedCents: 0 }), listSession({ started: true, cancelled: true }), listCamp()],
    ] as const) assert.ok(!acts(money, s, c).includes('take_off'), why);
  });
  it('the email is a must when they will owe more, and everything back is promised only to a family that has paid', () => {
    const who = (o: object, state: CampChildState = 'accepted') => ({ state, money: m(o) as never });
    const to = (cents: number, lands: 'accepted' | 'review' | 'waitlist' = 'accepted') => ({ cents, lands });
    const paid = { heldCents: 20000, countedCents: 20000, owedCents: 0 };
    assert.deepEqual(campMoveOwes(who(paid), to(25000)), { more: true, promise: true });
    assert.deepEqual(campMoveOwes(who(paid), to(20000)), { more: false, promise: false });
    assert.deepEqual(campMoveOwes(who({}), to(25000)), { more: true, promise: false }, 'nothing paid: nothing to give back');
    assert.deepEqual(campMoveOwes(who({}), to(15000)), { more: false, promise: false }, 'owes less than now');
    assert.deepEqual(campMoveOwes(who({ owedCents: 0 }, 'review'), to(20000)), { more: true, promise: false }, 'the move takes them in');
    assert.deepEqual(campMoveOwes(who({}), to(25000, 'waitlist')), { more: false, promise: false }, 'on a waitlist nothing is owed');
    // A second move, to a session that still costs more than was paid: the promise the first one made stands unless the family asked.
    const second = { heldCents: 20000, countedCents: 20000, owedCents: 10000, fullBack: true };
    assert.deepEqual(campMoveOwes(who(second), to(25000)), { more: false, promise: true });
    assert.deepEqual(campMoveOwes(who({ ...second, fullBack: false }), to(25000)), { more: false, promise: false }, 'no promise to keep');
    assert.deepEqual(campMoveOwes(who(second), to(20000)), { more: false, promise: false }, 'nothing more is owed');
    assert.deepEqual(campMoveOwes({ state: 'accepted', money: null }, to(20000)), { more: true, promise: false }, 'a free sign-up');
  });
  it('the family reads the promise in the email, and what the club can press holds to it', () => {
    assert.equal(W.email.changed.fullBack('Riverdale', 'Week 2'), 'If you don’t want this change, ask to withdraw on your sign-up page before you pay more for this child’s place and before Week 2 starts. Riverdale will give back everything you paid for it, any card fee included.');
    const win = read('components/admin/kit/club/events/CampMoneyWindows.tsx');
    assert.match(win, /footerStart=\{answer && promised\.length === 0 \?/);
    assert.match(win, /mayNone = \(off \|\| mayKeep\) && promised\.length === 0;/);
    assert.match(read('components/admin/kit/club/events/CampMoveWindow.tsx'), /tell \|\| !!must, owes\.promise && asked\)/);
    assert.match(read('components/admin/kit/club/events/CampMoveWindow.tsx'), /setPicked\(s\.id\); setAsked\(false\);/, 'the tick is about the session picked');
    assert.match(win, /asked\.includes\(l\.id\) && CAMP_LIVE\.includes\(l\.state\)/, 'a yes is for the children still in');
    const F = MW.refund, A = MW.ask;
    assert.equal(F.fullBackNo(['Maya', 'Leo']), 'To say no for anyone else, close this and use Refund to take Maya and Leo off first.');
    assert.equal(F.feeBackFor(['Maya']), 'The card fee the family paid for Maya goes back too.');
    assert.equal(A.bodyRest('Riverdale', [A.place('Leo', 'Week 1')], 'Maya and Leo keep their places'), 'For Leo in Week 1, Riverdale decides under its refund policy. It emails you its answer. Maya and Leo keep their places until then.');
    assert.match(A.fullBack('Riverdale', ['Maya to Week 2', 'Leo to Week 2']), /everything you paid for those places, any card fee included\.$/);
  });
  it('the database keeps each rule under its lock', () => {
    const sql = read('supabase/migrations/683_a_moved_child_can_pay_leave_or_have_it_all_back.sql');
    assert.match(sql, /perform club_camp_record_make\(p_org, v_r\.signup_id, p_terms\)/);
    assert.match(sql, /when t\.status <> 'void' then s\.again_cents else 0 end\) as back_owed/);
    assert.match(sql, /v_full := not p_asked and v_held > 0 and v_after > 0 and \(v_more or v_stands\)/);
    assert.equal(sql.split("detail = 'full_back'").length - 1, 2, 'a smaller refund, and a no');
    assert.match(sql, /drop function if exists public\.club_camp_move_child\(uuid, uuid, uuid, uuid\);/);
    assert.match(sql, /p_reason <> 'cancel' and \(p_off or coalesce\(p_amount, v_held\) = v_held\)/, 'everything at once takes the card fee with it');
    assert.equal(sql.split('perform club_camp_requests_settle(').length - 1, 3, 'a refund, Decline and Take off');
    const no = sql.slice(sql.indexOf('function public.club_camp_withdraw_close('));
    assert.ok(no.indexOf('club_camp_record_lock(') < no.indexOf('club_camp_full_back_lines('), 'a no waits for a move under way');
  });
  it('a child taken off never reads as not accepted', () => {
    assert.equal(familyStateWords({ state: 'declined', waitlistPosition: null, offerUntil: null, takenOff: true }), 'Taken off');
    assert.equal(familyStateWords({ state: 'declined', waitlistPosition: null, offerUntil: null }), 'Not accepted');
  });
});
