/**
 * Board Ready Stage 5 Part 3 Session 3A — the free sign-up (plan BOARD_READY_PLAN.md §5 Stage 5, Part 3 Session 1 rulings 5,
 * 6 and 11, and Session 3's calls 2026-11-29). The pure rules, the family's link, and the guards the build prompt names: no
 * account, the email's one link, spots computed live, an ended sign-up refuses, the clean-up runs on its clock, and a Club
 * staff event has no public sign-up. The database half is proved on dev by .probe/stage5-p3-signup-steps.sql (20/20).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  EVENT_SIGNUP_WORDS as SW, answerDisplay, checkSignupPeople, signupBox, signupByDay, signupClosesAt,
  signupLinkLastDay, signupsRemovedOn,
} from '../../lib/club-event-signup.ts';
import { readEventSignupToken, signEventSignupToken } from '../../lib/club-event-signup-link.ts';
import { readLeaguePayToken, signLeaguePayToken } from '../../lib/league-pay-link.ts';
import { checkEventDraft, FREE_PRICE_DRAFT, NO_SIGNUP, type ClubEvent, type ClubEventDraft } from '../../lib/club-events.ts';
import { FREE_EVENT } from '../../lib/club-event-price.ts';
import { EVENT_FORM_SHAPE, formShape, readQuestionInput } from '../../lib/club-form.ts';
import { askedWordsFor } from '../../lib/club-form-words.ts';

const code = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const event = (over: Partial<ClubEvent> = {}, signup: Partial<ClubEvent['signup']> = {}): ClubEvent => ({
  id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
  startTime: '18:00', endTime: '22:00', venueId: 'v1', location: 'Riverdale Legion Hall', locationAddress: '120 King St',
  shownTo: 'everyone', about: null, cancelledAt: null, signup: { ...NO_SIGNUP, on: true, spots: 120, closesOn: '2027-06-19', ...signup }, paid: FREE_EVENT, ...over,
});
const before = '2027-06-01T12:00:00.000Z';

describe('ruling 5: the event page\'s box, counted live', () => {
  it('open with spots left and its closing day; full; closed after "Sign up by"', () => {
    assert.deepEqual(signupBox(event(), 86, before), { kind: 'open', spotsLeft: 34, byDay: '2027-06-19', byTime: null, price: null });
    assert.deepEqual(signupBox(event(), 120, before), { kind: 'full', soldOut: false });
    // Sign up by Sat, Jun 19 closes at the END of that day in Toronto (Jun 20, 04:00 UTC in summer).
    assert.equal(signupClosesAt(event()), '2027-06-20T04:00:00.000Z');
    assert.equal(signupBox(event(), 10, '2027-06-20T03:59:00.000Z').kind, 'open');
    assert.deepEqual(signupBox(event(), 10, '2027-06-20T04:00:00.000Z'), { kind: 'closed', onDay: '2027-06-19' });
    assert.equal(SW.box.by('2027-06-19'), 'Sign up by Sat, Jun 19.');
    assert.equal(SW.box.closedOn('2027-06-19'), 'Sign-ups closed on Sat, Jun 19.');
    assert.equal(SW.box.spotsLeft(34), '34 spots left');
    assert.equal(SW.box.spotsLeft(1), '1 spot left');
  });
  it('no spots set: no count; no closing day: it closes when the event starts and says the event\'s day', () => {
    const e = event({}, { spots: null, closesOn: null });
    // 3B question 2: a timed event's line names the time it really closes.
    assert.deepEqual(signupBox(e, 500, before), { kind: 'open', spotsLeft: null, byDay: '2027-06-26', byTime: '18:00', price: null });
    assert.equal(SW.box.by('2027-06-26', '18:00'), 'Sign up by 6:00 p.m. Sat, Jun 26.');
    assert.equal(signupByDay(e), '2027-06-26');
    assert.equal(signupClosesAt(e), '2027-06-26T22:00:00.000Z', '6:00 p.m. Toronto');
    // 3B question 2 (ruled A): an All day event takes sign-ups through the END of its first day, and names no time.
    const allDay = event({ allDay: true, startTime: null, endTime: null }, { closesOn: null });
    assert.equal(signupClosesAt(allDay), '2027-06-27T04:00:00.000Z');
    assert.deepEqual(signupBox(allDay, 0, '2027-06-26T15:00:00.000Z'), { kind: 'open', spotsLeft: 120, byDay: '2027-06-26', byTime: null, price: null });
    // With its own "Sign up by" day, an All day event closes at the end of that day.
    assert.equal(signupClosesAt(event({ allDay: true, startTime: null, endTime: null })), '2027-06-20T04:00:00.000Z');
    // And the database holds the same rule.
    assert.match(code('supabase/migrations/569_a_club_event_takes_free_signups.sql'), /case when e\.all_day then \(\(e\.starts_on \+ 1\)::timestamp at time zone 'America\/Toronto'\)/);
  });
  it('no box: a Club staff event, a cancelled one, an event with no sign-up; closed early by the club only once someone signed up', () => {
    assert.equal(signupBox(event({ shownTo: 'staff' }), 0, before).kind, 'none');
    assert.equal(signupBox(event({ cancelledAt: '2027-06-01T00:00:00Z' }), 10, before).kind, 'none');
    assert.equal(signupBox(event({}, { on: false }), 0, before, false).kind, 'none');
    assert.deepEqual(signupBox(event({}, { on: false }), 3, before, true), { kind: 'closed', onDay: null });
  });
});

describe('rulings 5 and 6: the link\'s 30 days and the clean-up\'s 90 (and 30 after a cancel)', () => {
  it('the dates the family and the club read', () => {
    assert.equal(signupLinkLastDay(event()), '2027-07-26');
    assert.equal(signupsRemovedOn(event()), '2027-09-24', '"removed on Fri, Sep 24, 90 days after the event"');
    assert.equal(signupsRemovedOn(event({ cancelledAt: '2027-05-01T15:00:00Z' })), '2027-05-31');
  });
  it('the clean-up runs in the shipped six-hourly job, as its own part, and the migration holds its clock', () => {
    const job = strip(code('app/api/platform-admin/club-form-files-sweep/route.ts'));
    assert.match(job, /signups = await runEventSignupSweep\(\);/);
    assert.match(code('lib/club-event-signup-server.ts'), /rpc\('club_event_signup_sweep'\)/);
    const mig = code('supabase/migrations/569_a_club_event_takes_free_signups.sql');
    assert.match(mig, /e\.ends_on \+ 90 <= v_today/);
    assert.match(mig, /\(e\.cancelled_at at time zone 'America\/Toronto'\)::date \+ 30 <= v_today/);
    assert.match(mig, /signups_removed_count = coalesce\(signups_removed_count, 0\) \+ club_event_people_coming\(r\.id\)/, 'the club keeps the count');
    assert.match(mig, /delete from club_event_signups where event_id = r\.id;/, 'the whole sign-up goes');
    assert.match(mig, /create trigger club_event_signup_gone after delete on public\.club_event_signups/, 'its answers go with it');
  });
});

describe('ruling 5: what a family sends', () => {
  it('each person needs a first name, a last name (a letter is enough) and Adult or Child; the contact needs a name and an email', () => {
    const ok = checkSignupPeople([{ firstName: ' Priya ', lastName: 'Shah', child: false }, { firstName: 'Maya', lastName: 'S', child: true }],
      { name: 'Priya Shah', email: ' Priya@Example.com ' });
    assert.ok(ok.ok);
    assert.deepEqual(ok.ok && ok.contact, { name: 'Priya Shah', email: 'priya@example.com' });
    assert.deepEqual(ok.ok && ok.people[0], { firstName: 'Priya', lastName: 'Shah', child: false });
    const bad = checkSignupPeople([{ firstName: '', lastName: '', child: null }], { name: '', email: 'nope' });
    assert.ok(!bad.ok);
    assert.deepEqual(!bad.ok && bad.errors.person?.[0], { firstName: SW.check.firstName, lastName: SW.check.lastName, child: SW.check.adultOrChild });
    assert.equal(!bad.ok && bad.errors.contactEmail, SW.check.email);
    assert.ok(!checkSignupPeople([], { name: 'A', email: 'a@b.ca' }).ok);
  });
  it('the form asks nothing else: no phone, date of birth or division', () => {
    const form = strip(code('components/public/ClubEventSignupForm.tsx'));
    assert.doesNotMatch(form, /phone|birth|dob|division/i);
    const place = code('supabase/migrations/569_a_club_event_takes_free_signups.sql');
    assert.doesNotMatch(place.slice(place.indexOf('create table if not exists public.club_event_signup_people'), place.indexOf('create index if not exists club_event_signup_people_org_idx')), /birth|phone|division/i);
  });
  it('the button counts people; first names only on the family\'s pages', () => {
    assert.equal(SW.form.go(1), 'Sign up');
    assert.equal(SW.form.go(2), 'Sign up 2 people');
    assert.equal(SW.done.onList('Priya and Maya', 'Sat, Jun 26 at 6:00 p.m.'), 'Priya and Maya are on the list for Sat, Jun 26 at 6:00 p.m.');
    assert.equal(SW.done.onList('Marc', 'Sat, Jun 26'), 'Marc is on the list for Sat, Jun 26.');
    const mine = strip(code('lib/club-event-signup-server.ts'));
    // Session 4B (mig 589) adds whether each person was withdrawn and which request named them — still no last name.
    assert.match(mine, /select\('id, position, first_name, is_child, coming, withdrawn_at, withdraw_request_id'\)/, 'Your sign-up never reads a last name');
    assert.doesNotMatch(code('components/public/YourEventSignup.tsx'), /lastName\b(?!: '')/);
  });
  it('answers read back as the family gave them', () => {
    const q = { type: 'one_choice' as const, choices: [{ id: 'c1', label: 'Chicken' }, { id: 'c2', label: 'Fish' }] };
    assert.equal(answerDisplay(q, { choiceIds: ['c2'] }), 'Fish');
    assert.equal(answerDisplay({ type: 'yes_no', choices: [] }, { bool: false }), 'No');
    assert.equal(answerDisplay({ type: 'short_answer', choices: [] }, undefined), null);
  });
});

describe('ruling 5: no account — the signed link is the only key', () => {
  const secret = 'x'.repeat(40);
  const id = '11111111-2222-4333-8444-555555555555';
  it('round-trips with its version; never reads as a house league link, nor one as it', () => {
    const t = signEventSignupToken(id, secret, 2);
    assert.deepEqual(readEventSignupToken(t, secret), { signupId: id, version: 2 });
    assert.equal(readLeaguePayToken(t, secret), null);
    assert.equal(readEventSignupToken(signLeaguePayToken(id, secret, 0), secret), null);
    assert.equal(readEventSignupToken(t, 'y'.repeat(40)), null);
    assert.equal(readEventSignupToken(`${t.slice(0, -3)}AAA`, secret), null);
  });
  it('the public routes sign no one in and read no account; the family\'s routes go through the one door', () => {
    for (const f of ['app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts', 'app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts']) {
      const c = strip(code(f));
      assert.doesNotMatch(c, /auth\.getUser|requireAuth|getSession|createServerClient|supabaseServer/, f);
      assert.match(c, /throttlePublicForm\(req\)/, f);
      assert.match(c, /readClubEventPage\(orgSlug, eventSlug\)/, `${f}: the club's page rule and an Everyone event, first`);
    }
    assert.match(strip(code('app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/route.ts')), /openEventSignup\(token, \{ orgId: found\.org\.id, event: found\.event \}\)/);
    // The link opens ONE sign-up of THIS club's THIS event at its version, until 30 days after the event.
    const door = strip(code('lib/club-event-signup-server.ts'));
    assert.match(door, /if \(!signupLinkWorks\(at\.event, today\)\) return \{ ok: false \};/);
    assert.match(door, /row\.org_id !== at\.orgId \|\| row\.event_id !== at\.event\.id \|\| row\.link_version !== read\.version/);
  });
  it('the bot check is the throttles and the hidden trap field (Session 3 call 1), no outside service', () => {
    const route = strip(code('app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts'));
    assert.match(route, /if \(typeof body\.website === 'string' && body\.website\.trim\(\)\) return NextResponse\.json\(\{ ok: true \}\);/);
    assert.match(route, /throttlePublicFormRecipient\(email\)/);
    assert.doesNotMatch(code('components/public/ClubEventSignupForm.tsx'), /turnstile|recaptcha|hcaptcha/i);
    assert.match(code('components/public/ClubEventSignupForm.tsx'), /<div className=\{css\.trap\} aria-hidden="true">/);
  });
});

describe('ruling 5: the confirmation email names no one and carries only the Your sign-up link', () => {
  it('one button, the link; no person, no answer', () => {
    const s = strip(code('lib/club-event-signup-server.ts'));
    const mail = s.slice(s.indexOf('async function sendSignupConfirmation'), s.indexOf('// ─── Your sign-up') > 0 ? s.indexOf('// ─── Your sign-up') : s.indexOf('export type MySignupPerson'));
    // One button: the shared sign-up card's (lib/family-signup-mail.ts), given the event's words and its Your sign-up path.
    assert.equal((mail.match(/signupNoticeHtml\(/g) ?? []).length, 1);
    assert.equal((mail.match(/warmEmailButton\(/g) ?? []).length, 0);
    assert.match(mail, /buttonLabel: SW\.email\.button, path: eventSignupPath\(org\.slug, m\.eventSlug, m\.token\)/);
    assert.equal((code('lib/family-signup-mail.ts').match(/warmEmailButton\(/g) ?? []).length, 1);
    assert.doesNotMatch(mail, /firstName|lastName|people|answers|contact\.name/);
    assert.match(mail, /builtInOnly: true/, 'a customised template could add a name; the built one is what is sent');
    assert.equal(SW.email.subject('Year-end banquet'), 'You’re signed up: Year-end banquet');
  });
});

describe('ruling 5 and the database: spots on the press, an ended sign-up refuses, Club staff takes none', () => {
  const mig = code('supabase/migrations/569_a_club_event_takes_free_signups.sql');
  it('the place locks the event, refuses closed and full; change and end refuse a sign-up that has ended', () => {
    assert.match(mig, /select \* into v_event from club_events e where e\.id = p_event and e\.org_id = p_org for update;/);
    assert.match(mig, /or now\(\) >= club_event_signups_close_at\(v_event\) then\s+raise exception using errcode = 'ES001'/);
    assert.match(mig, /errcode = 'ES002', message = 'club_event_full'/);
    assert.match(mig, /v_s\.link_version <> p_version or v_s\.state <> 'coming' then\s+raise exception using errcode = 'ES003'/);
    assert.match(mig, /if now\(\) >= club_event_family_until\(v_event\) then\s+raise exception using errcode = 'ES004'/);
  });
  it('a Club staff event takes no sign-ups, and Club staff is refused while anyone is coming', () => {
    assert.match(mig, /add constraint club_events_signups_everyone check \(not signups_on or shown_to = 'everyone'\)/);
    assert.match(mig, /errcode = 'ES010', message = 'club_event_people_signed_up'/);
    // The public reads reach the event only through the one public door, which asks for an Everyone event.
    assert.match(code('lib/club-event-public-server.ts'), /export async function readEventSignupPage[\s\S]*?const found = await readClubEventPage\(orgSlug, eventSlug\);\s+if \(!found\) return null;/);
  });
  it('the window: Sign-up only for Everyone; Club staff drops the tick; spots and the closing day are checked', () => {
    const base: ClubEventDraft = {
      name: 'Banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '', severalDays: false, allDay: true, startTime: '', endTime: '',
      venueId: 'v', shownTo: 'everyone', about: '', signupsOn: true, signupSpots: '120', signupClosesOn: '2027-06-19', ...FREE_PRICE_DRAFT,
    };
    const ok = checkEventDraft(base);
    assert.ok(ok.ok && ok.value.signup.on && ok.value.signup.spots === 120 && ok.value.signup.closesOn === '2027-06-19');
    const staff = checkEventDraft({ ...base, shownTo: 'staff' });
    assert.ok(staff.ok && !staff.value.signup.on);
    const late = checkEventDraft({ ...base, signupClosesOn: '2027-06-27' });
    assert.ok(!late.ok && late.errors.signupClosesOn === 'Sign up by needs to be on or before the event’s first day.');
    const zero = checkEventDraft({ ...base, signupSpots: '0' });
    assert.ok(!zero.ok && !!zero.errors.signupSpots);
    // Unticked, an out-of-range figure is dropped rather than sent to the database.
    for (const typed of ['0', '9999', '1.5']) {
      const off = checkEventDraft({ ...base, signupsOn: false, signupSpots: typed });
      assert.ok(off.ok && off.value.signup.spots === null, typed);
    }
  });
});

describe('ruling 5: the club\'s questions — For each person, Health allowed, no file, no draft board, no documents', () => {
  it('the event\'s shape and its words', () => {
    assert.equal(formShape('event_person'), EVENT_FORM_SHAPE);
    assert.deepEqual(askedWordsFor('person').map(a => a.label), ['For each person', 'Once per sign-up']);
    assert.deepEqual(askedWordsFor('child').map(a => a.label), ['For each child', 'Once per sign-up']);
    const file = readQuestionInput({ type: 'file', label: 'Photo' }, null, () => 'q', EVENT_FORM_SHAPE);
    assert.ok('error' in file);
    const health = readQuestionInput({ type: 'long_answer', label: 'Anything we should know?', asked: 'once', health: true, onBoard: true }, null, () => 'q', EVENT_FORM_SHAPE);
    assert.ok(!('error' in health) && health.write.health === true && health.write.on_board === false);
  });
  it('the routes are Events\' own and the editor leaves out documents', () => {
    for (const f of ['app/api/admin/events/[eventId]/form/route.ts', 'app/api/admin/events/[eventId]/form/questions/route.ts', 'app/api/admin/events/[eventId]/form/questions/[questionId]/route.ts']) {
      assert.match(code(f), /await requireEvents\(req\)/, f);
      assert.match(code(f), /readClubEvent\(gate\.ctx\.org\.id, eventId\)/, `${f}: the club's own event`);
    }
    assert.match(code('components/admin/kit/club/league/form/SignupFormScreen.tsx'), /\{\(!event \|\| camp\) && <ClubSection id="form-documents"/); // a banquet's form shows none; a camp's does (Stage 7 Session 3, second half)
    assert.match(code('supabase/migrations/569_a_club_event_takes_free_signups.sql'), /and \(new\.question_type = 'file' or new\.on_board\) then\s+raise exception using errcode = 'ES020'/);
  });
});

describe('/legal 3A: a health answer\'s words never reach the no-sign-in page', () => {
  it('reads "Answered", is never prefilled, and is kept on a change unless replaced or cleared', () => {
    assert.equal(answerDisplay({ type: 'long_answer', choices: [] }, { hidden: true }), 'Answered');
    const server = strip(code('lib/club-event-signup-server.ts'));
    assert.match(server, /if \(q\.health\) \{ byKey\[answerKey\(person, q\.id\)\] = \{ hidden: true \}; continue; \}\s+const value = answerValue\(a\);/);
    assert.match(server, /keptAnswers\(mine\.id/);
    assert.match(server, /\.\.\.checked\.answers, \.\.\.kept\.answers/);
    assert.match(strip(code('components/public/YourEventSignup.tsx')), /if \(!a\.hidden\) initialAnswers\[k\]/);
  });
  it('an unsent confirmation is never called sent', () => {
    assert.match(code('components/public/ClubEventSignupScreen.tsx'), /done\.emailSent \? SW\.done\.sent\(done\.email\) : done\.token \? SW\.done\.notSent\(done\.email\)/);
  });
});

describe('/review 3A', () => {
  const server = strip(code('lib/club-event-signup-server.ts'));
  it('a removed choice never returns to the form; no form yet is the empty form, not a changed one', () => {
    assert.match(server, /value\.choiceIds\.filter\(id => q\.choices\.some\(c => c\.id === id\)\)/);
    assert.match(server, /formId \? signupFormView\(formId\) : emptySignupFormView\(\)/);
  });
  it('walk §599\'s call: the family still reads a removed choice, marked, in the club\'s own words', () => {
    assert.match(server, /if \(gone\.length\) removed\.push\(/);
    assert.equal(server.match(/choiceWords\(/g)?.length, 2, 'the family\'s page and the club\'s list and files word it once');
    const page = strip(code('components/public/YourEventSignup.tsx'));
    assert.match(page, /m\.removedChoices\[key\]\?\.words \?\? answerDisplay\(q, m\.answers\[key\]\)/);
    assert.equal(page.match(/answerDisplay\(/g)?.length, 1, 'every answer on the page reads through the one door');
  });
  it('Change your answers says a removed choice stays, only while the change would keep it', () => {
    assert.equal(SW.mine.choiceKept(['Pasta (no longer offered)'], false), 'Pasta (no longer offered) stays unless you pick another.');
    assert.equal(SW.mine.choiceKept(['Pasta (no longer offered)', 'Soup (no longer offered)'], true),
      'Pasta (no longer offered) and Soup (no longer offered) stay unless you change your picks.');
    const form = strip(code('components/public/ClubEventSignupForm.tsx'));
    assert.match(form, /now\.length !== was\.length \|\| !was\.every\(id => now\.includes\(id\)\)\) return null;/);
    assert.equal(form.match(/\{choiceKeptLine\(/g)?.length, 2, 'under a person\'s question and a once-per-sign-up one');
  });
  it('the database keeps archived answers, keeps one person, and re-reads the sign-up under the event\'s lock', () => {
    const mig = code('supabase/migrations/569_a_club_event_takes_free_signups.sql');
    assert.match(mig, /q\.id = a\.question_id and q\.archived_at is null;/);
    assert.match(mig, /errcode = 'ES005', message = 'club_event_signup_keeps_one'/);
    assert.match(server, /error\.code === 'ES005'/);
    assert.match(mig, /for update;\s+select \* into v_s from club_event_signups s where s\.id = p_signup and s\.org_id = p_org for update;/);
  });
  it('the per-address limit is asked only once the sign-up is proved, just before it is placed', () => {
    assert.ok(server.indexOf("error: 'invalid'") < server.indexOf('const limited = limit(people.contact.email);'));
    assert.ok(server.indexOf('const limited = limit(people.contact.email);') < server.indexOf("rpc('club_event_signup_place'"));
  });
});

describe('drawing tab 6 and the confirmation\'s sentence', () => {
  it('Change your answers never takes the last person off: only Can\'t come anymore ends a sign-up', () => {
    assert.match(strip(code('lib/club-event-signup-server.ts')), /if \(!coming\.length\) return \{ ok: false, status: 409, error: SW\.mine\.keepOne \}/);
  });
  it('never doubles a period, and reads without a place', () => {
    assert.equal(SW.email.body('Banquet', 'Sat, Jun 26, 2027 at 6:00 p.m.', ''), 'You’re signed up for Banquet on Sat, Jun 26, 2027 at 6:00 p.m.');
    assert.equal(SW.email.body('Picnic', 'Sat, Jun 26, 2027', '120 King St.'), 'You’re signed up for Picnic on Sat, Jun 26, 2027, 120 King St.');
    assert.equal(SW.email.body('Picnic', 'Sat, Jun 26, 2027', 'Lions Park'), 'You’re signed up for Picnic on Sat, Jun 26, 2027, Lions Park.');
  });
});

describe('the buttons', () => {
  it('the event sign-up wears the club kit’s buttons, never the shared .btn variants (their words read dark on the club’s fill)', () => {
    for (const file of ['YourEventSignup', 'ClubEventSignupForm', 'ClubEventSignupScreen']) {
      assert.doesNotMatch(code(`components/public/${file}.tsx`), /\bbtn-(primary|outline|link|ghost|secondary|lime|danger)\b/, file);
    }
  });
});
