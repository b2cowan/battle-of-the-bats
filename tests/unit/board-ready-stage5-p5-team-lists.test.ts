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
  it('a priced event takes team lists (Session 3 part 1): the window refuses nothing for the price', () => {
    for (const who of ['team', 'both', 'family'] as const) {
      const priced = checkEventDraft({ ...DRAFT, signupWho: who, priceKind: 'one', price: '10.00' });
      assert.ok(priced.ok, `a priced event keeps Who signs up = ${who}`);
    }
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
    // Part 3 (mig 638): a billed list's change saves as a draft for any staff too; only a head coach sends it.
    assert.match(code('lib/club-event-team-list-server.ts'), /if \(\(p\.act !== 'save' \|\| \(sent && !view\.change\) \|\| view\.answer === 'not_coming'\) && !p\.capabilities\.isHeadCoach\)/);
  });
  it('call 3: a team list asks only pick-one per-person questions, never health', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /export const teamListQuestions = [\s\S]*?asked === 'per_subject'[\s\S]*?one_choice[\s\S]*?!q\.health/);
    // The window's code (its comments aside) never names a health answer.
    assert.doesNotMatch(code('components/coaches/TeamListWindow.tsx').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /health/i);
  });
  it('call 5: a name the club took off stays off; the team cannot tick it back', () => {
    assert.match(code('lib/club-event-team-list-server.ts'), /if \(read\.stored\.get\(key\)\?\.taken_off_at\) continue;/);
    // Part 3: a name asked off is locked for staff who cannot send (asked rows wait for the club), as a taken-off name is for all.
    const win = code('components/coaches/TeamListWindow.tsx');
    assert.match(win, /const locked = !editable \|\| p\.takenOff \|\|/);
    assert.match(win, /disabled=\{locked\}/);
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
  it('two presses of Remind the coach at once send once: the day is claimed on the reminder just read, before anything sends', () => {
    const src = code('lib/club-event-team-list-server.ts');
    const body = src.slice(src.indexOf('export async function remindTeam('), src.indexOf('export type ClubTeamPerson'));
    const claim = body.indexOf("last ? claim.eq('reminded_at', last) : claim.is('reminded_at', null)");
    assert.ok(claim > 0 && claim < body.indexOf('await tellTeam('));
    assert.match(body, /if \(!mine\?\.length\) return \{ ok: false, status: 409/);
    assert.match(body, /up\?\.code === '23505'\) return \{ ok: false, status: 409/);
    assert.doesNotMatch(body, /\.upsert\(/);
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

describe('Session 3 part 1: a team is billed when its priced list is sent (mig 628; rulings 38, 47, 55)', () => {
  const sql = code('supabase/migrations/628_a_team_is_billed_for_a_club_event.sql');
  it('the free-only rule and the price check in the send function are gone', () => {
    assert.match(sql, /drop constraint if exists club_events_team_lists_free;/);
    assert.doesNotMatch(sql.slice(sql.indexOf('create or replace function public.club_event_team_list_set')), /price_kind <> 'free'\s*\n?\s*or now\(\)/);
    assert.doesNotMatch(code('lib/club-event-team-list-server.ts'), /!isPriced\(/);
    assert.doesNotMatch(code('lib/club-events.ts'), /teamsFree/);
  });
  it('the bill is an event payment record carrying the team, with no contact and no rail (ruling 55)', () => {
    assert.match(sql, /add column if not exists team_name text/);
    assert.match(sql, /club_event_payments_team_shape[\s\S]*rail is null and contact_email is null and due_on is not null/);
    assert.match(sql, /insert into club_event_payments \([\s\S]*rep_team_id, team_name, due_on\)/);
    // It is NOT an allocation.
    assert.doesNotMatch(sql, /rep_allocation/);
  });
  it('the hold timer never reaches a team bill: held_until is pinned by a trigger (no 581/594 function replaced)', () => {
    assert.match(sql, /if new\.team_name is not null then new\.held_until := timestamptz '2999-12-31/);
    assert.match(sql, /create trigger club_event_team_bill_keeps_hold before insert or update on public\.club_event_payments/);
    assert.doesNotMatch(sql, /create or replace function public\.club_event_(holds_release|move|signup_sweep)/);
  });
  it('the tax is worked once on the total, inside it, as a family\'s is; the bill is written once, in the event\'s lock', () => {
    assert.match(sql, /v_tax := club_event_tax_inside\(v_total, v_bp\)/);
    assert.match(sql, /select \* into v_event from club_events e where e\.id = p_event and e\.org_id = p_org for update/);
    assert.match(sql, /exists \(select 1 from club_event_payments m where m\.signup_id = v_s\.id\)[\s\S]*ES067/);
  });
  it('the server hands a send the rate and refund words and words the three new refusals', () => {
    const srv = code('lib/club-event-team-list-server.ts');
    assert.match(srv, /p\.act === 'send'[\s\S]*paidPlaceArgs\(p\.orgId\)[\s\S]*useEventWords: refundSourceShows\(p\.org, 'event'\)/);
    for (const c of ['ES067', 'ES013', 'ES014']) assert.match(srv, new RegExp(`error\\.code === '${c}'`));
  });
});

describe('Session 3 part 1: /review 2026-12-10 fixes', () => {
  const sql = code('supabase/migrations/628_a_team_is_billed_for_a_club_event.sql');
  it('only a SEND bills: a save of an already-sent list never writes or refuses over a bill', () => {
    assert.match(sql, /if p_act = 'send' and v_s\.state <> 'coming' and v_event\.price_kind <> 'free' then/);
  });
  it('the total the page showed is checked whatever the total is now (a family\'s way, mig 594)', () => {
    assert.match(sql, /if p_act = 'send' and v_s\.state <> 'coming' and p_bill \? 'expectTotal'/);
  });
  it('part 4: cancel no longer refuses a team bill — it reaches the cancel function, which ends the team lists with it', () => {
    const srv = code('lib/club-event-refund-server.ts');
    assert.doesNotMatch(srv, /TEAM_BILL_WORDS\.cancelBilled/);
    assert.match(srv, /rpc\('club_event_paid_cancel'/);
  });
  it('a card club that takes team lists still asks how teams pay, and a Club staff team event shows its price', () => {
    const pb = code('components/admin/kit/club/events/PriceBlock.tsx');
    assert.match(pb, /\(!card \|\| teams\) && !draft\.howToPay\.trim\(\)/);
    assert.match(code('components/admin/kit/club/events/EventWindow.tsx'), /const pricing = paidOn && \(draft\.shownTo === 'everyone' \|\| staffEvent\) && draft\.signupsOn/);
  });
});
