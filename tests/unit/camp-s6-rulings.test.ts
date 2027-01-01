/**
 * CAMPS SESSION 6, STEP 1 (Board Ready Stage 7): the owner rulings of 2026-12-23. This morning's "Finished camps" (/legal O-1), the
 * guardian's phone cleared with the answers of a sign-up kept for money owed back (/legal O-2, mig 677), and one reminder a camp a
 * day even when two people press together (mig 677).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { CAMP_MONEY_WORDS } from '../../lib/club-camp-money-words.ts';

const { campRefundMixed, finishedCampsCount, finishedCampsToSettle } = await import('../../lib/club-camp-money.ts');
const { MORNING_REGISTRATION_DOORS } = await import('../../lib/club-morning-doors.ts');
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('/legal O-1: Finished camps', () => {
  const over = { id: 'over', ends_on: '2027-07-09', cancelled_at: null }, on = { id: 'on', ends_on: '2027-07-10', cancelled_at: null };
  const off = { id: 'off', ends_on: '2027-08-20', cancelled_at: '2027-06-01T12:00:00Z' };
  it('counts only camps that are over: the last day has passed, or the camp was cancelled', () => {
    assert.deepEqual(finishedCampsToSettle([over, over, on, null], [on, off], [], '2027-07-10'), { refunds: 2, asks: 1, giveBacks: 0, eventId: null });
  });
  it('names the camp when it is one, and nothing when nothing waits', () => {
    assert.deepEqual(finishedCampsToSettle([over], [over, on], [], '2027-07-10'), { refunds: 1, asks: 1, giveBacks: 0, eventId: 'over' });
    assert.deepEqual(finishedCampsToSettle([on, undefined], [], [], '2027-07-10'), { refunds: 0, asks: 0, giveBacks: 0, eventId: null });
  });
  it('counts the sign-ups with money to give back and no refund started, on camps that are over (owner 2026-12-24)', () => {
    const s = finishedCampsToSettle([], [], [{ ...over, signups: 2 }, { ...on, signups: 5 }], '2027-07-10');
    assert.deepEqual(s, { refunds: 0, asks: 0, giveBacks: 2, eventId: 'over' });
    assert.equal(finishedCampsCount(s), 2);
    assert.equal(finishedCampsToSettle([], [], [{ ...over, signups: 1 }, { ...off, signups: 1 }], '2027-07-10').eventId, null);
  });
  it('the words and the door', () => {
    const d = MORNING_REGISTRATION_DOORS.finishedCamps;
    assert.equal(d.sub({ refunds: 1, asks: 0, giveBacks: 0 }), '1 refund to send');
    assert.equal(d.sub({ refunds: 2, asks: 1, giveBacks: 1 }), '2 refunds to send, 1 sign-up with money to give back, 1 request to withdraw to answer');
    assert.equal(d.href('/c/admin', 'x'), '/c/admin/events/sign-ups?camp=x');
    assert.equal(d.href('/c/admin', null), '/c/admin/events/sign-ups');
    assert.match(read('components/admin/kit/club/events/CampSignupsScreen.tsx'), /campParam = search\.get\('camp'\)/);
  });
  it('a refund on its way online is not the club\'s to do', () => {
    const src = read('lib/club-camp-money-club-server.ts');
    const fn = src.slice(src.indexOf('export async function countFinishedCampsToSettle'));
    assert.match(fn.slice(0, fn.indexOf('\n}\n')), /\.eq\('status', 'by_hand'\)/);
  });
});

describe('mig 678: money to give back (owner 2026-12-24)', () => {
  const mig = read('supabase/migrations/678_money_to_give_back_keeps_a_camp_sign_up.sql');
  it('is the app\'s own rule: over the price for a child still in, everything for one who left, nothing on a closed line', () => {
    assert.match(mig, /case when m\.state in \('accepted', 'offered'\) then m\.held_cents - m\.price_cents else m\.held_cents end/);
    assert.match(mig, /l\.closed_at is null and b\.cents > 0/);
    assert.match(read('lib/club-camp-money.ts'), /campStillIn = \(state: CampChildState\): boolean => state === 'accepted' \|\| state === 'offered'/);
  });
  it('keeps the sign-up from the clean-up, beside what already did', () => {
    const fn = mig.slice(mig.indexOf('function public.club_camp_owes_back('));
    assert.match(fn, /'pending', 'waiting', 'by_hand'/);
    assert.match(fn, /w\.state = 'open'/);
    assert.match(fn, /lateral club_camp_give_back\(s\.event_id, s\.id\)/);
  });
  it('Sign-ups points to it, a free session included, and Refund starts on the difference for a child still in', () => {
    assert.match(read('components/admin/kit/club/events/CampSignupsScreen.tsx'), /key: 'back', head: MW\.list\.giveBackHead/);
    // What counts is never less than what is held (only a cancel's refund leaves it), so a free session with money held still shows.
    assert.match(read('lib/club-camp-money-club-server.ts'), /m\.priceCents <= 0 && counted <= 0 && !asks && !toSend/);
    assert.match(read('components/admin/kit/club/events/CampMoneyWindows.tsx'), /howPicked \?\? \(over > 0 \? 'over' : 'all'\)/);
  });
});

describe('Nothing back, for money still held for a child who left (owner 2026-12-24)', () => {
  const win = read('components/admin/kit/club/events/CampMoneyWindows.tsx'), server = read('lib/club-camp-refund-server.ts');
  it('is offered only when every child chosen has left and there is money to give back', () => {
    assert.match(win, /left = !answer && chosen\.length > 0 && chosen\.every\(l => isCampEnded\(l\.state\) && l\.giveBackCents > 0\)/);
    assert.match(win, /mayKeep = left && m\.clearingCents === 0/);
    assert.match(win, /mayNone = \(off \|\| mayKeep\) && promised\.length === 0;[\s\S]*\{mayNone && <Choice name="camp-refund" checked=\{kind === 'none'\}/);
  });
  it('the server asks the same, before it closes the lines, and never beside an amount, a take-off or a request', () => {
    assert.match(server, /\(keep && \(off \|\| cents !== 0 \|\| !!body\.request\)\)/);
    const check = server.indexOf('!isCampEnded(b.state) || b.giveBackCents <= 0');
    assert.ok(check > 0 && check < server.indexOf("rpc('club_camp_keep'"));
    const mig = read('supabase/migrations/678_money_to_give_back_keeps_a_camp_sign_up.sql'), fn = mig.slice(mig.indexOf('function public.club_camp_keep('));
    assert.ok(fn.indexOf('club_camp_record_lock(p_record)') < fn.indexOf('club_camp_give_back('), 'checked again under the lock (/review)');
    assert.match(fn, /v_held is distinct from p_held or v_clearing > 0/);
  });
  it('the family is told, in words that don\'t say a child was just taken off', () => {
    assert.match(server, /heading: E\.keptHeading, body: E\.keptFor\(org\.name, held,/);
  });
  it('several sessions with less to give back than they hold: one at a time, or everything (/review)', () => {
    const l = (giveBackCents: number, heldCents: number) => ({ giveBackCents, heldCents });
    assert.equal(campRefundMixed([l(5000, 25000)]), false);
    assert.equal(campRefundMixed([l(5000, 25000), l(1000, 10000)]), true);
    assert.equal(campRefundMixed([l(8000, 8000), l(0, 20000)]), true);
    assert.equal(campRefundMixed([l(8000, 8000), l(9000, 9000)]), false);
    assert.equal(campRefundMixed([l(0, 20000), l(0, 20000)]), false);
    assert.match(server, /!keep && cents < held && campRefundMixed\(back\)/);
  });
});

describe('mig 677', () => {
  const mig = read('supabase/migrations/677_a_kept_camp_sign_up_loses_its_phone_and_a_reminder_goes_once.sql');
  it('/legal O-2: the phone goes with the answers, and the table lets it', () => {
    assert.match(mig, /set guardian_phone = null, guardian_phone_cleared_at = now\(\)/);
    assert.match(mig, /check \(added_by_club or guardian_phone is not null or guardian_phone_cleared_at is not null\)/);
  });
  it('a declined child\'s line stays while the sign-up is owed money back, so Mark refunded can be reached', () => {
    assert.match(mig, /state = 'declined' and \(ended_at at time zone 'America\/Toronto'\)::date \+ 30 <= v_today\n\s+and not club_camp_owes_back\(signup_id\);/);
    assert.match(mig, /perform club_camp_child_clear_if_out\(k\.child_id\);/);
  });
  it('a child put back in line after an unsent refund keeps its line too, and what went with a declined line still goes (/review)', () => {
    assert.match(mig, /state in \('waitlist', 'lapsed'\) and not club_camp_owes_back\(signup_id\);/);
    assert.match(mig, /delete from club_camp_here h using club_camp_child_sessions x/);
    assert.match(mig, /delete from club_camp_health_openings h/);
  });
  it('a take-off or cancel refund closes the request to withdraw it settles', () => {
    assert.match(mig, /elsif p_off or p_reason = 'cancel' then[\s\S]{0,420}line_ids <@ p_lines;/);
  });
  it('a declined child whose answers were cleared is not called withdrawn, to the club or the family', () => {
    assert.match(read('lib/club-camp-signup-server.ts'), /withdrawn: !!c\.answers_cleared_at && !rows\.some\(r => r\.child_id === c\.id && r\.state === 'declined'\)/);
    assert.match(read('lib/club-camp-signup.ts'), /answersCleared: 'Their answers are removed\.'/);
  });
  it('the reminder claims the day before it sends, and gives it back when it reached nobody', () => {
    const src = read('lib/club-camp-reminder-server.ts');
    const send = src.slice(src.indexOf('export async function sendCampRestReminder'));
    assert.ok(send.indexOf('claimReminderDay(') > 0 && send.indexOf('claimReminderDay(') < send.indexOf('sendCampBatch('));
    assert.match(send, /if \(sent === 0\) await releaseReminderDay/);
    assert.match(src, /rest_reminded_on\.is\.null,rest_reminded_on\.lt\.\$\{today\}/);
  });
});

describe('before camps open: three gaps the policy wording check found (Session 6, 2026-12-31)', () => {
  it('a cancelled camp whose sign-ups are already cleaned up still sends a family its receipts', () => {
    const src = read('lib/club-camp-receipt-server.ts');
    const fn = src.slice(src.indexOf('export async function sendCampLinks('), src.indexOf('async function backReceiptsLink('));
    assert.match(fn, /const linksWork = signupLinkWorks\(event, today\);/);
    // No early stop after the sign-ups' own links: the paid records whose sign-up is gone come next, and only those while links work.
    assert.doesNotMatch(fn, /sendCampLinkAgain\(org, event, s\.id as string\);\s*return;/);
    assert.match(fn, /if \(linksWork\) paid = paid\.is\('signup_id', null\);/);
    assert.ok(fn.indexOf('sendCampLinkAgain(') < fn.indexOf(".is('signup_id', null)"));
  });
  it('a camp’s page offers "Email me my link" by the camp’s own box, and a cancelled one only once someone paid', () => {
    const view = read('components/public/ClubEventPageView.tsx');
    assert.match(view, /const linkDoor = camp \? state === 'cancelled' \|\| \(!!campBox && campBox\.kind !== 'none'\) : box\.kind !== 'none';/);
    assert.match(view, /\{linkApiUrl && linkDoor && <EventEmailMyLinkForm/);
    assert.match(read('app/[orgSlug]/events/[eventSlug]/page.tsx'),
      /event\.camp \? campsOpen\(\) && \(state !== 'cancelled' \|\| await campHasReceipts\(org\.id, event\.id\)\) : paidEventsOpen\(\)/);
  });
  it('a lost card dispute on a camp is told in the camp’s words: an amount and a day, never a person', () => {
    const body = CAMP_MONEY_WORDS.notice.disputeLost('$250.00', 'Jul 4');
    assert.match(body, /\$250\.00 on Jul 4/);
    assert.match(body, /Don’t refund this payment/);
    // /review 2027-01-01: owed again with no date test (mig 683 `runs`), and a waiting refund is voided with the loss (mig 668).
    assert.match(body, /even if the session is over, unless you cancelled it/);
    assert.match(body, /a refund still waiting on it won’t go/);
    assert.doesNotMatch(body, /receipt|Who’s coming|event/i);
    assert.match(read('lib/online-payment-landing.ts'),
      /body: camp \? CAMP_MONEY_WORDS\.notice\.disputeLost\(lostAmount, lostDay\) : lossWords\(lostAmount, lostDay, f\.contact, f\.ref\)/);
  });
});
