/**
 * A CAMP SIGN-UP'S RULES (Board Ready Stage 7 Session 3; lib/club-camp-signup.ts, lib/club-camp-link.ts; asks C5 to C9, C11,
 * C16, C22). The pure rules the family's form, Your sign-up and the club's Sign-ups share; the database (mig 666) proves the
 * same again inside the camp's row lock.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  CAMP_HOLDING, CAMP_SIGNUP_WORDS as W, GUARDIAN_LINE, GUARDIAN_LINE_VERSION, bornFits, bornWords, checkCampSignup,
  familyStateWords, joinsWaitlist, offerLastDay, phoneOk, viewOfState, yearsThisYear,
} from '../../lib/club-camp-signup.ts';
import { readCampSignupToken, signCampSignupToken } from '../../lib/club-camp-link.ts';
import { readEventSignupToken, signEventSignupToken } from '../../lib/club-event-signup-link.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const settings = { bornFrom: 2015, bornTo: 2019 };
const S1 = '8dd1cb08-d316-4e6a-bef4-86aa84f33099';
const S2 = '71bfbe61-ae82-4e0d-a830-3f02e9275af9';
const good = {
  children: [{ firstName: 'Maya', lastName: 'Grant', birthYear: '2017', sessions: [S1, S2] }],
  contact: { name: 'Sam Grant', email: 'Sam@Example.com', phone: '416-555-0100' },
  guardian: true,
};

describe('the fixed guardian line (C7)', () => {
  it('is pinned with its version: changing the sentence is a NEW version', () => {
    assert.equal(GUARDIAN_LINE, 'I am the parent or legal guardian of each child on this sign-up, or have their authority.');
    assert.equal(GUARDIAN_LINE_VERSION, '2026-12-17');
    assert.doesNotMatch(GUARDIAN_LINE, /waiver|legally binding/i);
  });
  it('the server stores the words and version it showed', () => {
    assert.match(read('lib/club-camp-signup-place.ts'), /p_guardian: \{ words: GUARDIAN_LINE, version: GUARDIAN_LINE_VERSION \}/);
  });
});

describe('a family\'s press, proved (C5, C6)', () => {
  it('a good sign-up passes, the email lower-cased', () => {
    const r = checkCampSignup(good, { settings, sessionIds: [S1, S2] });
    assert.equal(r.ok, true);
    if (r.ok) { assert.equal(r.contact.email, 'sam@example.com'); assert.equal(r.children[0].birthYear, 2017); }
  });
  it('a year outside the born years is refused online, and allowed by the club\'s hand', () => {
    const late = { ...good, children: [{ ...good.children[0], birthYear: '2020' }] };
    const r = checkCampSignup(late, { settings, sessionIds: [S1] });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.errors['child.0.birthYear'], /born 2015–2019/);
    assert.equal(checkCampSignup({ ...late, guardian: false, contact: { ...good.contact, phone: '' } }, { settings, sessionIds: [S1] }, true).ok, true);
  });
  it('the phone is required online (C6) and the guardian tick too (C7)', () => {
    const r = checkCampSignup({ ...good, guardian: false, contact: { ...good.contact, phone: '555' } }, { settings, sessionIds: [S1] });
    assert.equal(r.ok, false);
    if (!r.ok) { assert.ok(r.errors['contact.phone']); assert.ok(r.errors.guardian); }
    assert.equal(phoneOk('(416) 555-0100'), true);
    assert.equal(phoneOk('555-0100'), false);
  });
  it('a child ticks at least one of THIS camp\'s sessions', () => {
    const r = checkCampSignup({ ...good, children: [{ ...good.children[0], sessions: ['not-a-session'] }] }, { settings, sessionIds: [S1] });
    assert.equal(r.ok, false);
    if (!r.ok) assert.ok(r.errors['child.0.sessions']);
  });
  it('the born-years words keep the dash (owner 2026-12-18), and any age reads none', () => {
    assert.equal(bornWords(settings), 'born 2015–2019');
    assert.equal(bornWords({ bornFrom: null, bornTo: null }), null);
    assert.equal(bornFits(2015, settings), true);
    assert.equal(bornFits(2014, settings), false);
  });
});

describe('states, the line and offers (C8, C9, C22)', () => {
  it('a child waiting for review holds a spot (2026-12-19, as house league)', () => {
    assert.deepEqual([...CAMP_HOLDING], ['review', 'accepted', 'offered']);
  });
  it('the club\'s views', () => {
    assert.equal(viewOfState('review'), 'review');
    assert.equal(viewOfState('offered'), 'waitlist');
    assert.equal(viewOfState('lapsed'), 'ended');
  });
  it('a new child joins the back when anyone waits, whatever is left (nobody jumps the line)', () => {
    assert.equal(joinsWaitlist({ id: S1, left: 3, waiting: true, cancelled: false, closed: false }), true);
    assert.equal(joinsWaitlist({ id: S1, left: 0, waiting: false, cancelled: false, closed: false }), true);
    assert.equal(joinsWaitlist({ id: S1, left: 1, waiting: false, cancelled: false, closed: false }), false);
  });
  it('an offer\'s last day is the day before its midnight (mig 666 offer_until), in the club\'s zone', () => {
    // Midnight after Sun, Jun 6, 2027 in Toronto (EDT) is 04:00Z on Jun 7.
    assert.equal(offerLastDay('2027-06-07T04:00:00Z'), '2027-06-06');
    assert.equal(familyStateWords({ state: 'offered', waitlistPosition: null, offerUntil: '2027-06-07T04:00:00Z' }), 'Spot offered until Sun, Jun 6');
    assert.equal(familyStateWords({ state: 'waitlist', waitlistPosition: 2, offerUntil: null }), 'Waitlist · 2nd');
  });
  it('the club and the instructor read an age, never a date (C5)', () => {
    assert.equal(yearsThisYear(2017, 2027), '10 this year');
  });
});

describe('every email names no child and no year (/legal MUST 1)', () => {
  it('no email words take a child', () => {
    const e = W.email;
    const sample = [
      e.confirm.body, e.confirm.after('Riverdale'), e.accepted.body('Week 1', 'Camp', 'Mon to Fri, Jul 5 to 9'),
      e.declined.body('Riverdale', 'Week 1'), e.offer.body('Week 1', 'Mon to Fri, Jul 5 to 9', 'Lions Park'),
      e.offer.keep('Sun, Jun 6'), e.lapsed.body('Week 1', 'Sun, Jun 6'), e.moved.body('Riverdale', 'Week 1', 'Camp', 'Mon to Fri'),
    ].join(' ');
    assert.doesNotMatch(sample, /Maya|born|year of birth/i);
  });
  it('the drawn offer subject and body', () => {
    assert.equal(W.email.offer.subject('Week 1', 'Summer skills camp'), 'A spot opened in Week 1 of Summer skills camp');
    assert.equal(W.email.offer.body('Week 1', 'Mon to Fri, Jul 5 to 9, 2027', 'Lions Park'),
      'A spot opened for a child on your sign-up: Week 1, Mon to Fri, Jul 5 to 9, 2027, at Lions Park.');
  });
  it('every camp email is built only, so a customised template can\'t add a name', () => {
    assert.match(read('lib/club-camp-mail.ts'), /builtInOnly: true/);
    // Session 4: one home for the send, so no camp email goes round it.
    for (const f of ['signup', 'money', 'refund', 'receipt', 'admin']) assert.doesNotMatch(read(`lib/club-camp-${f}-server.ts`), /sendTemplateEmail|sendEmail\(/, f);
  });
});

describe('the camp link (C16)', () => {
  const id = '6f1c2a34-8b9d-4e0f-a1b2-c3d4e5f60718';
  const secret = 'test-secret-that-is-long-enough-0123456789';
  it('reads back its own sign-up and version', () => {
    assert.deepEqual(readCampSignupToken(signCampSignupToken(id, secret), secret), { signupId: id, version: 0 });
    assert.deepEqual(readCampSignupToken(signCampSignupToken(id, secret, 3), secret), { signupId: id, version: 3 });
  });
  it('a camp link never opens an event sign-up, nor an event link a camp one', () => {
    assert.equal(readEventSignupToken(signCampSignupToken(id, secret), secret), null);
    assert.equal(readCampSignupToken(signEventSignupToken(id, secret), secret), null);
  });
});

describe('the doors (source holds)', () => {
  it('the public sign-up and Your sign-up routes send a camp through its own door', () => {
    assert.match(read('app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts'), /if \(isCampKind\(found\.event\.kind\)\) \{\n(?:\s+.*\n)*?\s+const camp = await placeCampSignup\(/);
    assert.match(read('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts'), /if \(door\.found && isCampKind\(door\.found\.event\.kind\)\) return campPost\(req, door\.found, door\.token, \(await params\)\.eventSlug\);/);
  });
  it('a camp\'s sign-ups count wherever "anyone signed up or paid" is asked (C1)', () => {
    assert.match(read('lib/club-event-signup-server.ts'), /from\('club_camp_signups'\)\.select\('id', \{ count: 'exact', head: true \}\)\.eq\('event_id', eventId\)/);
  });
  it('the photo answer is written only through the answers module, per child, never blank (C7)', () => {
    const src = read('lib/club-camp-signup-place.ts');
    assert.match(src, /appendFamilyPhotoAnswers\(org\.id, org\.name, photoRows\)/);
    assert.match(src, /subject: \{ campChildId: c\.id \}/);
  });
});

// ─── Session 3, second half: the club's Sign-ups (drawing tab 5; C8, C9, C22) ─────────────────────────────────────────
import {
  campRowActs, campRowMatches, campViewCounts, nextInLine, sessionOffersByHand, sortCampRows, moreTimeDay, CAMP_SIGNUP_WORDS as CW,
  type CampAdminRow, type CampAdminSession, type CampAdminCamp,
} from '../../lib/club-camp-signup.ts';

const session = (o: Partial<CampAdminSession> = {}): CampAdminSession =>
  ({ id: 's1', name: 'Week 1', when: 'Mon, Jul 5 – Fri, Jul 9', spots: 24, held: 10, waiting: 0, cancelled: false, started: false, firstDay: '2027-07-05', priceCents: null, earlyPriceCents: null, ...o });
const campOf = (o: Partial<CampAdminCamp> = {}): CampAdminCamp => ({
  id: 'e1', name: 'Summer skills camp', kind: 'camp', endsOn: '2027-07-16', cancelled: false, ended: false, signupsOn: true, closesOn: null,
  autoAccept: false, offerDays: 3, earlyBirdUntil: null, sessions: [session(), session({ id: 's2', name: 'Week 2' })], ...o,
});
const row = (o: Partial<CampAdminRow> = {}): CampAdminRow => ({
  id: 'r1', eventId: 'e1', sessionId: 's1', state: 'review', waitlistPosition: null, waitlistSince: null, offerLastDay: null,
  endedBy: null, endedAt: null, takenOff: false, signedUpOn: '2027-05-20', priceCents: 20000, earlyBird: true, money: null,
  child: { id: 'c1', firstName: 'Maya', lastName: 'Chen', age: '10 this year', byHand: false },
  signup: { id: 'u1', ref: 'AB12CD34', name: 'Ana Chen', email: 'ana.chen@example.com', byHand: false }, ...o,
});

describe('the club\'s Sign-ups list rules', () => {
  it('counts the four views over the rows (offers sit on Waitlist; lapsed, withdrawn and declined on Ended)', () => {
    const c = campViewCounts([row(), row({ state: 'accepted' }), row({ state: 'waitlist' }), row({ state: 'offered' }), row({ state: 'lapsed' }), row({ state: 'declined' })]);
    assert.deepEqual(c, { review: 1, accepted: 1, waitlist: 2, ended: 2 });
  });
  it('searches children and guardians (name or email), never the reference', () => {
    assert.ok(campRowMatches(row(), 'maya chen'));
    assert.ok(campRowMatches(row(), 'ana'));
    assert.ok(campRowMatches(row(), 'example.com'));
    assert.ok(!campRowMatches(row(), 'AB12'));
  });
  it('To review: Approve, then Decline · Move · Put on the waitlist · Send the link again (the drawn order)', () => {
    assert.deepEqual(campRowActs(row(), session(), campOf()), { primary: 'approve', menu: ['decline', 'move', 'waitlist', 'send_link'] });
  });
  it('Move is offered only when another session takes sign-ups', () => {
    const one = campOf({ sessions: [session(), session({ id: 's2', cancelled: true })] });
    assert.ok(!campRowActs(row(), session(), one).menu.includes('move'));
  });
  it('Offer the spot is the first in line\'s, while a spot is free and the club offers by hand', () => {
    const free = session({ held: 23, waiting: 2 });
    assert.equal(campRowActs(row({ state: 'waitlist', waitlistPosition: 1 }), free, campOf()).primary, 'offer');
    assert.equal(campRowActs(row({ state: 'waitlist', waitlistPosition: 2 }), free, campOf()).primary, null);
    assert.equal(campRowActs(row({ state: 'waitlist', waitlistPosition: 1 }), session({ held: 24, waiting: 2 }), campOf()).primary, null, 'no spot');
    assert.equal(campRowActs(row({ state: 'waitlist', waitlistPosition: 1 }), free, campOf({ autoAccept: true })).primary, null, 'the switch offers it');
  });
  it('an offer has Give more time and Take the offer back; an ended row has nothing; a cancelled session only the link', () => {
    assert.deepEqual(campRowActs(row({ state: 'offered' }), session(), campOf()).menu, ['more_time', 'take_back', 'send_link']);
    assert.deepEqual(campRowActs(row({ state: 'declined' }), session(), campOf()), { primary: null, menu: [] });
    assert.deepEqual(campRowActs(row(), session({ cancelled: true }), campOf()), { primary: null, menu: ['send_link'] });
    assert.deepEqual(campRowActs(row(), session(), campOf({ cancelled: true })), { primary: null, menu: ['send_link'] });
  });
  it('the free-spot callout asks only with the switch off, a spot left, someone waiting, and the session still open', () => {
    assert.ok(sessionOffersByHand(session({ held: 23, waiting: 1 }), false));
    assert.ok(!sessionOffersByHand(session({ held: 23, waiting: 1 }), true));
    assert.ok(!sessionOffersByHand(session({ held: 24, waiting: 1 }), false));
    assert.ok(!sessionOffersByHand(session({ held: 23, waiting: 0 }), false));
    assert.ok(!sessionOffersByHand(session({ held: 23, waiting: 1, started: true }), false));
  });
  it('the waitlist lists offers first, then by place; the next in line is the first still waiting in that session', () => {
    const rows = [row({ id: 'a', state: 'waitlist', waitlistPosition: 2 }), row({ id: 'b', state: 'offered' }), row({ id: 'c', state: 'waitlist', waitlistPosition: 1 }),
      row({ id: 'd', state: 'waitlist', waitlistPosition: 1, sessionId: 's2' })];
    assert.deepEqual(sortCampRows(rows.slice(0, 3)).map(r => r.id), ['b', 'c', 'a']);
    assert.equal(nextInLine(rows, 's1')?.id, 'c');
    assert.equal(nextInLine([row({ state: 'offered' })], 's1'), null);
  });
  it('Give more time says the day the camp\'s days on from the current last day', () => {
    assert.equal(moreTimeDay('2027-06-06', 3), '2027-06-09');
    assert.equal(moreTimeDay('2027-06-06', 3, '2027-06-08'), '2027-06-08', 'never past the first day');
    assert.ok(!campRowActs(row({ state: 'accepted' }), session({ waiting: 0 }), campOf({ autoAccept: true })).menu.includes('waitlist'), 'the switch would offer it straight back');
    assert.ok(campRowActs(row({ state: 'accepted' }), session({ waiting: 2 }), campOf({ autoAccept: true })).menu.includes('waitlist'));
  });
  it('the drawn words: "10 this year · signed up May 20", "Offered until …", the next-in-line line, "Approve 3 sign-ups?"', () => {
    assert.match(CW.list.childLine('10 this year', '2027-05-20'), /^10 this year · signed up \w{3}, May 20$/);
    assert.equal(CW.list.nextInLine('Maya', 'Sun, Jun 6', 'Theo Grant'), 'If Maya’s family doesn’t take it by Sun, Jun 6, it goes to Theo Grant.');
    assert.equal(CW.confirm.approveMany.title(3), 'Approve 3 sign-ups?');
    assert.equal(CW.page.sessionTaken(24, 24, 3), '24 of 24 · 3 on the waitlist');
    assert.equal(CW.page.factHow(false), 'You approve each child');
    assert.equal(CW.page.factOffersValue(3), '3 days');
    assert.equal(CW.page.factOffersValue(1), '1 day');
  });
});
