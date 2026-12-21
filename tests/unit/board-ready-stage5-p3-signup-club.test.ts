/**
 * Board Ready Stage 5 Part 3 Session 3B — the club's side of the free sign-up, the event page's box and Open now (plan
 * BOARD_READY_PLAN.md §5 Stage 5: Part 3 Session 1 rulings 5, 6 and 11; Session 3's call 2; Session 3B's five questions,
 * ruled A 2026-11-29). The guards the build prompt names: health answers only for someone who also opens Registrations, on
 * screen and in the export, the export logged first; Take off the list sends nothing; the cancel and put-back notices carry
 * the Your sign-up link only and go only on the press that changed the event; spots and Open now read live.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { answerCell, answerColumns, exportPersonRows, namesLine } from '../../lib/club-event-whos-coming.ts';
import { clubOpenNowRows } from '../../lib/club-open-now.ts';
import { EVENTS_WORDS as W } from '../../lib/club-events-words.ts';
import { EVENT_SIGNUP_WORDS as SW, eventStillEmails, familyCanEnd, signupByTime, signupEmailSmall, signupSendAgainRefusal } from '../../lib/club-event-signup.ts';
import { EMAIL_KINDS } from '../../lib/email-kinds.ts';
import type { ClubSignup, WhosComing } from '../../lib/club-event-signup-server.ts';

const code = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const meal = { id: 'q1', label: 'Meal', asked: 'per_subject' as const, health: false };
const note = { id: 'q2', label: 'Anything we should know?', asked: 'once' as const, health: true };
const ride = { id: 'q3', label: 'Ride', asked: 'once' as const, health: false };
const signup = (over: Partial<ClubSignup> = {}): ClubSignup => ({
  id: 's1', ref: 'AB12CD34', state: 'coming', view: 'coming', status: 'coming', paying: false, takenOffBy: null, money: null, contactName: 'Daniel Okafor', contactEmail: 'd@example.com',
  createdAt: '2027-04-08T15:00:00Z', endedAt: null,
  people: [
    { id: 'p1', position: 1, firstName: 'Daniel', lastName: 'Okafor', child: false, coming: true, withdrawnAt: null, withdrawRequestId: null },
    { id: 'p2', position: 2, firstName: 'Ngozi', lastName: 'Okafor', child: false, coming: true, withdrawnAt: null, withdrawRequestId: null },
    { id: 'p3', position: 3, firstName: 'Ada', lastName: 'O', child: true, coming: true, withdrawnAt: null, withdrawRequestId: null },
    { id: 'p4', position: 4, firstName: 'Tobi', lastName: 'O', child: true, coming: true, withdrawnAt: null, withdrawRequestId: null },
  ],
  answers: { 'p1.q1': 'Fish', 'p2.q1': 'Fish', 'p3.q1': 'Kids’ pasta', 'p4.q1': 'Kids’ pasta', 'q.q3': 'Yes' },
  ...over,
});

describe('Who\'s coming: the table\'s words (drawing tab 7)', () => {
  it('the names line: first names, adults then children', () => {
    assert.equal(namesLine(signup().people), 'Daniel, Ngozi (adults), Ada, Tobi (children)');
    assert.equal(namesLine([{ firstName: 'Marc', child: false }]), 'Marc (adult)');
  });
  it('an answer column counts repeats; a Once per sign-up answer reads as given; a person who came off is not counted', () => {
    assert.equal(answerCell(meal, signup()), '2 Fish, 2 Kids’ pasta');
    assert.equal(answerCell(ride, signup()), 'Yes');
    const off = signup({ people: signup().people.map(p => (p.position === 2 ? { ...p, coming: false } : p)) });
    assert.equal(answerCell(meal, off), 'Fish, 2 Kids’ pasta');
  });
  it('up to three answer columns, never a health question', () => {
    const qs = [note, meal, ride, { ...ride, id: 'q4' }, { ...ride, id: 'q5' }];
    assert.deepEqual(answerColumns(qs).map(q => q.id), ['q1', 'q3', 'q4']);
  });
  it('the files: a row per person coming; a health column is empty unless the logged route\'s answers are passed', () => {
    const data: Pick<WhosComing, 'signups' | 'questions'> = { questions: [meal, note], signups: [signup(), signup({ id: 's2', state: 'not_coming' })] };
    const plain = exportPersonRows(data, () => 'Apr 8');
    assert.equal(plain.length, 4, 'Can\'t come anymore is not in the file');
    assert.equal(plain[0]['a:q2'], '');
    const withHealth = exportPersonRows(data, () => 'Apr 8', { s1: { 'q.q2': 'Nut allergy' } });
    assert.equal(withHealth[3]['a:q2'], 'Nut allergy', 'a Once per sign-up answer is on each of its people\'s rows');
  });
  it('the views and the clean-up lines (tab 8; the fold became a view, owner ruling 2 of 2026-12-02)', () => {
    assert.equal(W.whosComing.views.cant_come, 'Can’t come anymore');
    assert.equal(W.whosComing.removeOn('Fri, Sep 24', false), 'Sign-ups are removed on Fri, Sep 24, 90 days after the event. Export them before then if you need them.');
    assert.equal(W.whosComing.removed(86, 'Sep 24'), '86 people signed up. Their sign-ups were removed on Sep 24.');
  });
});

describe('ruling 5 (/legal MUST-FIX): health answers only for someone who also opens Registrations', () => {
  it('the rule is Events AND house league\'s read', () => {
    assert.match(code('lib/club-events-place.ts'), /export function readsEventHealth[^]*?return opensEvents\(member, org\) && canOpenModule\(member, org, 'module_house_league'\);/);
  });
  it('the list never carries a health answer; the health door refuses everyone else and logs an export first', () => {
    const server = strip(code('lib/club-event-signup-server.ts'));
    assert.match(server, /const answers = await readSignupAnswers\(kept, people, form\.questions, false\);/, 'Who\'s coming reads the non-health answers only');
    const route = strip(code('app/api/admin/events/[eventId]/signups/health/route.ts'));
    assert.match(route, /if \(!readsEventHealth\(\{ role: ctx\.role, capabilities: ctx\.capabilities \}, ctx\.org\)\) \{\s*return NextResponse\.json\([^)]*\{ status: 403 \}\);/);
    const logged = route.indexOf('writeOrgAuditFirst(ctx.org.id, ctx.user.id, null, HEALTH_EXPORT_ACTION, { eventId: event.id })');
    assert.ok(logged > 0 && logged < route.indexOf('return NextResponse.json({ health }'), 'the line is written before the answers leave');
    assert.match(route, /status: 503/, 'and nothing leaves when it can\'t be written');
  });
  it('the screen offers the health export only to that person, and the window says what anyone else reads', () => {
    const card = code('components/admin/kit/club/events/WhosComing.tsx');
    assert.match(card, /extraSensitiveOption=\{data\.health\.asked && data\.health\.readable \?/);
    assert.match(card, /if \(!data\.health\.readable\) return WW\.healthHidden;/);
    assert.equal(W.whosComing.window.healthHidden, 'A health answer. People who open Registrations can read it.');
    assert.match(card, /\.\.\.data\.questions\.filter\(q => withHealth \|\| !q\.health\)/, 'a health column is in no file but the one that asked');
  });
  it('the activity log names the event', () => {
    assert.match(code('lib/member-audit.ts'), /return p\.eventId \? 'Exported an event’s sign-ups with health answers'/);
    const route = code('app/api/admin/members/audit/route.ts');
    assert.match(route, /const event = eventName\.get\(eventId\)\?\.name \?\? 'Deleted event';/);
    // A camp family file's opening names its child too.
    assert.match(route, /if \(child\) return `\$\{child\}, \$\{event\}`;/);
    assert.match(route, /return idOf\(p\.signupId\) \? `Deleted sign-up, \$\{event\}` : event;/);
  });
});

describe('the club\'s presses: Take off the list, Send the link again', () => {
  it('Take off the list is the database\'s club end and sends nothing', () => {
    const server = strip(code('lib/club-event-signup-server.ts'));
    const takeOff = server.slice(server.indexOf('export async function takeSignupOff'), server.indexOf('export async function sendLinkAgain'));
    assert.match(takeOff, /rpc\('club_event_signup_end', \{ p_org: orgId, p_signup: signupId, p_version: null, p_by: 'club', p_actor_name: byName \}\)/);
    assert.doesNotMatch(takeOff, /send/i);
  });
  it('Send the link again: the same link (its version) to the same address, only while it opens, three an hour at most', () => {
    const server = strip(code('lib/club-event-signup-server.ts'));
    assert.match(server, /const token = eventSignupToken\(row\.id, row\.link_version\);/);
    assert.match(server, /const refused = signupSendAgainRefusal\(event, row\.state, today\);[\s\S]*?status: 409/);
    const route = code('app/api/admin/events/[eventId]/signups/[signupId]/route.ts');
    assert.match(route, /new FixedWindowRateLimiter\(60 \* 60 \* 1000, 3\)/);
    assert.match(route, /const gate = await requireEvents\(req\);/);
  });
});

describe('ruling 11: the cancel and put-back notices', () => {
  it('only the press that changed the event emails, each sign-up still coming', () => {
    const route = strip(code('app/api/admin/events/[eventId]/cancel/route.ts'));
    assert.match(route, /if \(done\.changed\) \{\s*const sent = await sendEventNotices\(/);
    assert.match(code('lib/club-events-server.ts'), /if \(data\) return \{ event: mapRow\(data as Row\), changed: true \};/);
    // Part 4 Session 4A: a PAID event's notice also reaches a sign-up its money ended (refunded, or its hold ended by the cancel),
    // named by the paid map; a free event's reaches only those still coming, as before.
    assert.match(strip(code('lib/club-event-signup-server.ts')), /filter\(r => r\.state !== 'taken_off' && \(r\.state === 'coming' \|\| !!paid\?\.has\(r\.id\)\) && r\.contact_email\s*&& !to\?\.skip\?\.has\(r\.id\) && \(!to\?\.only \|\| to\.only\.has\(r\.id\)\)\)/);
  });
  it('a notice names no one and carries only the Your sign-up link', () => {
    const server = strip(code('lib/club-event-signup-server.ts'));
    // The notices go through the sign-up's one mail builder (one button, the link), with the fixed words only.
    const notices = server.slice(server.indexOf('export async function sendEventNotices('));
    // Part 4 (/legal MUST-FIX 1): a sign-up with spots held reads its own cancel body, through the same builder.
    assert.match(notices, /html: signupMailHtml\(org, face, \{ ref: r\.ref, token, eventSlug: slug \}, mine\)/);
    // Session 4A: a paid event's own body (by what its money did) first, through the same builder.
    assert.match(notices, /const mine = own \? \{ \.\.\.words, \.\.\.own \} : held \? \{ \.\.\.words, body: PW\.cancelHeld\(org\.name, event\.name, emailWhen\(event\)\) \} : words;/);
    assert.match(notices, /await sendFamilyServiceBatch\(\{/, 'the batch door: one request per sign-up would be throttled partway');
    assert.doesNotMatch(notices, /first_?[nN]ame|last_?[nN]ame|contact_name/);
    // The free sign-up's builder (every notice rides it) is the one card a camp's sign-up shares, with its one button.
    assert.match(server, /function signupMailHtml\([\s\S]{0,600}?return signupNoticeHtml\(\{/);
    assert.equal(code('lib/family-signup-mail.ts').match(/warmEmailButton\(/g)?.length, 1);
    // Beside it, one button each: Part 4's paid copy, Spots held, and (Session 4B Session 2) Email me my link's, one button per
    // sign-up the address holds, each the SAME link (ruling 6; /legal 4B M9).
    assert.equal(server.match(/warmEmailButton\(/g)?.length, 2);
    assert.equal(SW.notice.cancelled.subject('Year-end banquet'), 'Cancelled: Year-end banquet');
    assert.ok(EMAIL_KINDS.club_event_cancelled && EMAIL_KINDS.club_event_back_on);
  });
  it('the words: the cancel\'s count, what was sent, and Put it back after the 30 days (Session 3 call 2, word for word)', () => {
    assert.equal(W.page.cancelSignups(86), '86 people are signed up. Each sign-up gets one email that it’s cancelled.');
    assert.equal(W.page.sentTo(84, 2), 'Sent to 84. 2 couldn’t be sent.');
    assert.equal(W.page.sentTo(86, 0), 'Sent to 86.');
    assert.equal(W.page.putBackRemoved('Jul 3'), 'The sign-ups were removed on Jul 3. Putting it back brings back the event only.');
    assert.equal(W.page.cancelBody(null, true), 'It stays on your events list and calendar marked Cancelled.', 'no "Nobody is emailed" once people are');
  });
});

describe('Session 3B\'s five questions, as ruled', () => {
  it('1: Club staff while people are signed up says why, with the count', () => {
    assert.equal(W.check.peopleSignedUp(86), '86 people are signed up, so this event stays Everyone. Take the sign-ups off the list first.');
  });
  it('5: Your sign-up carries the club\'s privacy link', () => {
    assert.match(code('components/public/YourEventSignup.tsx'), /<ClubPrivacyLink club=\{p\.clubName\} privacyUrl=\{p\.privacyHref\} \/>/);
    assert.match(code('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx'), /privacyHref=\{getOrgPrivacyPolicyHref\(org\)\}/);
  });
  it('carried from 3A: Delete says the sign-ups go; the Events access sentence says who has signed up', () => {
    assert.equal(W.page.deleteBodySignups, 'It comes off your events list for good, and its sign-ups go with it. No email is sent.');
    assert.match(code('components/admin/kit/club/member-summary.ts'), /add a venue and see who has signed up/);
  });
});

describe('the close\'s fixes: no question or email says what isn\'t so', () => {
  const page = () => strip(code('components/admin/kit/club/events/EventPage.tsx'));
  const card = () => strip(code('components/admin/kit/club/events/WhosComing.tsx'));
  it('before the count is read, the questions never claim nobody is emailed, and Put it back asks first', () => {
    // Part 5 Session 2: an event whose teams send lists (a Club staff one too) is counted as well.
    // Board Ready Stage 7 Session 3: a camp has no Who's coming; its families are counted from its own camp sign-ups, and the
    // same rule holds (unread = never "nobody is emailed").
    assert.match(page(), /const listed = !!e && !isCamp && \(e\.shownTo === 'everyone' \|\| e\.signup\.who !== 'family'\);/);
    assert.match(page(), /const uncounted = \(listed && !who\.data\) \|\| \(isCamp && !campRead\.data\);/);
    assert.match(page(), /const familiesComing = isCamp \? campFamilies\([^;]+\)\s+: Math\.max\(0, peopleComing - \(who\.teams\?\.onTeamLists \?\? 0\)\);\s+const mayEmail = eventStillEmails\(e, today\) && \(familiesComing > 0 \|\| uncounted\);/);
    assert.match(page(), /mayEmail \|\| removedAfterCancel \? setPutBackAsking\(true\)/);
    assert.match(page(), /W\.page\.cancelBody\(fieldOf, mayEmail\)/);
    assert.match(page(), /void who\.reload\(\); setCancelAsking\(true\);/, 'Cancel counts again as it asks');
  });
  it('an event that has ended emails no one, at the door and in the question (/legal)', () => {
    // A free event's notice, as before; a PAID event's cancel always emails, whatever the day (Part 4 ruling 9, /legal 4A a).
    const notices = strip(code('lib/club-event-signup-server.ts'));
    const body = notices.slice(notices.indexOf('export async function sendEventNotices('), notices.indexOf('const coming = (await readEventSignupRows(event.id))'));
    assert.match(body, /\{\s*if \(!paid && !eventStillEmails\(event, today\)\) return \{ sent: 0, failed: 0 \};\s*$/);
    assert.equal(eventStillEmails({ endsOn: '2027-06-26' }, '2027-06-26'), true);
    assert.equal(eventStillEmails({ endsOn: '2027-06-26' }, '2027-06-27'), false);
  });
  it('a cancelled event is never sent "You\'re signed up" again, on the screen or at the door', () => {
    assert.match(card(), /canSendAgain = !signupSendAgainRefusal\(e, s\.state, tournamentToday\(\)\);/);
    assert.match(strip(code('lib/club-event-signup-server.ts')), /const refused = signupSendAgainRefusal\(event, row\.state, today\);/);
    const open = { endsOn: '2027-06-26', cancelledAt: null };
    assert.equal(signupSendAgainRefusal(open, 'coming', '2027-07-26'), null, 'the link\'s last day');
    assert.equal(signupSendAgainRefusal(open, 'coming', '2027-07-27'), 'link_stopped');
    assert.equal(signupSendAgainRefusal({ ...open, cancelledAt: '2027-06-01T00:00:00Z' }, 'coming', '2027-06-02'), 'cancelled');
    assert.equal(signupSendAgainRefusal(open, 'not_coming', '2027-06-02'), 'gone');
  });
  it('once answers can\'t be changed, no email says they can', () => {
    assert.match(strip(code('lib/club-event-signup-server.ts')), /small: signupEmailSmall\(event\),/);
    const timed = { shownTo: 'everyone', cancelledAt: null, startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
      startTime: '18:00', signup: { on: true, spots: null, closesOn: '2027-06-19' } } as unknown as Parameters<typeof signupEmailSmall>[0];
    assert.equal(signupEmailSmall(timed, '2027-06-01T12:00:00.000Z'), SW.email.small);
    assert.equal(signupEmailSmall(timed, '2027-06-22T12:00:00.000Z'), SW.email.smallClosed);
    assert.equal(signupEmailSmall(timed, '2027-06-28T12:00:00.000Z'), SW.email.smallStarted);
    assert.doesNotMatch(SW.email.smallStarted, /can’t come|change your answers/);
    assert.equal(signupByTime({ ...timed, signup: { ...timed.signup, closesOn: '2027-06-26' } }), '18:00', 'closing on the first day is closing at its start');
    assert.equal(signupByTime(timed), null);
    // Ruled 2026-11-30: an all-day event's "Can't come anymore" stays through its first day; a timed one ends at its start.
    const allDay = { ...timed, allDay: true, startTime: null };
    assert.equal(familyCanEnd(allDay, '2027-06-26T15:00:00.000Z'), true);
    assert.equal(familyCanEnd(allDay, '2027-06-27T12:00:00.000Z'), false);
    assert.equal(familyCanEnd(timed, '2027-06-26T23:00:00.000Z'), false, '6 p.m. in Toronto has passed');
    assert.equal(familyCanEnd({ ...allDay, cancelledAt: '2027-06-01T00:00:00Z' }, '2027-06-02T00:00:00.000Z'), false);
    assert.match(strip(code('app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx')), /canEnd=\{familyCanEnd\(event\)\}/);
    assert.equal(SW.notice.back_on.small, SW.email.smallClosed);
    assert.doesNotMatch(SW.email.smallClosed, /change your answers/);
    assert.doesNotMatch(SW.notice.back_on.small, /change your answers/);
    assert.doesNotMatch(SW.notice.cancelled.body('Riverdale', 'Banquet', 'Sat'), /sign-up is cancelled/);
  });
  it('spots are said to open only when there are spots to open', () => {
    assert.match(W.whosComing.window.takeOffBody(true), /and their spots open up/);
    assert.doesNotMatch(W.whosComing.window.takeOffBody(false), /spots/);
  });
  it('sign-ups stopped early read Closed, and an emptied list does not say no one signed up', () => {
    // The card's moment is read once (react purity, Part 4 Session 2); the rule is the same.
    assert.match(card(), /const closedEarly = !taking && \(!e\.signup\.on \|\| readAt < closesAt/);
    assert.match(card(), /const removed = data\.signups\.length === 0 \? data\.removed : null;/);
    assert.match(card(), /generateCSV\(formulaSafeRow\(serializeHeaders\(cols\)\)/);
  });
  it('an answer whose choice the club removed stays on the club\'s list and files, marked', () => {
    const server = strip(code('lib/club-event-signup-server.ts'));
    assert.match(server, /readAllChoices\(/);
    assert.match(server, /\? choiceWords\(q\.type, a\.value_choice_ids,/);
    // The wording lives beside the choices it reads (club-form-server), shared with a camp sign-up's record.
    assert.match(strip(code('lib/club-form-server.ts')), /const choiceWords = [\s\S]{0,160}answerCellText\(\{ type,/);
  });
  it('a health export that fails says nothing was exported', () => {
    assert.match(strip(code('app/api/admin/events/[eventId]/signups/health/route.ts')), /signup === null \? STAFF_FORM_WORDS\.healthExportFailed : W\.whosComing\.say\.healthFailed/);
  });
});

describe('the event page\'s box and Open now (drawing tab 2, E5)', () => {
  it('the page reads its box through the one public door, counted at the request', () => {
    const page = code('app/[orgSlug]/events/[eventSlug]/page.tsx');
    assert.match(page, /readEventPageBox\(event, org\.id\)/);
    assert.match(code('lib/club-event-public-server.ts'), /export const readEventPageBox = \(event: ClubEvent, orgId: string\): Promise<SignupBox> => readSignupBox\(event, orgId\);/);
  });
  it('an event row is "Sign up by" its day, nearest closing day first, with no spots or price', () => {
    const rows = clubOpenNowRows([], { teams: [], groups: [] }, '2027-06-01', p => `/riverdale${p}`,
      [{ id: 'e2', name: 'Summer skills camp', path: '/events/camp-2027', byDay: '2027-06-30' },
        { id: 'e1', name: 'Year-end banquet', path: '/events/year-end-banquet-2027', byDay: '2027-06-19' }]);
    assert.deepEqual(rows.map(r => [r.title, r.sub, r.href]), [
      ['Year-end banquet', 'Sign up by Jun 19', '/riverdale/events/year-end-banquet-2027'],
      ['Summer skills camp', 'Sign up by Jun 30', '/riverdale/events/camp-2027'],
    ]);
  });
});
