/**
 * Board Ready Stage 5 Part 5 Session 2 — the club's own teams send one list for a free event (rulings 34-49, 50-66; drawing
 * tabs 2, 3, 6). The rules a test can read without the database, and the guards that hold the build to the session's calls.
 */
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { FREE_PRICE_DRAFT, NO_SIGNUP, checkEventDraft, familiesSignUp, teamsSignUp, type ClubEvent, type ClubEventDraft } from '../../lib/club-events.ts';
import { signupBox } from '../../lib/club-event-signup.ts';
import { FREE_EVENT } from '../../lib/club-event-price.ts';
import { bothListNames } from '../../lib/club-event-team-match.ts';
import { TEAM_SIGNUP_WORDS as T } from '../../lib/club-event-team-words.ts';
import { EVENTS_WORDS } from '../../lib/club-events-words.ts';

const code = (path: string) => readFileSync(path, 'utf8');

const DRAFT: ClubEventDraft = {
  name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '', severalDays: false, allDay: false,
  startTime: '18:00', endTime: '22:00', venueId: '00000000-0000-4000-8000-000000000001', shownTo: 'everyone', about: '',
  signupsOn: true, signupSpots: '', signupClosesOn: '', signupWho: 'family', ...FREE_PRICE_DRAFT,
};
const event = (over: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
  startTime: '18:00', endTime: '22:00', venueId: 'v1', location: 'Riverdale Legion Hall', locationAddress: null,
  shownTo: 'everyone', about: null, cancelledAt: null, signup: NO_SIGNUP, paid: FREE_EVENT, ...over,
});

describe('who signs up (rulings 34, 52)', () => {
  it('each team works with any Shown to; family sign-ups need Everyone', () => {
    const team = checkEventDraft({ ...DRAFT, shownTo: 'staff', signupWho: 'team' });
    assert.ok(team.ok && team.value.signup.on && team.value.signup.who === 'team');
    // Club staff: "Families and teams" reads as Each team; Each family closes the sign-up.
    const both = checkEventDraft({ ...DRAFT, shownTo: 'staff', signupWho: 'both' });
    assert.ok(both.ok && both.value.signup.who === 'team' && both.value.signup.on);
    const fam = checkEventDraft({ ...DRAFT, shownTo: 'staff', signupWho: 'family' });
    assert.ok(fam.ok && !fam.value.signup.on);
  });
  it('team lists are free events only, this session (ruling 66)', () => {
    const priced = checkEventDraft({ ...DRAFT, signupWho: 'team', priceKind: 'one', price: '10.00' });
    assert.ok(!priced.ok && priced.errors.signupWho === EVENTS_WORDS.check.teamsFree);
    assert.ok(checkEventDraft({ ...DRAFT, signupWho: 'family', priceKind: 'one', price: '10.00' }).ok, 'a priced event keeps Each family');
  });
  it('the two readers of who: a family box, and the team door', () => {
    assert.equal(teamsSignUp({ on: true, who: 'both' }), true);
    assert.equal(familiesSignUp({ on: true, who: 'team' }), false);
    assert.equal(teamsSignUp({ on: false, who: 'team' }), false);
    // An Everyone event only teams sign up for has its page, with no family box.
    assert.deepEqual(signupBox(event({ signup: { ...NO_SIGNUP, on: true, who: 'team' } }), 0, '2027-06-01T12:00:00Z'), { kind: 'none' });
  });
});

describe('the both-lists warning (ruling 41): by name only, never merged', () => {
  const teams = [{ teamName: 'U13 Ospreys', people: [
    { first: 'Ava', last: 'Chen', coming: true }, { first: 'Leo', last: 'M', coming: true }, { first: 'Noah', last: 'Singh', coming: false },
  ] }];
  const families = [
    { contactName: 'Mei Chen', people: [{ firstName: 'Ava', lastName: 'Chen', coming: true }] },
    { contactName: 'Ana Martin', people: [{ firstName: 'Léo', lastName: 'Martin', coming: true }] },
    { contactName: 'Raj Singh', people: [{ firstName: 'Noah', lastName: 'Singh', coming: true }] },
  ];
  it('finds a full name, and a child\'s last initial against a full last name; a name not coming on the team list is not counted', () => {
    assert.deepEqual(bothListNames(teams, families), [
      { name: 'Ava Chen', team: 'U13 Ospreys', family: 'Mei Chen' },
      { name: 'Leo M', team: 'U13 Ospreys', family: 'Ana Martin' },
    ]);
  });
  it('a family person who came off is not on both', () => {
    assert.deepEqual(bothListNames(teams, [{ contactName: 'Mei Chen', people: [{ firstName: 'Ava', lastName: 'Chen', coming: false }] }]), []);
  });
});

describe('the words the rulings fixed', () => {
  it('the /legal M1 food note, word for word', () => {
    assert.equal(T.list.foodNote('Riverdale Minor Ball', 'Fri, Jun 11', 'events@riverdaleball.ca'),
      'We don’t ask food allergies on a team list. Each person coming, or a parent for a child, tells Riverdale Minor Ball their own food needs by Fri, Jun 11: events@riverdaleball.ca. Riverdale Minor Ball will not know unless they do.');
  });
  it('who sends, and the split figure', () => {
    assert.equal(T.list.sendsIt('Jordan Lee'), 'Jordan Lee sends the list.');
    assert.equal(T.list.aHeadCoachSends, 'A head coach sends the list.');
    assert.equal(T.whos.split(86, 46), '86 from families · 46 on team lists');
    assert.equal(T.whos.onList('U13 Ospreys'), 'On U13 Ospreys’ list');
  });
  it('the sponsor window never says why an address is stopped (/legal S6)', () => {
    assert.match(code('lib/club-sponsorship-deal-words.ts'), /barEverywhere: 'FieldLogicHQ can’t email this address\. You can still make the link and give it to them yourself\.'/);
    assert.match(code('lib/unsubscribe-words.ts'), /stop every promotional email from FieldLogicHQ, and offers and invitations that clubs send through FieldLogicHQ, to \$\{email\}/);
  });
});

describe('guards: the session\'s calls', () => {
  it('call 1: the head coach is told when the club finishes editing (Done, the close, Add event), never on an autosave', () => {
    const w = code('components/admin/kit/club/events/EventWindow.tsx');
    assert.match(w, /function tellTeams\(\)/);
    // Two callers: leaving the window (Done editing or the close, through tellTeams) and Add event. None in the autosave.
    assert.equal([...w.matchAll(/tellOfferedTeams\(/g)].length, 2);
    assert.match(w, /if \(teamsSignUp\(r\.event\.signup\)\) tellOfferedTeams\(slug, r\.event\.id\);/);
    // The notice is idempotent: one row per event and team, claimed before anything is sent.
    assert.match(code('lib/club-event-team-list-server.ts'), /from\('club_event_team_notices'\)/);
  });
  it('call 2: after sending only a head coach changes the list; any staff saves a draft', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /if \(\(p\.act !== 'save' \|\| sent \|\| view\.answer === 'not_coming'\) && !p\.capabilities\.isHeadCoach\)/);
  });
  it('call 3: a team list asks only pick-one per-person questions, never health', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /export const teamListQuestions = [\s\S]*?asked === 'per_subject'[\s\S]*?one_choice[\s\S]*?!q\.health/);
    // The window's code (its comments aside) never names a health answer.
    assert.doesNotMatch(code('components/coaches/TeamListWindow.tsx').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /health/i);
  });
  it('call 5: a name the club took off stays off; the team cannot tick it back', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /if \(read\.stored\.get\(key\)\?\.taken_off_at\) continue;/);
    assert.match(code('components/coaches/TeamListWindow.tsx'), /disabled=\{!editable \|\| p\.takenOff\}/);
  });
  it('family contacts reach only staff who see them on the roster (/legal S13)', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /rosterPii/);
  });
  it('a write takes the live season; the read takes the reading resolver', () => {
    const r = code('app/api/coaches/[orgSlug]/teams/[teamId]/club-event-lists/[eventId]/route.ts');
    const post = r.slice(r.indexOf('export const POST'));
    assert.match(post, /resolveLiveCoachTeamContext\(/);
    assert.doesNotMatch(post, /resolveCoachTeamRead\(/);
  });
  it('Remind the coach, at most once a club day; a level-limited member reminds only their own teams', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /orgDayKey\(last\) === orgDayKey\(now\)/);
    assert.match(code('app/api/admin/events/[eventId]/teams/route.ts'), /remindTeam\(org, event\.id, body\.teamId, ctx\.user\.id, ctx\.repGroupIds \?\? null\)/);
    assert.match(code('lib/club-event-team-list-server.ts'), /if \(team && levels && !\(team\.groupId && levels\.includes\(team\.groupId\)\)\) return \{ ok: false, status: 404/);
  });
  it('the bell is an ordinary notice; the schedule row\'s "List not sent" is the standing reminder', () => {
    assert.match(code('lib/notification-labels.ts'), /club_event_team_list:\s+'know',/);
  });
  it('/review: the database holds the head-coach and taken-off rules under the lock, and a team list never comes off whole', () => {
    const sql = code('supabase/migrations/625_a_team_sends_one_list_for_a_club_event.sql');
    assert.match(sql, /if not coalesce\(p_head, false\) and \(p_act <> 'save' or v_s\.state in \('coming', 'not_coming'\)\) then/);
    assert.match(sql, /where club_event_signup_people\.taken_off_at is null;/);
    assert.match(sql, /delete from club_event_signup_people where signup_id = v_s\.id and taken_off_at is null;/);
    assert.match(sql, /check \(kind = 'family' or state in \('saved', 'coming', 'not_coming'\)\)/);
    assert.match(code('lib/club-event-team-list-server.ts'), /p_head: p\.capabilities\.isHeadCoach,/);
    const signup = code('lib/club-event-signup-server.ts');
    assert.match(signup, /export async function takeSignupOff[\s\S]*?\.eq\('kind', 'family'\)\.maybeSingle\(\)/);
  });
  it('/legal S12: the notice says "Reply to tell the club" only when a reply reaches the club', () => {
    const src = code('lib/club-event-team-list-server.ts');
    assert.match(src, /familyReplyPlan\(\{ kind: 'system', clubName: org\.name, clubContact: await clubPublicContact\(org\.id\) \}\)/);
    assert.match(src, /reply\.replyTo \? T\.notice\.replyTell\(org\.name\) : reply\.line/);
    assert.match(src, /replyTo: reply\.replyTo \}/);
    assert.doesNotMatch(T.notice.because('Club', 'Team'), /Reply/);
  });
  it('ruling 59: every sponsor offer send reads the product-wide stop, fail-closed', () => {
    assert.match(code('lib/sponsor-offer-email.ts'), /if \(await isAddressStopped\(to\)\) throw new OfferEmailRefused/);
    assert.match(code('lib/club-sponsorship-deals-server.ts'), /from\('email_address_stops'\)/);
  });
});
