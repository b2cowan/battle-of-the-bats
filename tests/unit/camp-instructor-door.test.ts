/**
 * THE INSTRUCTOR'S DOOR (owner 2026-12-22, after walk §717 E: Priya signed in and Today showed her nowhere to go). A camp
 * instructor holds no club membership, so the only ways to My sessions were the invite's one-time redirect and a typed address.
 * Now Today's "Your places" (and the Workspaces menu, from the same list) carries one card per club, from the moment they accept
 * until their access ends. This holds:
 *   1. the RULE, run — which lines give a card, one card per club, the camps named on it;
 *   2. the read — accepted, live instructor lines of this person only, behind the camps switch;
 *   3. the card — its kind, words and door, and that it carries no orgId / orgSlug (so no club bell, club work or Scores);
 *   4. a door, not a workspace — sign-in, the suspended page, the start pages and the nav leave it out, and sign-in returns an
 *      instructor to their page when they were sent to sign in from it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { instructorCampsByOrg, type PlaceLine, type PlaceSession } from '../../lib/club-camp-staff.ts';
import { WORKSPACE_KIND_LABEL, isOwnWorkspace } from '../../lib/workspace-labels.ts';
import { inboxReach } from '../../lib/inbox-reach.ts';
import { todayReach } from '../../lib/today-reach.ts';
import { chooseLoginDestination } from '../../lib/login-destination.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

const line = (id: string, org: string, name: string, cancelled: string | null = null): PlaceLine =>
  ({ id, org_id: org, club_events: { name, cancelled_at: cancelled } });
const sess = (staff: string, days: string[], cancelled: string | null = null): PlaceSession =>
  ({ staff_id: staff, club_event_sessions: { days, cancelled_at: cancelled } });

describe('the card rule, run', () => {
  const today = '2026-12-22';
  it('shows from acceptance, before the list opens (a session weeks away)', () => {
    assert.deepEqual([...instructorCampsByOrg([line('a', 'o1', 'Week camp')], [sess('a', ['2027-01-18', '2027-01-19'])], today)], [['o1', ['Week camp']]]);
  });
  it('still shows the day after the last day, and is gone the day after that', () => {
    const l = [line('a', 'o1', 'Camp')];
    assert.equal(instructorCampsByOrg(l, [sess('a', ['2026-12-21'])], today).size, 1);
    assert.equal(instructorCampsByOrg(l, [sess('a', ['2026-12-20'])], today).size, 0);
  });
  it('gives no card for a cancelled camp, a cancelled session, or a line with no session yet', () => {
    assert.equal(instructorCampsByOrg([line('a', 'o1', 'Camp', '2026-12-01')], [sess('a', ['2027-01-18'])], today).size, 0);
    assert.equal(instructorCampsByOrg([line('a', 'o1', 'Camp')], [sess('a', ['2027-01-18'], '2026-12-01')], today).size, 0);
    assert.equal(instructorCampsByOrg([line('a', 'o1', 'Camp')], [], today).size, 0);
  });
  it('one card per club, naming each live camp once, in order; a second club gets its own', () => {
    const got = instructorCampsByOrg(
      [line('a', 'o1', 'Spring clinic'), line('b', 'o1', 'Instructor walk camp'), line('c', 'o1', 'Old camp'), line('d', 'o2', 'Other club camp')],
      [sess('a', ['2027-03-01']), sess('b', ['2026-12-22']), sess('b', ['2027-01-18']), sess('c', ['2026-11-01']), sess('d', ['2027-02-01'])],
      today);
    assert.deepEqual([...got], [['o1', ['Instructor walk camp', 'Spring clinic']], ['o2', ['Other club camp']]]);
  });
});

describe('the read', () => {
  const places = code('lib/club-camp-instructor-places.ts');
  it('asks the camps switch first and reads only this person\'s accepted, live instructor lines', () => {
    assert.match(places, /if \(!campsOpen\(\)\) return \[\];/);
    assert.match(places, /\.eq\('user_id', userId\)\.eq\('kind', 'instructor'\)\.not\('accepted_at', 'is', null\)\.is\('removed_at', null\)/);
    assert.match(places, /instructorCampsByOrg\(lines, sessions, tournamentToday\(now\)\)/);
  });
  it('stays light: never the instructor page\'s server module', () => {
    assert.doesNotMatch(places, /club-camp-instructor-server/);
    assert.match(code('lib/user-contexts.ts'), /from '\.\/club-camp-instructor-places'/);
    assert.doesNotMatch(code('lib/user-contexts.ts'), /club-camp-instructor-server/);
  });
});

describe('the card', () => {
  const contexts = code('lib/user-contexts.ts');
  const start = contexts.indexOf('for (const place of instructorPlaces)');
  const card = contexts.slice(start, contexts.indexOf('const fanContext'));
  it('is one per club, names the club and its camps, says Instructor and opens My sessions', () => {
    assert.ok(start > 0);
    assert.match(card, /kind: 'camp_instructor'/);
    assert.match(card, /title: place\.orgName/);
    assert.match(card, /subtitle: joinWithAnd\(place\.camps\)/);
    assert.match(card, /badgeLabel: 'Instructor'/);
    assert.match(card, /destination: instructorPath\(place\.orgSlug\)/);
    assert.equal(WORKSPACE_KIND_LABEL.camp_instructor, 'My sessions');
  });
  it('carries no orgId or orgSlug, so the club bell and Today\'s club work never reach an instructor by it', () => {
    assert.doesNotMatch(card, /\borgId:/);
    assert.doesNotMatch(card, /\borgSlug:/);
    const ctx = [{ kind: 'camp_instructor', id: 'camp-instructor:x', destination: '/uat-rep-club/instructor' }];
    assert.deepEqual(inboxReach(ctx).orgIds, []);
    assert.deepEqual(todayReach(ctx), { staffOrgs: [], officials: [], coaches: [] });
  });
  it('is pushed after the zero-context claimable scan, and a failed read costs the card, never the sign-in', () => {
    assert.ok(start > contexts.indexOf('if (contexts.length === 0)'));
    assert.match(contexts, /readInstructorPlaces\(user\.id\)\.catch\(err => \{/);
  });
});

describe('a door, not a workspace', () => {
  it('isOwnWorkspace leaves out only the instructor card', () => {
    assert.equal(isOwnWorkspace({ kind: 'camp_instructor' }), false);
    for (const kind of ['organization', 'tournament_official', 'coaches_basic', 'coaches_premium', 'house_league_coach'] as const) {
      assert.equal(isOwnWorkspace({ kind }), true, kind);
    }
  });
  it('sign-in, the suspended page, the start pages and the nav all ask it', () => {
    assert.match(code('lib/auth-destination.ts'), /\}\)\)\.filter\(isOwnWorkspace\);/);
    assert.match(code('app/(consumer)/auth/suspended/page.tsx'), /\.filter\(isOwnWorkspace\);\n\s*if \(contexts\.length > 0\) redirect\('\/discover'\);/);
    assert.match(code('lib/start-door-server.ts'), /getUserAccessContextsCached\(user\.id, user\.email\)\)\.filter\(isOwnWorkspace\);/);
    assert.match(code('components/consumer/ConsumerNav.tsx'), /workspaces\.some\(isOwnWorkspace\) \|\| !!adminHref \|\| isCoach/);
  });
  it('sign-in returns an instructor (no workspace) to their page, and still never to a page that could bounce them', () => {
    assert.equal(chooseLoginDestination({ next: '/uat-rep-club/instructor', destination: '/discover', hasWorkspace: false }), '/uat-rep-club/instructor');
    assert.equal(chooseLoginDestination({ next: '/uat-rep-club/scorekeeper', destination: '/discover', hasWorkspace: false }), '/discover');
    assert.equal(chooseLoginDestination({ next: '/uat-rep-club/instructor/x', destination: '/discover', hasWorkspace: false }), '/discover');
    assert.equal(chooseLoginDestination({ next: '/uat-rep-club/instructor', destination: '/auth/suspended', hasWorkspace: false }), '/auth/suspended');
  });
});
