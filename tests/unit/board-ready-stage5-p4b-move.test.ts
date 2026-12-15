/**
 * Board Ready Stage 5 Part 4 Session 4B, Session 2 (mig 592): Move this event, the after-move request, Email me my link. The rules
 * the words and the code hold (build prompt BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md Session 2; /legal 4B M1, M2, M3, M5, M9,
 * S6, S7, S8, S9; /accounting 4B SHOULD 3). The database half is tests/sql/club-event-move-fixture.sql (13 checks on dev).
 *   1. the four move wordings (/legal M1), the limit in every place it must be said (M3), no attendee named;
 *   2. the Move window's own rules: the end time alone is not a move, a past day is refused, the notice's variants;
 *   3. every door that could change a paid event's day, start time or venue meets the one guard (M5, S8);
 *   4. after a move the family's page says the club refunds, and a no from before the move is behind it (M2);
 *   5. Email me my link answers the same whether or not the address matched (M9);
 *   6. a credit note after a move names the new day "(moved from …)" (SHOULD 3).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVE_WORDS as MV, EVENT_LINK_WORDS as LW } from '../../lib/club-event-move-words';
import { REFUND_WORDS as RW, WITHDRAW_WORDS as WD } from '../../lib/club-event-refund-words';
import { checkMove, movedTo, moveNotice, moveWhen } from '../../lib/club-event-move';
import type { ClubEvent } from '../../lib/club-events';

const read = (p: string) => readFileSync(p, 'utf8');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const NAMES = /Daniel|Kemi|Ngozi|Ada|Tobi|Priya|Maya/;
const C = 'Riverdale Minor Ball';
const E = 'Year-end banquet';
const Q = 'info@riverdaleball.ca';

const event = (over: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e', name: E, kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false, startTime: '18:00', endTime: '22:00',
  venueId: 'v1', location: 'Riverdale Legion Hall', locationAddress: null, shownTo: 'everyone', about: null, cancelledAt: null,
  signup: { on: true, spots: 80, closesOn: null, removedCount: null, removedAt: null },
  paid: { kind: 'adult_child', cents: null, adultCents: 4000, childCents: 1500, taxClass: 'taxable', holdDays: 7, howToPay: null },
  ...over,
} as ClubEvent);

describe('the move emails (/legal 4B M1, M3; tab 6)', () => {
  it('the paid wording ends with the limit, the clearing wording keeps /legal\'s order, the held one charges nothing', () => {
    // The refund side (a ticked move, or a payment that read the old "cancels or moves" line; mig 648, /legal M2).
    assert.equal(MV.email.paid(C, E, true), `If you can’t come on the new day or at the new place, open Your sign-up and choose Ask to withdraw. ${C} will refund what you paid. You can ask until ${E} starts.`);
    assert.match(MV.email.clearing(C, E, true), /^Your bank payment is still clearing\. Once it clears, open Your sign-up and choose Ask to withdraw if you can’t come/);
    assert.match(MV.email.clearing(C, E, true), /You can ask until Year-end banquet starts\.$/);
    // After an unticked move nothing says the club will refund (/legal M3).
    assert.equal(MV.email.paid(C, E, false), `If you can’t come on the new day or at the new place, open Your sign-up and choose Ask to withdraw. ${C} decides under its refund policy and emails you its answer. You can ask until ${E} starts.`);
    for (const line of [MV.email.paid(C, E, false), MV.email.clearing(C, E, false)]) assert.doesNotMatch(line, /will refund/);
    assert.equal(MV.email.held, 'If you can’t come, open Your sign-up and choose Can’t come anymore. Nothing is charged for it.');
  });
  it('a payment taken back never points at a door that is not there: it says whom to write to', () => {
    const line = MV.email.takenBack(C, 'bank_debit', Q);
    assert.match(line, /^Your bank took back your payment, so Riverdale Minor Ball decides what happens to your sign-up\./);
    assert.match(line, /write to info@riverdaleball\.ca\.$/);
    assert.doesNotMatch(line, /Ask to withdraw/);
    assert.match(MV.email.takenBack(C, 'card', null), /^Your card company took back[\s\S]*contact Riverdale Minor Ball\.$/); // ruling i (Stage 2): never "reply to this email"
  });
  it('the subject, heading and opening name the event and no attendee', () => {
    for (const s of [MV.email.subject(E), MV.email.heading(E), MV.email.opening(C, E), MV.email.now('Sat, Jul 3, 2027, 6:00 p.m.', 'Hall'), MV.email.stays]) {
      assert.doesNotMatch(s, NAMES);
    }
    assert.equal(MV.email.subject(E), 'Year-end banquet has moved');
  });
  it('the Move window says the limit before the press (/legal M3), the fee only when a family paid one', () => {
    assert.equal(MV.window.limit(E, true), 'Anyone who paid can ask to withdraw until Year-end banquet starts, and you refund what they paid, including the processing fee they paid. Stripe and FieldLogicHQ don’t return that fee to you, so refunding it comes out of your Stripe balance.');
    assert.doesNotMatch(MV.window.limit(E, false), /processing fee/);
    assert.equal(MV.window.told(33), 'Each of the 33 sign-ups gets one email with the new day, time and venue.');
  });
});

describe('the Move window\'s own rules', () => {
  const today = '2027-05-01';
  it('the end time alone is not a move (/legal S9): it edits in the event window', () => {
    const r = checkMove(event(), { endTime: '23:00' }, today);
    assert.equal(r.ok, false);
    assert.equal(!r.ok && r.error, MV.window.refuse.nothing);
  });
  it('a day already past is refused, under the day (/legal S6)', () => {
    const r = checkMove(event(), { startsOn: '2027-04-30' }, today);
    assert.equal(!r.ok && r.errors.startsOn, MV.window.refuse.day_past);
  });
  it('a new day, start or venue is a move', () => {
    assert.equal(checkMove(event(), { startsOn: '2027-07-03' }, today).ok, true);
    assert.equal(checkMove(event(), { startTime: '19:00' }, today).ok, true);
    assert.equal(checkMove(event(), { venueId: 'v2' }, today).ok, true);
    assert.equal(checkMove(event(), { severalDays: true, endsOn: '2027-06-27' }, today).ok, true);
  });
  it('the notice says what moved, then what was sent (tab 1\'s caption)', () => {
    const before = event();
    assert.equal(movedTo(before, event({ startsOn: '2027-07-03', endsOn: '2027-07-03' })), 'Moved to Sat, Jul 3.');
    assert.equal(movedTo(before, event({ startTime: '19:00' })), 'Moved to 7:00 p.m.');
    assert.equal(movedTo(before, event({ venueId: 'v2', location: 'Lions Hall' })), 'Moved to Lions Hall.');
    const moved = event({ startsOn: '2027-07-03', endsOn: '2027-07-03' });
    assert.deepEqual(moveNotice(before, moved, { sent: 33, failed: 0 }, false), { tone: 'good', text: 'Moved to Sat, Jul 3. All 33 sign-ups were emailed.' });
    assert.equal(moveNotice(before, moved, { sent: 1, failed: 0 }, false).text, 'Moved to Sat, Jul 3. 1 sign-up was emailed.');
    assert.deepEqual(moveNotice(before, moved, { sent: 31, failed: 2 }, false), { tone: 'bad', text: 'Moved to Sat, Jul 3. Sent to 31. 2 couldn’t be sent.' });
  });
  it('the email\'s day carries its start with a comma (tab 6)', () => {
    assert.equal(moveWhen(event()), 'Sat, Jun 26, 2027, 6:00 p.m.');
    assert.equal(moveWhen(event({ allDay: true, startTime: null, endTime: null })), 'Sat, Jun 26, 2027');
  });
});

describe('every door that could change a paid event\'s day, start time or venue meets the one guard (/legal 4B M5, S8)', () => {
  const mig = read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql');
  it('the trigger watches the day, several days, all day, the start, the venue and its copied words — and stamps the end time', () => {
    assert.match(mig, /before update of starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, location_address on public\.club_events/);
    assert.match(mig, /raise exception using errcode = 'ES051'/);
    assert.match(mig, /if new\.end_time is distinct from old\.end_time then new\.end_time_changed_at := now\(\); end if;/);
    // Only club_event_move() passes it, and it turns the pass off again in the same breath.
    assert.equal((mig.match(/set_config\('flhq\.club_event_move', 'on', true\)/g) ?? []).length, 1);
    assert.equal((mig.match(/set_config\('flhq\.club_event_move', 'off', true\)/g) ?? []).length, 1);
  });
  it('the event window\'s save words the refusal under the day, and its route has no other way round', () => {
    assert.match(code('lib/club-events-server.ts'), /if \(error\.code === 'ES051'\) return \{ startsOn: MV\.refuse\.window \};/);
    // The only TypeScript writers of club_events are these two files (the census, 2026-12-03).
    for (const f of ['lib/club-event-move-server.ts', 'lib/club-event-signup-server.ts', 'lib/club-event-refund-server.ts', 'lib/place-closures-server.ts', 'lib/place-closure-window-server.ts']) {
      assert.doesNotMatch(code(f), /from\('club_events'\)\s*\.update/, `${f} writes no event`);
    }
  });
  it('a Venue library rename or new address asks first, before anything is written', () => {
    const route = code('app/api/admin/org/venues/route.ts');
    const check = route.indexOf('pricedEventsAtVenue(orgId, id)');
    assert.ok(check > 0, 'the library asks');
    assert.ok(check < route.indexOf('carryWordsForward(orgId, id'), 'before the words are carried');
    assert.match(MV.refuse.venue(['Year-end banquet']), /^“Year-end banquet” is held here with sign-ups paid or held\. To change where it is held, use Move this event on that event\./);
  });
  it('the event window reads day, start and venue as plain values once anyone is paid or held; the end time stays', () => {
    const w = code('components/admin/kit/club/events/EventWindow.tsx');
    assert.match(w, /const locked = !creating && standing > 0 && !!saved;/); // Session 5: a cancelled event with money standing is locked too
    assert.match(w, /\{!locked && \(<>/);
    assert.match(w, /<TimeInput id="ev-end"/);
    assert.equal(MV.locked.notice(33), '33 sign-ups are paid or held. Changing the day, start time or venue emails each one.');
  });
  it('Move this event is a door beside Cancel only while anyone with a price stands, never on a cancelled event', () => {
    const p = code('components/admin/kit/club/events/EventPage.tsx');
    assert.match(p, /const standing = !e\.cancelledAt && data\?\.standing && data.standing.priced > 0 \? data\.standing : null;/);
    assert.ok(p.indexOf('{MV.door}</RecordAction>') < p.indexOf('{W.page.cancel}</RecordAction>'), 'Move comes before Cancel');
  });
});

describe('after a move (/legal 4B M2; ruling 2)', () => {
  it('the family\'s ask box says the club refunds, with its kept line in place of the policy, only when a move promised it (mig 648)', () => {
    const page = code('components/public/YourEventSignup.tsx');
    assert.match(page, /const promised = !!m\.money\?\.movePromisedAt;/);
    assert.match(page, /\{promised \? \(linePromisesMoveRefund\(p\.refundFixedLine\)\s*&& <p className=\{css\.policyText\}>\{keptFixedRefundLine\(p\.refundFixedLine, p\.clubName\)\}<\/p>/);
    assert.match(page, /promised \? WD\.mine\.moved\(p\.clubName, p\.eventName\)/);
    // A no from before the move is behind it: its line is not shown, and the person can be ticked again.
    assert.match(page, /!\(movedAt && request\.answeredAt < movedAt\)/);
    assert.match(code('lib/club-event-money-server.ts'), /r\.state === 'declined' && \(!moved \|\| \(!!r\.answered_at && r\.answered_at > moved\)\)/);
  });
  it('the database: the ask is the moved kind from the payment\'s move mark, and a no before the move doesn\'t close the door', () => {
    const mig = read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql');
    assert.match(mig, /if v_m\.moved_at is not null then v_kind := 'moved'; end if;/);
    assert.match(mig, /and \(v_m\.moved_at is null or q\.answered_at > v_m\.moved_at\)\)/);
    assert.match(mig, /update club_event_withdraw_requests q set kind = 'moved'\s+where q\.state = 'open' and q\.kind = 'ordinary'/);
  });
  it('the club\'s notice for an after-move request says it refunds, even once the event starts (/legal M3), naming no attendee', () => {
    const body = MV.notice.movedBody('Daniel Okafor', '1 person', 'Mon, May 10');
    assert.match(body, /You moved this event, so you refund what they paid\. The request stays here to answer after the event starts\.$/);
    assert.doesNotMatch(body.replace('Daniel Okafor', ''), NAMES);
    // a request asked BEFORE the move is converted by it, so the reminder never says it was asked after (/legal Session 2 re-check S1)
    assert.doesNotMatch(MV.notice.reminderBody('Daniel Okafor', 'Mon, May 10'), /after you moved/);
    assert.match(MV.notice.reminderBody('Daniel Okafor', 'Mon, May 10'), /You moved this event, so you refund what they paid\.$/);
  });
});

describe('Email me my link (ruling 6; /legal 4B M9)', () => {
  const route = code('app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts');
  it('throttled three ways and answers at one time whether or not anything was sent', () => {
    assert.match(route, /throttlePublicForm\(req\)/);
    assert.match(route, /throttlePublicFormRecipient\(email\)/);
    assert.match(route, /checkNoLoginRateLimit\('signup_link_email', req\)/);
    assert.match(route, /await holdUntilFloor\(started\);\s*return NextResponse\.json\(\{ ok: true \}\);/);
    assert.doesNotMatch(route, /NextResponse\.json\(\{[^}]*(signup|ref|token)/);
  });
  it('the same link, to the address on the sign-up only; a family taken off is never sent anything', () => {
    const s = code('lib/club-event-signup-server.ts');
    const fn = s.slice(s.indexOf('export async function sendEventLinks'), s.indexOf('Every email about one sign-up'));
    assert.match(fn, /\.neq\('state', 'taken_off'\)/);
    assert.match(fn, /eventSignupToken\(r\.id, r\.link_version\)/);
    assert.match(fn, /const to = rows\[0\]\.contact_email!/);
  });
  it('the words, as drawn (tab 5)', () => {
    assert.equal(LW.mail.subject(E), 'Your sign-up link · Year-end banquet');
    assert.equal(LW.mail.overHeading, 'This event is over');
    assert.match(LW.mail.over(E, C), /stopped working 30 days after the event\. The email Riverdale Minor Ball sent when you signed up is your copy\.$/);
    assert.equal(LW.sentNote(C), 'Nothing came? You may have signed up with a different email. Ask Riverdale Minor Ball and quote your reference if you have it.');
  });
});

describe('a credit note after a move (/accounting 4B SHOULD 3)', () => {
  it('names the day the event is now held, and the day paid for', () => {
    const line = RW.email.creditNote.appliesTo('RB-4821', E, RW.email.creditNote.eventDay('Sat, Jul 3, 2027', 'Sat, Jun 26, 2027'), 'Mon, Apr 12');
    assert.equal(line, 'Applies to: reference RB-4821, Year-end banquet, Sat, Jul 3, 2027 (moved from Sat, Jun 26, 2027), paid Mon, Apr 12.');
    assert.equal(RW.email.creditNote.eventDay('Sat, Jun 26', null), 'Sat, Jun 26');
  });
  it('the database writes the new day and the day paid for, only when a move changed it', () => {
    const mig = read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql');
    assert.match(mig, /if v_event_day <> v_m\.event_starts_on then v_moved_from := v_m\.event_starts_on; end if;/);
  });
});

describe('the Session 2 re-checks (/legal and /accounting, 2026-12-03)', () => {
  it('the Move window names where the fee comes from, only when a family paid one (/legal S4)', () => {
    assert.match(MV.window.limit(E, true), /Stripe and FieldLogicHQ don’t return that fee to you, so refunding it comes out of your Stripe balance\.$/);
    assert.doesNotMatch(MV.window.limit(E, false), /Stripe/);
  });
  it('the desk line and the answer window say the club refunds without saying it was asked after the move (/legal S1)', () => {
    assert.equal(WD.club.askedAfterMove('Mon, May 10'), 'Asked on Mon, May 10. You moved this event, so you refund what they paid.');
  });
  it('a payment taken back carries no "stays as it is" line above "the club decides" (/legal S3)', () => {
    assert.match(code('lib/club-event-move-server.ts'), /t\.kind === 'taken_back' \? \[\] : \[escapeHtml\(E\.stays\)\]/);
  });
  it('the Move window counts every sign-up the database tells, a $0.00 one with no payment record included (/legal S2)', () => {
    const fn = code('lib/club-event-signup-server.ts');
    const body = fn.slice(fn.indexOf('export async function readMoveStanding'), fn.indexOf('async function readMovedSince'));
    assert.match(body, /noRecord/);
    assert.match(body, /signups: coming\.size \+ noRecord/);
    // the lock and the Move door read the priced count (the database's rule), never the told count: an event whose only
    // sign-ups are $0.00 ones tells them but locks nothing and offers no door (club_event_move refuses it, no_one)
    assert.match(body, /priced,/);
    assert.match(code('components/admin/kit/club/events/EventPage.tsx'), /data\.standing\.priced > 0/);
  });
  it('a link that has stopped is a page with no form, naming who to ask (owner ruling 2026-12-03, /legal S1)', () => {
    const page = code('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx');
    const dead = page.slice(page.indexOf('if (!found || !found.mine.ok)'), page.indexOf('const { org, event, mine, box, form } = found;'));
    const ended = dead.slice(dead.indexOf('!signupLinkWorks'), dead.indexOf('SW.mine.noLongerTitle'));
    assert.match(ended, /LW\.endedTitle/);
    assert.doesNotMatch(ended.slice(0, ended.indexOf('</PublicPage>')), /EventEmailMyLinkForm/);
    assert.match(dead, /linkAgain && found && !signupLinkWorks\(found\.event, tournamentToday\(\)\)/);
    assert.equal(LW.endedTitle, 'This sign-up has ended');
    assert.equal(LW.endedBody(C), 'The link stops working 30 days after the event. The confirmation email Riverdale Minor Ball sent when you signed up is your copy.');
  });
  it('a yes carries the amount the window showed; a different amount now is refused, never sent (/accounting SHOULD A)', () => {
    const fn = code('lib/club-event-refund-server.ts');
    const a = fn.slice(fn.indexOf('export async function answerWithdraw'), fn.indexOf('async function tellAnswer'));
    assert.match(a, /body\.expectCents/);
    assert.ok(a.indexOf('club_event_withdraw_quote') > -1 && a.indexOf('club_event_withdraw_quote') < a.indexOf('club_event_withdraw_answer'), 'checked before the answer is given');
    assert.match(a, /WD\.club\.say\.figuresChanged/);
    assert.match(code('components/admin/kit/club/events/WhosComing.tsx'), /expectCents: amount/);
    assert.match(code('app/api/admin/events/[eventId]/withdraw/[requestId]/route.ts'), /expectCents: body\.expectCents/);
    assert.equal(WD.club.say.figuresChanged, 'The refund figures changed. Close this and open it again.');
  });
  it("the Venue library's carry skips only a cancelled event that still owes money, so Put it back shows the right place (review 2026-12-03)", () => {
    const v = code('lib/venue-library-server.ts');
    assert.match(v, /not\('cancelled_at', 'is', null\)/);
    assert.match(v, /club_event_priced_standing/);
    assert.match(v, /q\.not\('id', 'in'/);
    assert.match(code('lib/club-events-server.ts'), /readUpcomingEventsAtVenue[\s\S]{0,400}\.is\('cancelled_at', null\)/);
  });
  it('receipt version 1 reads the first move after the payment STOOD paid, and a held payment takes the new day at the move (/accounting MUST-FIX 1)', () => {
    assert.match(code('lib/club-event-receipt-server.ts'), /\.gt\('moved_at', m\.paid_at \?\? m\.created_at\)/);
    const mig = read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql');
    assert.match(mig, /update club_event_payments m set event_starts_on = p_starts_on, updated_at = now\(\)\s+where m\.event_id = v_e\.id and m\.state = 'held'/);
    assert.match(mig, /create trigger club_event_payments_paid_at/);
  });
});

describe('the review fixes (2026-12-03)', () => {
  it('moving a paid event earlier than its Sign up by day is said under the day, not a failed save', () => {
    const e = event({ signup: { on: true, spots: 80, closesOn: '2027-06-20', removedCount: null, removedAt: null } } as Partial<ClubEvent>);
    const r = checkMove(e, { startsOn: '2027-06-15', endsOn: '2027-06-15', severalDays: false }, '2027-06-01');
    assert.equal(r.ok, false);
    if (!r.ok) assert.ok(r.errors.startsOn, 'the first-day field carries the Sign up by words');
  });
  it('a start time that has already gone today is refused before anyone is emailed', () => {
    const e = event();
    const r = checkMove(e, { startsOn: '2027-06-01', endsOn: '2027-06-01', severalDays: false, startTime: '09:00' }, '2027-06-01', '15:30:00');
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.errors.startTime, MV.window.refuse.time_past);
    const later = checkMove(e, { startsOn: '2027-06-01', endsOn: '2027-06-01', severalDays: false, startTime: '18:00' }, '2027-06-01', '15:30:00');
    assert.equal(later.ok, true);
  });
  it('a reminder that did not go gives its stamp back, so the next daily run tries again', () => {
    const fn = code('lib/club-event-move-server.ts');
    const body = fn.slice(fn.indexOf('export async function remindMovedRequests'));
    assert.match(body, /reminded_at: null/);
    assert.ok((body.match(/giveBack\(d\.request_id\)/g) ?? []).length >= 4, 'gone, nobody to tell, notice threw, anything else');
  });
  it('a failed read after the move committed never says the event did not move', () => {
    assert.match(code('lib/club-event-move-server.ts'), /readClubEvent\(org\.id, event\.id\)\.catch\(\(\) => null\)/);
  });
  it('Moved from names the day the family signed up for, through every move since', () => {
    assert.match(code('lib/club-event-signup-server.ts'), /first\.from_starts_on !== last\.to_starts_on \? first\.from_starts_on : null/);
  });
  it('the Move door inside the event window saves what was typed first, then goes on (no edit dropped)', () => {
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /onClick=\{\(\) => void leave\(onMove\)\}/);
  });
  it('the window locks on the paid-or-held count (the database rule), not the told count', () => {
    assert.match(code('components/admin/kit/club/events/EventPage.tsx'), /standing=\{data\?\.standing\?\.priced \?\? 0\}/); // Session 5: counted for a cancelled event too
  });
  it('a moved request whose payment was taken back can be closed with a no, in the database and on the answer window', () => {
    const mig = read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql');
    assert.match(mig, /create or replace function public\.club_event_withdraw_answer/);
    assert.match(mig, /if v_q\.kind = 'moved' and not \(v_m\.state <> 'paid' or \(v_m\.reversed_at is not null and v_m\.received_again_at is null\)/);
    const w = code('components/admin/kit/club/events/WhosComing.tsx');
    assert.match(w, /const paymentGone = refundStanding\(m\) === 'taken_back'/);
    assert.match(w, /\{\(!moved \|\| paymentGone\) && <button/);
  });
  it('the paid-events help section is held with the paid-events switch, so no paid help shows while it is closed', () => {
    const held = read('lib/help-content/held.ts');
    assert.match(held, /paidEventsOpen\(\) \? \[\] : \['club-events-paid'\]/);
    assert.match(read('lib/help-content/org.tsx'), /id: 'club-events-paid',/);
  });
  it('an undone Mark received forgets the move, so the family that pays again pays knowing the day (mig 592 trigger)', () => {
    assert.match(read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql'), /elsif new\.state = 'held' then\s+new\.paid_at := null;\s+new\.moved_at := null;/);
  });
});
