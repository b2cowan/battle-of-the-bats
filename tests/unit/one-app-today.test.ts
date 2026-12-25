import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { todayReach } from '../../lib/today-reach.ts';
import { prepOutstanding } from '../../lib/coach-overview.ts';
import { toGameStatus, isToScore } from '../../lib/scorekeeper-buckets.ts';
import { chooseLoginDestination, APP_TODAY_PATH } from '../../lib/login-destination.ts';
import { readCode, functionBody } from './_source-code.ts';

/**
 * Today (One app R1, Session 1): one "Needs you" list across every hat, then what is next. These pin which places are asked
 * (two clubs, two roles), that each is asked through its own gate, that nothing on it is a fact of its own, and where the
 * app opens.
 */
const ctx = (kind: string, orgSlug: string, extra: Record<string, unknown> = {}) =>
  ({ kind, orgSlug, orgId: `id-${orgSlug}`, destination: `/${orgSlug}/x`, ...extra });

describe('which hats Today asks', () => {
  it('an admin in one club and a coach in another: that club’s staff work, and the other club’s teams', () => {
    const reach = todayReach([ctx('organization', 'milton'), ctx('coaches_premium', 'oakville'), ctx('fan', 'burlington')]);
    assert.deepEqual(reach.staffOrgs, ['milton']);
    assert.deepEqual(reach.coaches, [{ orgId: 'id-oakville', orgSlug: 'oakville' }]);
    assert.deepEqual(reach.officials, []);
  });

  it('a scorekeeper is asked on their own screen’s address', () => {
    const reach = todayReach([ctx('tournament_official', 'milton', { destination: '/milton/scorekeeper' })]);
    assert.deepEqual(reach.officials, [{ orgSlug: 'milton', home: '/milton/scorekeeper' }]);
    assert.deepEqual(reach.staffOrgs, []);
  });

  it('a follower, a removed person and a paused club ask nothing', () => {
    assert.deepEqual(todayReach([ctx('fan', 'milton')]), { staffOrgs: [], officials: [], coaches: [] });
    assert.deepEqual(todayReach([]), { staffOrgs: [], officials: [], coaches: [] });
    assert.deepEqual(todayReach([ctx('coaches_premium', 'milton', { paused: 'plan' })]).coaches, []);
  });

  it('a coach of two teams in one club asks that club once', () => {
    assert.equal(todayReach([ctx('coaches_premium', 'milton', { id: 'a' }), ctx('coaches_premium', 'milton', { id: 'b' })]).coaches.length, 1);
  });
});

describe('each place is asked through its own gate', () => {
  const today = readCode('lib/today.ts');
  // Since Session 3 a coach's events and the tournament days are Schedule's rows (ONE LIST, ruling 7): read there, and
  // Today takes the first of them. The gates below are pinned where they now live.
  const schedule = readCode('lib/my-schedule.ts');

  it('a club’s counts come through that club’s role gate, by its own address', () => {
    // The role gate is asked once per club per Today load, shared by "This morning" and Schedule's club events.
    assert.match(schedule, /const ownRoleGate: RoleGate = orgSlug => getAuthContextWithRole\(\{ orgSlug, requireOrgSlug: true \}\);/);
    assert.match(functionBody(today, 'clubNeeds'), /const ctx = await roleGate\(orgSlug\);/);
    assert.match(functionBody(today, 'readToday'), /const roleGate = sharedRoleGate\(\);/);
    assert.match(functionBody(schedule, 'tournamentScope'), /getAuthContextWithScope\(\{ orgSlug, requireOrgSlug: true \}\)/);
    // Today's tournament worklist reads the scope Schedule's tournament days already read, never a second gate.
    assert.match(functionBody(schedule, 'tournamentDays'), /const scope = await tournamentScope\(orgSlug, asScorekeeper\);/);
    assert.match(functionBody(today, 'readToday'), /week\.tournaments\.map\(t => quietly\(`events \$\{t\.orgSlug\}`, \(\) => tournamentWork\(t, today\)/);
  });

  it('a refused gate adds nothing', () => {
    assert.match(functionBody(today, 'clubNeeds'), /if \(!ctx\) return NO_NEEDS;/);
    assert.match(functionBody(schedule, 'tournamentScope'), /if \(!ctx\) return null;/);
    assert.match(functionBody(schedule, 'tournamentDays'), /if \(!scope\) return TOURNAMENT_NONE;/);
    assert.match(functionBody(schedule, 'readMySchedule'), /tournaments: \[\.\.\.days, \.\.\.scoring\]\.flatMap\(t => \(t\.work \? \[t\.work\] : \[\]\)\)/);
  });

  it('a coach’s teams wait behind the portal’s own gate, so a required two-step is honoured there too', () => {
    const coach = functionBody(schedule, 'repCoach');
    const gate = coach.indexOf('getAuthContext({ orgSlug, requireOrgSlug: true })');
    assert.ok(gate > 0 && gate < coach.indexOf('getCoachingAssignmentsForUser('), 'gate asked before anything is read');
  });

  it('a coach’s events are read as the portal reads them: its season, with tournament games brought up to date first', () => {
    const team = functionBody(schedule, 'repTeam');
    assert.match(team, /getActiveRepProgramYear\(a\.teamId, \{ strict: true \}\)/);
    const sync = team.indexOf('syncTournamentGameMirrorSafely(');
    assert.ok(sync > 0 && sync < team.indexOf('getRepTeamEvents('), 'synced before the events are read');
  });

  it('a coach’s teams are their live coaching seats, and a coach who cannot see the schedule is shown none of it', () => {
    assert.match(functionBody(schedule, 'repCoach'), /getCoachingAssignmentsForUser\(orgId, userId\)/);
    assert.match(functionBody(schedule, 'repTeam'), /if \(!canViewSchedule\(a\.capabilities\)\) return/);
  });

  it('the attendance count shows only to a coach who can mark attendance; the lineup only to one who builds lineups', () => {
    assert.match(functionBody(schedule, 'repTeam'), /a\.capabilities\.attendance && events\.length \? await eventHeadcounts\(/);
    assert.match(functionBody(today, 'teamWork'), /a\.capabilities\.lineups && nextIsGame/);
    assert.match(functionBody(today, 'coachActions'), /isRepGame\(e\) && a\.capabilities\.lineups/);
  });

  it('the lead card’s doors follow the coached event that leads Next, not the game-day window’s "next" (3F)', () => {
    // A game with its result saved leaves Next at once; its doors must not stay behind on it while the next row shows bare.
    const read = functionBody(today, 'readToday');
    assert.match(read, /const coachedEvent = new Map<[^>]+>\(\[\.\.\.coachTeams, \.\.\.\(later\?\.read\.coachTeams \?\? \[\]\)\]\.flatMap\(t => t\.events\.map\(e => \[`ev:\$\{e\.id\}`, \{ t, e \}\]\)\)\);/);
    assert.match(read, /i === 0 && r\.state !== 'noScore' \? leadDoors\(r\) : \[\]/);
    assert.doesNotMatch(read, /coaching\[i\]\.next/);
  });

  it('organizer work needs the Tournaments door; scoring needs the scorekeeper’s job', () => {
    const t = functionBody(schedule, 'tournamentScope');
    assert.match(t, /canOpenModule\(ctx, ctx\.org, 'module_tournaments'\)/);
    assert.match(t, /canScore\(ctx\.role, ctx\.capabilities\)/);
  });

  it('nothing on Today is a count of its own: every one is read by the function its screen reads', () => {
    for (const reader of ['readClubBrief(', 'readAttentionSummary(', 'tournamentWorklistCounts(', 'nextOpenEvent(', 'prepOutstanding(', 'readConsumerHomeAndFeed(', 'readMySchedule(']) {
      assert.ok(today.includes(reader), reader);
    }
    assert.ok(schedule.includes('scorekeeperTournamentsQuery('), 'the events a person runs or scores');
    assert.ok(schedule.includes('tournamentScope('), 'through the club’s scope gate');
  });

  it('"Next" is the first rows of Schedule’s list: live first, eight at most (Session 3 ruling 7)', () => {
    const read = functionBody(today, 'readToday');
    assert.match(read, /readMySchedule\(user, contexts, \{ from: today, to: addCalendarDays\(today, NEXT_DAYS\) \}, \{ roleGate, once \}\)/);
    // What it picks is nextRows (lib/my-schedule-view.ts), tested by what it does in one-app-schedule.test.ts.
    assert.match(read, /nextRows\(schedule\.rows, nowMs, today, NEXT_MAX\)/);
    assert.doesNotMatch(today, /getRepTeamEvents\(|homeRead\.feed/, 'Today reads no events of its own');
  });

  it('no row names a fact no read fills', () => {
    assert.doesNotMatch(today, /haven.t answered|dues received/i);
  });

  it('one request fills the screen (the only other call is the Hide / Show write)', () => {
    const client = readCode('components/consumer/TodayClient.tsx');
    const calls = [...client.matchAll(/fetch\('(\/api\/[a-z/-]+)'/g)].map(m => m[1]);
    assert.deepEqual(calls.filter(c => c !== '/api/consumer/hidden-workspaces'), ['/api/consumer/today']);
  });
});

describe('the rules Today shares with its screens', () => {
  it('the Overview and Today agree on what preparation is left', () => {
    const caps = { lineups: true, attendance: true };
    assert.deepEqual(prepOutstanding(caps, { lineupReady: null, attendanceTaken: false }), { lineup: true, attendance: true });
    assert.deepEqual(prepOutstanding(caps, { lineupReady: true, attendanceTaken: true }), { lineup: false, attendance: false });
    assert.deepEqual(prepOutstanding({ lineups: false, attendance: false }, { lineupReady: null, attendanceTaken: false }), { lineup: false, attendance: false });
  });

  it('a forfeit is never a game to score', () => {
    assert.equal(isToScore(toGameStatus('forfeit')), false);
    assert.equal(isToScore(toGameStatus(null)), true);
    assert.equal(isToScore(toGameStatus('submitted')), false);
  });
});

describe('where the app opens', () => {
  it('signed in, in the app, with nothing asked for: Today', () => {
    assert.equal(chooseLoginDestination({ next: null, destination: '/milton/admin', hasWorkspace: true, inApp: true }), APP_TODAY_PATH);
    assert.equal(APP_TODAY_PATH, '/today');
  });

  it('a browser lands as before', () => {
    assert.equal(chooseLoginDestination({ next: null, destination: '/milton/admin', hasWorkspace: true }), '/milton/admin');
  });

  it('a page asked for still wins, and a recovery page is never skipped', () => {
    assert.equal(chooseLoginDestination({ next: '/milton/admin', destination: '/milton/admin', hasWorkspace: true, inApp: true }), '/milton/admin');
    assert.equal(chooseLoginDestination({ next: null, destination: '/auth/suspended', hasWorkspace: false, inApp: true }), '/auth/suspended');
  });

  it('the app’s front door sends anyone signed in to Today', () => {
    assert.match(readCode('lib/app-front-door.ts'), /resolved\.startsWith\('\/auth\/'\) \? resolved : APP_TODAY_PATH/);
  });
});
