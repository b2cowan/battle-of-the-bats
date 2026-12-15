/**
 * Board Ready Stage 5 Part 4 Session 5 (mig 594): the small gaps closed before paid events open.
 * (Build prompt BOARD_READY_STAGE5_P4_S5_BUILD_PROMPT.md section A; the database half is tests/sql/club-event-s5-gaps-fixture.sql.)
 *   1. a page already open at a Move: the check step carries the day it showed, the press sends it back, the server and the database
 *      both compare it, and the family is shown the new day and asked again;
 *   2. a hold already running never outlasts the event's new start;
 *   3. the club's answer carries the amount it read and the database checks it under its locks;
 *   4. a cancelled event that still has money standing is locked in the event window, with no Move door.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { eventWhenStamp } from '../../lib/club-events';
import { PAID_WORDS as PW } from '../../lib/club-event-paid-words';
import { MOVE_WORDS as MV } from '../../lib/club-event-move-words';
import { readCode, readSource } from './_source-code';

const read = readSource;
const code = readCode;
const MIG = read('supabase/migrations/594_a_paid_event_gaps_closed.sql');

const when = (over: Partial<Parameters<typeof eventWhenStamp>[0]> = {}) => ({
  startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false, startTime: '18:00', venueId: 'v1', ...over,
});

describe('a page already open at a Move (gap 1)', () => {
  it('the stamp is the day, last day, all-day flag, start and venue, in the order the database builds it', () => {
    assert.equal(eventWhenStamp(when()), '2027-06-26|2027-06-26|false|18:00|v1');
    assert.equal(eventWhenStamp(when({ allDay: true, startTime: '18:00' })), '2027-06-26|2027-06-26|true||v1', 'all day names no start');
    assert.equal(eventWhenStamp(when({ venueId: null })), '2027-06-26|2027-06-26|false|18:00|');
  });
  it('a different day, start or venue is a different stamp; the end time alone is not in it', () => {
    const base = eventWhenStamp(when());
    for (const over of [{ startsOn: '2027-06-27' }, { endsOn: '2027-06-27' }, { startTime: '19:00' }, { venueId: 'v2' }, { allDay: true }]) {
      assert.notEqual(eventWhenStamp(when(over)), base, JSON.stringify(over));
    }
  });
  it('the database builds the same text from the same fields, and compares it inside the event lock (ES016)', () => {
    assert.match(MIG, /concat_ws\('\|', e\.starts_on::text, coalesce\(e\.ends_on, e\.starts_on\)::text, e\.all_day::text,/);
    assert.match(MIG, /case when e\.all_day then '' else coalesce\(to_char\(e\.start_time, 'HH24:MI'\), ''\) end/);
    const place = MIG.slice(MIG.indexOf('create or replace function public.club_event_signup_place'));
    assert.ok(place.indexOf('for update') < place.indexOf("p_paid->>'expectWhen'"), 'compared after the row is locked');
    assert.match(place, /p_paid \? 'expectWhen' and p_paid->>'expectWhen' is distinct from club_event_when_stamp\(v_event\)/);
    assert.match(place, /errcode = 'ES016', message = 'club_event_moved'/);
    assert.ok(place.indexOf("'ES016'") < place.indexOf('insert into club_form_submissions'), 'nothing is written before the refusal');
  });
  it('the server compares the stamp before any price, then again from the lock\'s answer, and shows the new day', () => {
    const s = code('lib/club-event-signup-server.ts');
    assert.match(s, /typeof body\.expectWhen === 'string' && body\.expectWhen !== check\.whenStamp\) return \{ ok: false, status: 409, error: 'event_moved', check \}/);
    assert.ok(s.indexOf("error: 'event_moved', check }") < s.indexOf('const priceMoved'), 'the move is said before a price');
    assert.match(s, /\.\.\.\(typeof body\.expectWhen === 'string' \? \{ expectWhen: body\.expectWhen \} : \{\}\)/);
    assert.match(s, /if \(error\.code === 'ES016'\) return \{ ok: false, status: 409, error: 'event_moved', check: now \}/);
    assert.match(s, /whenStamp: eventWhenStamp\(event\)/);
  });
  it('the form sends the stamp it was shown on the hold step, and says the new day when the club moved the event', () => {
    const f = code('components/public/ClubEventSignupForm.tsx');
    assert.match(f, /expectTax: check\.taxCents, expectWhen: check\.whenStamp/);
    assert.match(f, /data\.error === 'event_moved'/);
    assert.match(f, /p\.onWhen\?\.\(fresh\.when\); setCheckNote\(PW\.checkStep\.eventMoved\(fresh\.when, fresh\.where\)\)/);
    const screen = code('components/public/ClubEventSignupScreen.tsx');
    assert.match(screen, /\{movedTo \?\? p\.whenLine\}/);
    assert.match(screen, /onWhen=\{setMovedTo\}/);
  });
  it('the words name the new day, say nothing was held or charged, and name no one', () => {
    const line = PW.checkStep.eventMoved('Sat, Jul 3, 2027, 6:00 p.m.', 'Riverdale Legion Hall');
    assert.match(line, /^The club moved this event to Sat, Jul 3, 2027, 6:00 p\.m\., Riverdale Legion Hall while you were signing up\./);
    assert.match(line, /Nothing has been held or charged\./);
    assert.doesNotMatch(PW.checkStep.eventMoved('Sat, Jul 3, 2027', ''), /, while|,  /);
    // /legal 2026-12-03: a move can be the place alone, so the closing clause says "details", never "time".
    assert.match(line, /go on if the new details work for you\.$/);
    assert.doesNotMatch(line, /new time/);
  });
});

const MOVE_FN = MIG.slice(MIG.indexOf('create or replace function public.club_event_move'), MIG.indexOf('create or replace function public.club_event_withdraw_answer'));

describe('a hold already running at a Move (gap 2)', () => {
  it('the move ends a by-hand hold that would outlast the new close, never before now, and never moves a later one', () => {
    assert.match(MOVE_FN, /select \* into v_new from club_events e where e\.id = v_e\.id;/);
    assert.match(MOVE_FN, /set held_until = greatest\(least\(m\.held_until, club_event_signups_close_at\(v_new\)\), now\(\)\)/);
    // An already-expired hold (not yet swept) is left to the sweep: its end is not moved forward to now.
    assert.match(MOVE_FN, /m\.state = 'held' and m\.rail is null and m\.held_until > now\(\) and m\.held_until > club_event_signups_close_at\(v_new\)/);
    assert.ok(MOVE_FN.indexOf('select * into v_new') > MOVE_FN.indexOf("set_config('flhq.club_event_move', 'off'"), 'worked on the event as it is after the move');
  });
  it('a card or bank hold keeps its own 36 minutes (/accounting 2026-12-03 SHOULD 1): the clamp is for by-hand holds only', () => {
    const clamp = MOVE_FN.slice(MOVE_FN.indexOf('select coalesce(array_agg(m.id)'), MOVE_FN.indexOf('-- /legal M2: the money paid'));
    assert.match(clamp, /m\.rail is null/);
    assert.doesNotMatch(clamp, /rail is not null/);
  });
  it('the move says which holds it cut, and the family\'s email says so instead of "stays as it is"', () => {
    assert.match(MOVE_FN, /'cutTo', case when m\.id = any\(v_cut\) then m\.held_until end/);
    const s = code('lib/club-event-move-server.ts');
    assert.match(s, /const cut = t\.kind === 'held' && t\.cutTo && !isManualHold\(t\.cutTo\) \? dayAndClockWords\(t\.cutTo\) : null;/);
    assert.match(s, /cut \? \[escapeHtml\(E\.heldShorter\(cut, after\.name\)\)\] : t\.kind === 'taken_back' \? \[\] : \[escapeHtml\(E\.stays\)\]/);
    assert.equal(MV.email.heldShorter('Sat, Jun 26, 6:00 p.m.', 'Year-end banquet'), 'Your spots are now held until Sat, Jun 26, 6:00 p.m., when sign-ups for Year-end banquet close.');
    assert.doesNotMatch(MV.email.heldShorter('x', 'y'), /Kemi|stays/);
  });
});

describe('a family still on Stripe\'s page at a Move (gap 3, owner 2026-12-03)', () => {
  it('the move marks a held card or bank record moved, like a paid one, and a by-hand hold is left alone', () => {
    assert.match(MOVE_FN, /set moved_at = now\(\), updated_at = now\(\)\s+where m\.event_id = v_e\.id and \(m\.state in \('paid', 'clearing'\) or \(m\.state = 'held' and m\.rail is not null\)\)/);
  });
  it('that statement never sets state: the paid_at trigger fires on `update of state` and would clear moved_at', () => {
    const stmt = MOVE_FN.slice(MOVE_FN.indexOf('update club_event_payments m set moved_at'), MOVE_FN.indexOf('update club_event_payments m set event_starts_on'));
    assert.doesNotMatch(stmt.split('where')[0], /\bstate\s*=/);
    assert.match(read('supabase/migrations/592_a_paid_event_moves_through_one_door.sql'), /before insert or update of state on public\.club_event_payments/);
  });
  it('every held record still takes the new day, so the receipt and notes print the day the event is on', () => {
    assert.match(MOVE_FN, /set event_starts_on = p_starts_on, updated_at = now\(\)\s+where m\.event_id = v_e\.id and m\.state = 'held'/);
  });
  it('a Move and a payment are stamped with the clock under the event lock, not the transaction start (/review concurrency)', () => {
    assert.match(MIG, /insert into club_event_moves\(org_id, event_id, moved_at, moved_by, moved_by_name,/);
    assert.match(MOVE_FN, /values \(p_org, v_e\.id, clock_timestamp\(\), p_actor, v_name,/);
    const trig = MIG.slice(MIG.indexOf('create or replace function public.club_event_payments_paid_at'), MIG.indexOf('create or replace function public.club_event_signup_place'));
    assert.match(trig, /if new\.paid_at is null then new\.paid_at := clock_timestamp\(\); end if;/);
    assert.match(trig, /new\.moved_at := null;/, 'still clears the mark on a record set back to held, as 592 did');
    assert.match(trig, /revoke all on function public\.club_event_payments_paid_at\(\) from public, anon, authenticated;/);
  });
  it('the move email still leaves that family out (it is told by its copy instead)', () => {
    assert.match(MOVE_FN, /and not \(m\.rail is not null and m\.state = 'held'\)/);
  });
  it('the copy email says it only when a move came between the hold and the payment, never from moved_at at send time', () => {
    const s = code('lib/club-event-card-server.ts');
    assert.match(s, /\.eq\('event_id', m\.event_id\)\.gt\('moved_at', m\.created_at\)\.lte\('moved_at', m\.paid_at\)\.order\('moved_at'\)\.limit\(1\)/);
    // The record's own moved_at only skips the lookup (never marked: nothing to look up); the moves between hold and payment decide.
    assert.match(s, /if \(!m\.event_id \|\| !m\.paid_at \|\| !m\.moved_at\) return null;/);
    assert.match(s, /const was = await movedWhilePaying\(m\);/);
    assert.match(s, /\.\.\.\(was \? \[warmEmailParagraph\(escapeHtml\(E\.moved\(m\.seller_name, event\.name, was, `\$\{moveWhen\(event\)\}, at \$\{event\.location\}`, clearing, !!m\.move_promised_at\)\)\)\] : \[\]\)/);
    assert.doesNotMatch(s.slice(s.indexOf('async function movedWhilePaying'), s.indexOf('export async function sendEventCopyOnce')), /\bmoved_at\b\s*(is|=)\s*not null/);
  });
  it('the words: what it was, what it is now, how to withdraw, who refunds, the limit; no name, no link, no offer', () => {
    const paid = PW.online.paidEmail.moved('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26, 2027, 6:00 p.m., at Legion Hall', 'Sat, Jul 3, 2027, 6:00 p.m., at Riverdale Park', false, true);
    assert.equal(paid, 'Before you paid, Riverdale Minor Ball moved Year-end banquet. It was Sat, Jun 26, 2027, 6:00 p.m., at Legion Hall. It is now Sat, Jul 3, 2027, 6:00 p.m., at Riverdale Park. If that doesn’t work for you, open Your sign-up and choose Ask to withdraw. Riverdale Minor Ball will refund what you paid. You can ask until Year-end banquet starts.');
    const bank = PW.online.paidEmail.moved('Riverdale Minor Ball', 'Year-end banquet', 'a', 'b', true, true);
    // After an unticked move (mig 648, /legal M3) the copy says the club decides, never that it will refund.
    assert.doesNotMatch(PW.online.paidEmail.moved('Riverdale Minor Ball', 'Year-end banquet', 'a', 'b', false, false), /will refund/);
    assert.match(bank, /open Your sign-up once your payment clears and choose Ask to withdraw\./);
    for (const line of [paid, bank]) assert.doesNotMatch(line, /http|sign up again|Kemi|receipt/i);
  });
  it('the Move window counts the families paying now, says so, and counts their fee in its fee sentence', () => {
    // Whether they are refunded is the move's tick (mig 648), so the count line says only that they can ask.
    assert.equal(MV.window.paying(1), '1 sign-up is paying now. If it pays, it can ask to withdraw too.');
    assert.equal(MV.window.paying(3), '3 sign-ups are paying now. If they pay, they can ask to withdraw too.');
    const s = code('lib/club-event-signup-server.ts');
    assert.match(s, /familyFee: rows\.some\(r => r\.signup_id && comingIds\.has\(r\.signup_id\) && r\.rail && r\.fee_payer === 'family'\)/);
    assert.match(s, /payingNow: paying\.size/);
    const w = code('components/admin/kit/club/events/MoveEventWindow.tsx');
    assert.match(w, /standing\.payingNow > 0 && MV\.window\.paying\(standing\.payingNow\)/);
    // Mig 648: the fee sentence is the ticked side's (whether anyone is refunded is the club's choice).
    assert.match(w, /\{families && <p className=\{ck\.hint\}>\{refundAll \? MV\.window\.limit\(e\.name, standing\.familyFee\) : MV\.window\.yourPolicy\}<\/p>\}/);
    // Part 4: with teams on it, the told line counts family sign-ups only (the teams have their own line).
    assert.match(w, /standing\.signups > 0 && <>\{standing\.teams > 0 \? MV\.window\.toldFamilies\(standing\.signups\) : MV\.window\.told\(standing\.signups\)\}/);
  });
});

describe('the answer\'s amount check (gap 4)', () => {
  it('the answer function takes the amount, drops the six-argument form, and checks it under the locks', () => {
    assert.match(MIG, /drop function if exists public\.club_event_withdraw_answer\(uuid, uuid, boolean, boolean, uuid, text\);/);
    assert.match(MIG, /p_actor uuid, p_actor_name text, p_expect integer default null\)/);
    const ans = MIG.slice(MIG.indexOf('create or replace function public.club_event_withdraw_answer'));
    assert.ok(ans.indexOf('for update') < ans.indexOf('p_expect is not null'), 'checked after the locks');
    assert.match(ans, /v_quote\.tickets \+ v_quote\.fee is distinct from p_expect/);
    assert.match(ans, /errcode = 'ES053', message = 'club_event_figures_changed'/);
    assert.ok(ans.indexOf("'ES053'") < ans.indexOf('club_event_refund_take_off'), 'before anything is opened, for part or everyone');
  });
  it('a yes with an expected amount refunds the figure it checked, never one worked a second time (/accounting 2026-12-03 SHOULD 3)', () => {
    const ans = MIG.slice(MIG.indexOf('create or replace function public.club_event_withdraw_answer'));
    assert.equal((ans.match(/from club_event_withdraw_quote\(/g) ?? []).length, 2, 'two call sites, the second only when nothing was expected');
    assert.match(ans, /if p_expect is null then\s+select \* into v_quote from club_event_withdraw_quote\(v_q\.id, coalesce\(p_fee, false\)\);\s+end if;/);
  });
  it('the route sends the amount the window showed and says "the figures changed" for ES053', () => {
    const r = code('lib/club-event-refund-server.ts');
    assert.match(r, /\.\.\.\(yes \? \{ p_expect: body\.expectCents as number \} : \{\}\)/);
    assert.match(r, /case 'ES053': return \{ ok: false, status: 409, error: WD\.club\.say\.figuresChanged \};/);
  });
});

describe('a cancelled event that still has money standing (gap 5a)', () => {
  it('the window is locked for it, with a plain notice and no Move door', () => {
    const w = code('components/admin/kit/club/events/EventWindow.tsx');
    assert.match(w, /onMove && !saved\.cancelledAt \? /);
    assert.match(w, /saved\.cancelledAt \? MV\.locked\.cancelledNotice\(standing\) : MV\.locked\.notice\(standing\)/);
    const p = code('components/admin/kit/club/events/EventPage.tsx');
    assert.match(p, /standing=\{data\?\.standing\?\.priced \?\? 0\}/);
    assert.match(p, /const standing = !e\.cancelledAt && data\?\.standing/, 'the Move door still never shows on a cancelled event');
    // The page can only count a cancelled event's sign-ups if the route reads them for one (the notice was unreachable while it did not).
    const r = code('app/api/admin/events/[eventId]/route.ts');
    // Part 4: a staff-only event that takes team lists is counted too (its teams hear a move).
    assert.match(r, /paidEventsOpen\(\) && \(event\.shownTo === 'everyone' \|\| teamsSignUp\(event\.signup\)\) \? readMoveStanding\(event\.id\)/);
    assert.doesNotMatch(r, /cancelledAt \? readMoveStanding/);
  });
  it('the words say why and name no one', () => {
    assert.equal(MV.locked.cancelledNotice(1), 'This event is cancelled and 1 sign-up is still paid or held, so its day, start time and venue can’t change. They can change again once it is refunded or taken off.');
    assert.match(MV.locked.cancelledNotice(3), /^This event is cancelled and 3 sign-ups are still paid or held/);
    assert.match(MV.locked.cancelledNotice(3), /They can change again once they are refunded or taken off\.$/);
  });
});
