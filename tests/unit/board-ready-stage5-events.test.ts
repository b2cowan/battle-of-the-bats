/**
 * BOARD READY STAGE 5, PART 1 — THE CLUB'S EVENTS PLACE (plan BOARD_READY_PLAN.md §5 Stage 5; round 1 asks 1–3, 9, 19 ruled
 * 2026-11-24; Part 1 Session 1 asks 1–14 ruled 2026-11-27, all A). Proved with the hold OPEN (the seam): who opens it, where it
 * sits, what an event holds and how the list and page say it; and, from the source, the walls the rulings put round it (no email,
 * no Audit log, no public reader, a venue an event uses can't be deleted).
 */
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROLE_DEFAULTS, ALL_CAPABILITY_KEYS } from '../../lib/roles.ts';
import { opensEvents } from '../../lib/club-events-place.ts';
import { roleOpensSentence, whatTheyCanOpen } from '../../lib/member-access.ts';
import { PLAN_CONFIG } from '../../lib/plan-config.ts';
import { shortOrganizationShutdownAreas } from '../../lib/billing-cancellation-policy.ts';
import { clubPlaceAt, clubSheetGroups, eventsEventId, litClubPlace } from '../../lib/admin-kit-nav.ts';
import {
  checkEventDraft, eventMatches, eventDayLine, eventHeadLine, eventRowLead, eventTimeLine, groupEvents, isPastEvent, NO_SIGNUP, OFFERED_EVENT_KINDS,
  type ClubEvent, type ClubEventDraft,
} from '../../lib/club-events.ts';
import { FREE_EVENT } from '../../lib/club-event-price.ts';
import { FREE_PRICE_DRAFT } from '../../lib/club-events.ts';
import { EVENTS_WORDS as W } from '../../lib/club-events-words.ts';
import { inviteChoice } from '../../lib/invite-choices.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgPlan } from '../../lib/types.ts';
import { CLUB_BASE, clubNavFor, RUNS_BOTH, RUNS_NEITHER } from './_club-people.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});
const orgOn = (planId: OrgPlan): EntitlementOrg => ({ planId, subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg);

const DRAFT: ClubEventDraft = {
  name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '', severalDays: false, allDay: false,
  startTime: '18:00', endTime: '22:00', venueId: '00000000-0000-4000-8000-000000000001', shownTo: 'everyone', about: '',
  signupsOn: false, signupSpots: '', signupClosesOn: '', ...FREE_PRICE_DRAFT,
};
const event = (over: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
  startTime: '18:00', endTime: '22:00', venueId: 'v1', location: 'Riverdale Legion Hall', locationAddress: '120 Main St, Riverdale',
  shownTo: 'everyone', about: null, cancelledAt: null, signup: NO_SIGNUP, paid: FREE_EVENT, ...over,
});

describe('who opens Events (round 1 ask 1, Part 1 ask 11)', () => {
  it('the owner, admins, the league admin and the registrar by default; the treasurer, staff and volunteers do not', () => {
    for (const role of ['owner', 'admin', 'league_admin', 'league_registrar'] as const) {
      assert.equal(opensEvents({ role, capabilities: null }, orgOn('club')), true, role);
    }
    for (const role of ['treasurer', 'staff', 'official', 'coach'] as const) {
      assert.equal(opensEvents({ role, capabilities: null }, orgOn('club')), false, role);
    }
    assert.ok(ALL_CAPABILITY_KEYS.includes('module_events'));
    assert.ok(!ROLE_DEFAULTS.treasurer.has('module_events'));
  });
  it('a club gives it to anyone else, and can take it from a default role', () => {
    assert.equal(opensEvents({ role: 'treasurer', capabilities: { module_events: true } }, orgOn('club')), true);
    assert.equal(opensEvents({ role: 'staff', capabilities: { module_events: true } }, orgOn('league')), true);
    assert.equal(opensEvents({ role: 'league_registrar', capabilities: { module_events: false } }, orgOn('club')), false);
  });
  it('rides League Plus and both Club bands; absent on Tournament and Tournament Plus, even for the owner', () => {
    for (const p of ['league', 'club', 'club_large'] as OrgPlan[]) assert.equal(opensEvents({ role: 'owner', capabilities: null }, orgOn(p)), true, p);
    for (const p of ['tournament', 'tournament_plus'] as OrgPlan[]) assert.equal(opensEvents({ role: 'owner', capabilities: null }, orgOn(p)), false, p);
  });
  it('Members lists an Events row after House league; the role guide and the cancellation list name it', () => {
    const rows = whatTheyCanOpen({ role: 'owner', capabilities: null }, orgOn('club')).map(r => r.label);
    assert.ok(rows.indexOf('Events') === rows.indexOf('House league') + 1, rows.join(', '));
    // Club seats Stage 3 (3B): the guide's cells are the invite choices' starting sets (any switch changes in Manage).
    assert.equal(inviteChoice('league_registrar')?.guide.events, '✓');
    assert.equal(inviteChoice('treasurer')?.guide.events, '—');
    assert.ok(shortOrganizationShutdownAreas(PLAN_CONFIG.club).includes('Events'));
  });
});

describe('where Events sits (Part 1 ask 12)', () => {
  const programs = (nav: ReturnType<typeof clubNavFor>) => nav.groups.find(g => g.key === 'programs')?.places.map(p => p.key) ?? [];
  it('in Programs after House league when house league runs', () => {
    assert.deepEqual(programs(clubNavFor('owner', RUNS_BOTH)).slice(0, 3), ['rep-teams', 'house-league', 'events']);
  });
  it('in House league’s place after Rep teams before a season exists, never under "Also on your plan"', () => {
    const nav = clubNavFor('owner', RUNS_NEITHER);
    assert.deepEqual(programs(nav).slice(0, 2), ['rep-teams', 'events']);
    assert.ok(!(nav.groups.find(g => g.key === 'also')?.places ?? []).some(p => p.key === 'events'));
  });
  it('the registrar: House league, then Events, and house league keeps the phone bar (Events never takes a bar slot)', () => {
    const nav = clubNavFor('league_registrar', RUNS_NEITHER);
    assert.deepEqual(programs(nav), ['house-league', 'events']);
    assert.ok(nav.phone.tabs.some(t => t.key === 'house-league'), 'house league keeps its slot');
    assert.ok(!nav.phone.tabs.some(t => t.key === 'events') && !(nav.phone.tiles ?? []).some(t => t.key === 'events'));
  });
  it('on a phone it is a More sheet row under Programs', () => {
    for (const role of ['owner', 'admin', 'league_admin', 'league_registrar'] as const) {
      const nav = clubNavFor(role, RUNS_BOTH);
      const sheet = clubSheetGroups(nav.groups, nav.phone);
      assert.ok(sheet.find(g => g.key === 'programs')?.places.some(p => p.key === 'events'), role);
    }
  });
  it('the bar names the list (no tab row) and an event one level down, "← Events"', () => {
    const access = { canUse: () => true, seasonAccess: null, orgTabs: null, runsRepTeams: true, hasPayouts: false, opensFamilies: false, opensEvents: true };
    const list = clubPlaceAt(`${CLUB_BASE}/events`, CLUB_BASE, access);
    assert.equal(list?.title, 'Events');
    assert.equal(list?.tabs.length, 1, 'one tab draws no row (N11)');
    const one = clubPlaceAt(`${CLUB_BASE}/events/abc`, CLUB_BASE, access);
    assert.deepEqual(one?.back, { href: `${CLUB_BASE}/events`, label: 'Events' });
    assert.equal(clubPlaceAt(`${CLUB_BASE}/events`, CLUB_BASE, { ...access, opensEvents: false }), null, 'not theirs: the club’s name');
    assert.equal(eventsEventId(`${CLUB_BASE}/events/abc`, CLUB_BASE), 'abc');
    assert.equal(litClubPlace(`${CLUB_BASE}/events/abc`, CLUB_BASE, null), 'events');
  });
});

describe('what an event holds, and when it is whole (round 1 ask 2; Part 1 asks 6, 8, 9)', () => {
  it('a plain event is whole', () => {
    const r = checkEventDraft(DRAFT);
    assert.ok(r.ok);
    assert.equal(r.ok && r.value.endsOn, '2027-06-26', 'one day: the last day is the first');
  });
  it('Part 1 offers Banquet, AGM and Other only; a stored later kind keeps itself on edit', () => {
    assert.deepEqual([...OFFERED_EVENT_KINDS], ['banquet', 'agm', 'other']);
    assert.ok(!checkEventDraft({ ...DRAFT, kind: 'camp' }).ok);
    // Stage 7 (mig 660): a stored camp keeps its kind on edit, and is whole by its sessions (it has no typed day or time).
    const kept = checkEventDraft({ ...DRAFT, kind: 'camp' }, { allowKind: 'camp' });
    assert.ok(!kept.ok && !kept.errors.kind && !!kept.errors.sessions, 'the kind is kept; a camp needs a session');
  });
  it('a start time or All day is required; the end is optional; an end before the start is held in the ruled words', () => {
    const noStart = checkEventDraft({ ...DRAFT, startTime: '', endTime: '' });
    assert.equal(!noStart.ok && noStart.errors.startTime, 'Choose a start time, or tick All day.');
    assert.ok(checkEventDraft({ ...DRAFT, endTime: '' }).ok);
    const backwards = checkEventDraft({ ...DRAFT, startTime: '22:00', endTime: '18:00' });
    assert.equal(!backwards.ok && backwards.errors.endTime, 'The end needs to be after the start. For an evening past midnight, leave the end blank.');
    const allDay = checkEventDraft({ ...DRAFT, allDay: true, startTime: '', endTime: '' });
    assert.ok(allDay.ok && allDay.value.startTime === null && allDay.value.endTime === null);
  });
  it('several days: a first and a last day after it, one time for every day', () => {
    assert.ok(checkEventDraft({ ...DRAFT, severalDays: true, startsOn: '2027-06-12', endsOn: '2027-06-13' }).ok);
    assert.ok(!checkEventDraft({ ...DRAFT, severalDays: true, startsOn: '2027-06-12', endsOn: '2027-06-12' }).ok);
    assert.ok(!checkEventDraft({ ...DRAFT, severalDays: true, startsOn: '2027-06-12', endsOn: '' }).ok);
  });
  it('a name, a real day, a venue and an audience are required; Shown to is Everyone or Club staff', () => {
    assert.ok(!checkEventDraft({ ...DRAFT, name: '  ' }).ok);
    assert.ok(!checkEventDraft({ ...DRAFT, startsOn: '2027-02-30' }).ok);
    assert.ok(!checkEventDraft({ ...DRAFT, venueId: '' }).ok);
    assert.ok(!checkEventDraft({ ...DRAFT, shownTo: 'families' }).ok, '"Our families" waits for the family app (ask 3)');
    assert.ok(checkEventDraft({ ...DRAFT, shownTo: 'staff' }).ok);
  });
});

describe('the list over time (Part 1 ask 13) and how it says an event (asks 1, 2)', () => {
  it('past the day after its last day; listed under its first day’s month; past months newest first', () => {
    assert.equal(isPastEvent(event({ endsOn: '2027-06-26' }), '2027-06-26'), false, 'its last day is still coming');
    assert.equal(isPastEvent(event({ endsOn: '2027-06-26' }), '2027-06-27'), true);
    const g = groupEvents([
      event({ id: 'a', startsOn: '2027-05-01', endsOn: '2027-05-01' }),
      event({ id: 'b', startsOn: '2027-04-30', endsOn: '2027-05-02' }),
      event({ id: 'c', startsOn: '2026-09-12', endsOn: '2026-09-12' }),
      event({ id: 'd', startsOn: '2026-09-22', endsOn: '2026-09-22' }),
      event({ id: 'e', startsOn: '2027-03-20', endsOn: '2027-03-20' }),
    ], '2027-04-12');
    assert.deepEqual(g.coming.map(m => [m.label, m.events.map(e => e.id)]), [['April 2027', ['b']], ['May 2027', ['a']]]);
    assert.deepEqual(g.past.map(m => [m.label, m.events.map(e => e.id)]), [['March 2027', ['e']], ['September 2026', ['d', 'c']]]);
    assert.equal(g.pastCount, 3);
  });
  it('the row’s lead, as drawn', () => {
    assert.deepEqual(eventRowLead(event({ startsOn: '2027-04-21', endsOn: '2027-04-21', startTime: '19:00', endTime: '20:30' })), { day: 'Wed, Apr 21', sub: '7:00–8:30 p.m.' });
    assert.deepEqual(eventRowLead(event({ startsOn: '2027-05-01', endsOn: '2027-05-01', startTime: '10:00', endTime: '13:00' })), { day: 'Sat, May 1', sub: '10:00 a.m.–1:00 p.m.' });
    assert.deepEqual(eventRowLead(event({ startsOn: '2027-06-12', endsOn: '2027-06-13', startTime: '09:00', endTime: '16:00' })), { day: 'Jun 12–13', sub: '9:00 a.m.–4:00 p.m.' });
    assert.deepEqual(eventRowLead(event({ startsOn: '2027-09-21', endsOn: '2027-09-21', startTime: '19:00', endTime: null })), { day: 'Tue, Sep 21', sub: '7:00 p.m.' });
    assert.deepEqual(eventRowLead(event({ startsOn: '2027-03-20', endsOn: '2027-03-20', allDay: true, startTime: null, endTime: null })), { day: 'Sat, Mar 20', sub: 'All day' });
  });
  it('the list’s search: name, venue and kind in words, any case, accents ignored', () => {
    const banquet = event({ name: 'Year-end banquet', location: 'Café Lakeshore Hall', kind: 'banquet' });
    assert.ok(eventMatches(banquet, 'BANQUET'));
    assert.ok(eventMatches(banquet, 'cafe lakeshore'));
    assert.ok(eventMatches(banquet, '  year-end  '.trim()));
    assert.ok(eventMatches(event({ name: 'Spring meeting', kind: 'agm' }), 'agm'));
    assert.ok(eventMatches(banquet, ''));
    assert.ok(!eventMatches(banquet, 'camp'));
  });
  it('the page’s When and the bar’s line, as drawn', () => {
    const banquet = event();
    assert.equal(eventDayLine(banquet), 'Sat, Jun 26, 2027');
    assert.equal(eventTimeLine(banquet), '6:00–10:00 p.m.');
    const two = event({ kind: 'other', startsOn: '2027-06-12', endsOn: '2027-06-13', startTime: '09:00', endTime: '16:00' });
    assert.equal(eventDayLine(two), 'Sat, Jun 12 – Sun, Jun 13, 2027');
    assert.equal(eventTimeLine(two), '9:00 a.m.–4:00 p.m. each day');
    assert.equal(eventHeadLine(banquet), 'Banquet · Sat, Jun 26, 2027');
    assert.equal(eventHeadLine(two), 'Other · Jun 12–13, 2027');
    assert.equal(W.cardTitle.agm, 'About the AGM');
    assert.equal(W.cardTitle.other, 'About the event');
  });
});

describe('the walls the rulings put round Events (asks 4, 9, 10, 14; /legal)', () => {
  const files = [...walk('lib').filter(f => /club-events/.test(f)), ...walk('app/api/admin/events'), ...walk('components/admin/kit/club/events')];
  it('sends no email and writes nothing to the Audit log, but for the three doors Part 3 named', () => {
    // Part 3 Session 3B: ruling 11 (the cancel and put-back notices to the people signed up, at the club's press), 3B
    // question 3 (Send the link again) and ruling 5 (the health export, logged first). Nothing else in Events emails or logs.
    const named = new Map([
      ['app/api/admin/events/[eventId]/cancel/route.ts', /sendEventNotices\(/],
      ['app/api/admin/events/[eventId]/signups/[signupId]/route.ts', /sendLinkAgain\(/],
      // Session 4B (ruling 4): the club sends a family its receipt again, at its press.
      ['app/api/admin/events/[eventId]/signups/[signupId]/receipt/route.ts', /resendEventReceipt\(/],
      ['app/api/admin/events/[eventId]/signups/health/route.ts', /writeOrgAuditFirst\(ctx\.org\.id, ctx\.user\.id, null, HEALTH_EXPORT_ACTION, \{ eventId: event\.id \}\)/],
      // Board Ready Stage 7 Session 3 (C8, C9, C3): a camp's doors email the family at the club's press (accepted, not accepted,
      // a spot offered, the link again, a session cancelled or back on) and log the press, each through the held camp module.
      ['app/api/admin/events/[eventId]/camp-signups/route.ts', /campClubAdd\(/],
      ['app/api/admin/events/[eventId]/camp-signups/rows/[rowId]/route.ts', /campClubDecide\(/],
      ['app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/route.ts', /campClubSendLink\(/],
      ['app/api/admin/events/[eventId]/sessions/[sessionId]/route.ts', /campClubSessionCancel\(/],
      // A family's camp file, opened by the club: logged before the link is made (the held camp module).
      ['app/api/admin/events/[eventId]/camp-signups/signups/[signupId]/files/[fileId]/route.ts', /openCampFile\(/],
      // Session 5 (C12b): putting an instructor on a camp invites them by one email, and sending it again is the club's press;
      // both log the press, through the held staff module.
      ['app/api/admin/events/[eventId]/camp-staff/route.ts', /addCampStaff\(/],
      ['app/api/admin/events/[eventId]/camp-staff/[staffId]/route.ts', /resendCampInvite\(/],
    ]);
    for (const f of files) {
      const said = named.get(f);
      if (said) { assert.match(code(f), said, f); continue; }
      assert.doesNotMatch(code(f), /sendEmail|sendClubEmail|resend|writeOrgAudit|org_audit_log|sendEventNotices|sendLinkAgain|sendSignupConfirmation/i, f);
    }
  });
  it('nothing public reads club_events in Part 1 (a Club staff event never reaches a public page)', () => {
    const readers = ['app', 'lib', 'components'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && /from\('club_events'\)/.test(read(f)));
    // Board Ready Stage 7 Session 4: a camp's money reads its own camp's name, days and rest-due day by id, off a sign-up already on it.
    // Session 6 (mig 677): the reminder claims its own camp's day (rest_reminded_on) by id, for the club only.
    assert.deepEqual(readers.sort(), ['lib/club-camp-mail.ts', 'lib/club-camp-money-server.ts', 'lib/club-camp-refund-server.ts', 'lib/club-camp-reminder-server.ts', 'lib/club-events-server.ts', 'lib/venue-library-server.ts']);
  });
  it('a venue an event uses is kept (Archive, never Delete), and a rename reaches an upcoming event', () => {
    const lib = code('lib/venue-library-server.ts');
    assert.match(lib, /head\('club_events'\)/);
    assert.match(lib, /return event\.count \? 'event' : null;/);
    assert.match(lib, /from\('club_events'\)\.update\(/);
    assert.match(code('app/api/admin/org/venues/route.ts'), /hold === 'event'/);
  });
  it('the Events add-a-venue door is the library’s one add, behind requireEvents, and only adds', () => {
    const route = code('app/api/admin/events/venues/route.ts');
    assert.match(route, /requireEvents\(req\)/);
    assert.match(route, /addLibraryVenue\(gate\.ctx\.org\.id,/);
    assert.match(route, /body\.action !== 'save-venue'/);
    assert.match(code('app/api/admin/org/venues/route.ts'), /addLibraryVenue\(orgId, data\)/);
  });
  it('Delete asks first (Keep it · Delete the event) and the list says "Event deleted."', () => {
    const page = code('components/admin/kit/club/events/EventPage.tsx');
    assert.match(page, /kind="question"/);
    assert.match(page, /W\.page\.keep/);
    assert.equal(W.page.keep, 'Keep it');
    assert.equal(W.page.deleteGo, 'Delete the event');
    assert.equal(W.toast.deleted, 'Event deleted.');
    assert.equal(W.toast.added, 'Event added.');
  });
  it('the window uses the shared date and time fields and the About it helper is /legal’s', () => {
    const win = code('components/admin/kit/club/events/EventWindow.tsx');
    assert.match(win, /<DateInput /);
    assert.match(win, /<TimeInput /);
    assert.equal(W.window.aboutHint, 'Don’t write a child’s name or health details here.');
    assert.equal(W.window.addGo, 'Add event');
  });
});

describe('Part 3 Session 4 step 3: the invite sentence names Events for the two roles that open it by default', () => {
  it("the league admin and the registrar are told they open the club's events; every plan with house league carries Events", () => {
    for (const role of ['league_admin', 'league_registrar'] as const) {
      assert.ok(ROLE_DEFAULTS[role].has('module_events'), role);
      assert.match(roleOpensSentence(role), /the club's events/, role);
    }
    for (const plan of Object.values(PLAN_CONFIG)) {
      if (plan.moduleEntitlements.includes('module_house_league')) assert.ok(plan.moduleEntitlements.includes('module_events'), JSON.stringify(plan.moduleEntitlements));
    }
  });
});
