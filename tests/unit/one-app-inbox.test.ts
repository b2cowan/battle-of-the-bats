import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_BELL, TEAM_COACH_BELL, allBellOrFilter, bellFromRequest, bellReadFilter, rowBelongsToBell, orgBell,
} from '../../lib/notification-bell-scope.ts';
import { inboxReach } from '../../lib/inbox-reach.ts';
import { inboxPortalFor, INBOX_FEED_EMPTY } from '../../lib/notification-view.ts';
import { readCode, functionBody } from './_source-code.ts';

/**
 * The Inbox (One app R1, Session 1): ONE list of every bell a person can open today. These pin who reads what — two clubs,
 * two roles — and that a removed person, or one who never belonged, reads nothing.
 */
const CLUB_A = '11111111-1111-4111-8111-111111111111';
const CLUB_B = '22222222-2222-4222-8222-222222222222';

describe('whose bells the Inbox reads', () => {
  it('an admin in one club and a coach in another reads both clubs, nothing else', () => {
    const reach = inboxReach([
      { kind: 'organization', id: 'org:a', orgId: CLUB_A },
      { kind: 'coaches_premium', id: 'coach:b', orgId: CLUB_B },
      { kind: 'fan', id: 'following' },
    ]);
    assert.deepEqual(reach.orgIds.sort(), [CLUB_A, CLUB_B].sort());
    assert.equal(reach.teamCoach, false);
  });

  it('a scorekeeper and a house-league coach hold their clubs’ bells too', () => {
    assert.deepEqual(inboxReach([{ kind: 'tournament_official', id: 'official:1', orgId: CLUB_A }]).orgIds, [CLUB_A]);
    assert.deepEqual(inboxReach([{ kind: 'house_league_coach', id: 'league-coach:t', orgId: CLUB_B }]).orgIds, [CLUB_B]);
  });

  it('a person removed from a club has no card for it, so its rows go: only the club they are still in is read', () => {
    // Removal ends the membership; the access contexts (active memberships only) no longer carry the club.
    const after = inboxReach([{ kind: 'organization', id: 'org:a', orgId: CLUB_A }]);
    const filter = allBellOrFilter(after)!;
    assert.match(filter, new RegExp(CLUB_A));
    assert.doesNotMatch(filter, new RegExp(CLUB_B));
  });

  it('a follower, or someone with no place at all, reads nothing', () => {
    assert.equal(allBellOrFilter(inboxReach([{ kind: 'fan', id: 'following' }])), null);
    assert.equal(allBellOrFilter(inboxReach([])), null);
  });

  it('a free coach’s card names the host club, whose bell is not theirs; their own notices come through the free coach’s bell', () => {
    const reach = inboxReach([{ kind: 'coaches_basic', id: 'coach-team:9', orgId: CLUB_A }]);
    assert.deepEqual(reach.orgIds, []);
    assert.equal(reach.teamCoach, true);
    const filter = allBellOrFilter(reach)!;
    assert.doesNotMatch(filter, /org_id/);
    assert.match(filter, /^event_type\.in\./);
  });

  it('a club bell never carries the free coach’s own notices (the club bell’s rule)', () => {
    assert.match(allBellOrFilter({ orgIds: [CLUB_A], teamCoach: false })!, /event_type\.not\.in\./);
  });

  it('only a uuid’s characters ever reach the filter string', () => {
    assert.equal(allBellOrFilter({ orgIds: ['x),user_id.neq.(y'], teamCoach: false }), null);
  });
});

describe('the Inbox bell', () => {
  it('is asked for by scope=all, and reads every kind but chat, in no one club', () => {
    assert.equal(bellFromRequest('all', null), ALL_BELL);
    const f = bellReadFilter(ALL_BELL);
    assert.equal(f.orgId, null);
    assert.equal(f.only, null);
  });

  it('a live chat row never counts; a club row may (the count then re-reads the server)', () => {
    assert.equal(rowBelongsToBell(ALL_BELL, { org_id: CLUB_A, event_type: 'registration_submitted' }), true);
  });

  it('the portals’ bells are unchanged', () => {
    assert.equal(bellFromRequest(TEAM_COACH_BELL, null), TEAM_COACH_BELL);
    assert.equal(bellFromRequest(undefined, CLUB_A), orgBell(CLUB_A));
  });

  it('a notice leads into the portal its link belongs to', () => {
    assert.equal(inboxPortalFor('/milton/admin/accounting'), 'admin');
    assert.equal(inboxPortalFor('/milton/coaches/teams/1/schedule'), 'coach');
  });

  it('the empty Inbox no longer says follower alerts are not kept (Session 2 keeps them)', () => {
    assert.equal(INBOX_FEED_EMPTY.note, undefined);
    assert.match(INBOX_FEED_EMPTY.description ?? '', /teams you follow/);
  });
});

describe('the opened notice on a phone', () => {
  // The notice is a portal sheet, and a sheet stands on --coach-foot-clear. Without it the Inbox's opened notice
  // landed below the list, out of sight: the tap only cleared the unread dot (owner, 2026-12-17).
  const shell = readCode('components/consumer/ConsumerShell.module.css');

  it('has its foot: the app’s frame says how much room its tab bar takes', () => {
    assert.match(shell, /--coach-foot-clear: 0px;/);
    assert.match(shell, /@media \(max-width: 900px\) \{\s*\.shell \{ --coach-foot-clear: var\(--consumer-bottom-h\); \}/);
  });
});

describe('the Inbox route', () => {
  const route = readCode('app/api/notifications/route.ts');

  it('narrows the Inbox to the clubs the access contexts give, and answers nothing without one', () => {
    const reachFn = functionBody(route, 'inboxFilterFor');
    assert.match(reachFn, /getUserAccessContextsCached\(/);
    assert.match(reachFn, /allBellOrFilter\(inboxReach\(/);
    // With no bell, its bell reads read NOTHING (never everything); the person's follower alerts still list (Session 2).
    assert.match(route, /if \(bell === ALL_BELL\) q = q\.or\(inbox \?\? 'id\.is\.null'\)/);
  });

  it('Mark all read on the Inbox touches only those clubs’ rows', () => {
    assert.match(route, /const inbox = isInbox \? await inboxFilterFor\(user\) : null;/);
    assert.match(route, /!isInbox \|\| inbox\s*\? scopeToBell\(/);
  });
});
