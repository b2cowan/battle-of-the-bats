import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  FOLLOWER_ALERT_KEEP_DAYS, followerAlertNotice, mergeInboxPages, planFollowerAlertRows, type FollowerAlertMessage,
} from '../../lib/follower-inbox-plan.ts';
import { notificationCategory, NOTIFICATION_EVENT_LABELS } from '../../lib/notification-labels.ts';
import { notificationDestination } from '../../lib/notification-view.ts';
import { readCode, functionBody } from './_source-code.ts';
import type { AppNotification } from '../../lib/types.ts';

/**
 * A follower's alerts kept in their Inbox (One app R1 Session 2, mig 661). Owner rulings 2026-12-18: kept whether or not
 * phone alerts are on (the category switches still apply), 90 days. /legal: docs/agents/legal/ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md.
 */
const CLUB_A = '11111111-1111-4111-8111-111111111111';
const CLUB_B = '22222222-2222-4222-8222-222222222222';
const T_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const GAME = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const NOW = new Date('2026-12-18T15:00:00Z');
let n = 0;
const key = () => `k${++n}`;

const score = (over: Partial<FollowerAlertMessage> = {}): FollowerAlertMessage => ({
  orgId: CLUB_A, tournamentId: T_A, kind: 'score', title: 'Final: Bats 3–Owls 2', body: 'Spring Classic', link: `/a/spring/schedule/${GAME}`,
  gameId: GAME, ...over,
});

describe('which rows one alert keeps', () => {
  it('one row per follower, each new and unread', () => {
    const rows = planFollowerAlertRows(['u1', 'u2', 'u1'], score(), new Set(), NOW, key);
    assert.deepEqual(rows.map(r => r.user_id), ['u1', 'u2']);
    for (const r of rows) {
      assert.equal(r.read_at, null);
      assert.equal(r.created_at, NOW.toISOString());
      assert.equal(r.org_id, CLUB_A);
    }
  });

  it('a score is keyed by its game, so a newer score replaces the row (one game counts once on the badge)', () => {
    const first = planFollowerAlertRows(['u1'], score({ title: 'Score update: Bats 1–Owls 0' }), new Set(), NOW, key);
    const final = planFollowerAlertRows(['u1'], score(), new Set(), new Date(NOW.getTime() + 60_000), key);
    assert.equal(first[0].group_key, `score:${GAME}`);
    assert.equal(final[0].group_key, first[0].group_key);
    // The replacement is new again: a later time and unread.
    assert.ok(final[0].created_at > first[0].created_at);
    assert.equal(final[0].read_at, null);
  });

  it('/review: half an emoji (the alert’s 160-character cut through a pair) is dropped, so the write is not refused', () => {
    const cut = `${'a'.repeat(158)}\uD83C`; // what slice(0, 159) leaves of 158 letters and an emoji
    const [row] = planFollowerAlertRows(['u1'], score({ body: `${cut}…`, title: `Bats \uDFC6 win` }), new Set(), NOW, key);
    assert.equal(row.body, `${'a'.repeat(158)}…`);
    assert.equal(row.title, 'Bats  win');
    // A whole emoji stays.
    const [whole] = planFollowerAlertRows(['u1'], score({ title: 'Bats 🏆 win' }), new Set(), NOW, key);
    assert.equal(whole.title, 'Bats 🏆 win');
  });

  it('every other kind is one row per send', () => {
    const msg: FollowerAlertMessage = { orgId: CLUB_A, tournamentId: T_A, kind: 'playoffs', title: 'U11 playoffs are set', body: null, link: '/a/spring/playoffs' };
    const one = planFollowerAlertRows(['u1'], msg, new Set(), NOW, key);
    const two = planFollowerAlertRows(['u1'], msg, new Set(), NOW, key);
    assert.notEqual(one[0].group_key, two[0].group_key);
  });

  it('two clubs, two roles: club A’s staff get no copy of club A’s announcement (they hear it in its bell); a follower of club B’s team does', () => {
    const announce = (orgId: string): FollowerAlertMessage => ({
      orgId, tournamentId: T_A, kind: 'announcement', title: 'Rain delay', body: 'Games start at 10:00 a.m.', link: '/a/spring/news',
      announcementId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    });
    const clubAStaff = new Set(['admin-of-a']);
    assert.deepEqual(planFollowerAlertRows(['admin-of-a', 'parent'], announce(CLUB_A), clubAStaff, NOW, key).map(r => r.user_id), ['parent']);
    // The same admin following a team in club B's tournament is only a follower there.
    assert.deepEqual(planFollowerAlertRows(['admin-of-a', 'parent'], announce(CLUB_B), new Set(), NOW, key).map(r => r.user_id), ['admin-of-a', 'parent']);
  });

  it('a free coach who hears a game change in their bell gets no second copy', () => {
    const msg: FollowerAlertMessage = { orgId: CLUB_A, tournamentId: T_A, kind: 'schedule_change', title: 'Game moved', body: 'Now 2:00 p.m.', link: '/a/spring/schedule', gameId: null };
    assert.deepEqual(planFollowerAlertRows(['free-coach', 'fan'], msg, new Set(['free-coach']), NOW, key).map(r => r.user_id), ['fan']);
  });

  it('a score with no game, or an announcement with no post, keeps nothing (the table would refuse it)', () => {
    assert.deepEqual(planFollowerAlertRows(['u1'], score({ gameId: null }), new Set(), NOW, key), []);
    assert.deepEqual(planFollowerAlertRows(['u1'], { ...score(), kind: 'announcement', gameId: null }, new Set(), NOW, key), []);
  });

  it('keeps only what the alert says, capped to the table’s limits', () => {
    const [row] = planFollowerAlertRows(['u1'], score({ title: 'x'.repeat(400), body: 'y'.repeat(3000) }), new Set(), NOW, key);
    assert.equal(row.title.length, 300);
    assert.equal(row.body!.length, 2000);
    assert.deepEqual(Object.keys(row).sort(), [
      'announcement_id', 'body', 'created_at', 'game_id', 'group_key', 'kind', 'link', 'org_id', 'read_at', 'title', 'tournament_id', 'user_id',
    ]);
  });

  it('the clock is the ruled 90 days, in the code and the nightly sweep', () => {
    assert.equal(FOLLOWER_ALERT_KEEP_DAYS, 90);
    assert.match(readCode('supabase/migrations/661_a_followers_alerts_are_kept_in_their_inbox.sql'), /interval '90 days'/);
  });
});

describe('how a kept alert reads in the Inbox', () => {
  const row = { id: 'r1', org_id: CLUB_A, kind: 'score' as const, title: 'Final', body: 'Spring', link: `/a/spring/schedule/${GAME}`, created_at: NOW.toISOString(), read_at: null };

  it('is a plain notice: never Needs you, never cleared, labelled', () => {
    const n = followerAlertNotice(row);
    assert.equal(n.eventType, 'follower_score');
    assert.equal(notificationCategory(n.eventType), 'know');
    assert.equal(n.clearedAt, null);
    assert.ok(NOTIFICATION_EVENT_LABELS[n.eventType]);
  });

  it('its onward tap names the public page it opens', () => {
    assert.equal(notificationDestination(`/a/spring/schedule/${GAME}`, 'coach'), 'Open the game');
    assert.equal(notificationDestination('/a/spring/schedule', 'coach'), 'Open the schedule');
    assert.equal(notificationDestination('/a/spring/playoffs', 'coach'), 'Open the playoffs');
    assert.equal(notificationDestination('/a/spring/champions', 'coach'), 'Open the champions');
    assert.equal(notificationDestination('/a/spring/news', 'coach'), 'Open the news');
    // A club's own pages are unchanged.
    assert.equal(notificationDestination('/a/admin/accounting', 'coach'), 'Open in admin');
  });
});

describe('one Inbox page from two sources', () => {
  const at = (id: string, t: string): AppNotification => ({
    id, orgId: CLUB_A, eventType: 'registration_new', title: id, body: null, link: null, readAt: null, clearedAt: null, createdAt: t, metadata: {},
  });

  it('newest first, cut to the page, more to come when either source or the cut has more', () => {
    const bells = [at('b1', '2026-12-18T10:00:00Z'), at('b2', '2026-12-17T10:00:00Z')];
    const followers = [at('f1', '2026-12-18T12:00:00Z'), at('f2', '2026-12-16T10:00:00Z')];
    const page = mergeInboxPages(bells, followers, 3, false, false);
    assert.deepEqual(page.notices.map(n => n.id), ['f1', 'b1', 'b2']);
    assert.equal(page.hasMore, true);
    assert.equal(mergeInboxPages(bells, [], 3, false, false).hasMore, false);
    assert.equal(mergeInboxPages(bells, [], 3, false, true).hasMore, true);
  });
});

describe('a follower’s alert never reaches a portal bell', () => {
  it('only the Inbox reads follower_alerts', () => {
    const route = readCode('app/api/notifications/route.ts');
    assert.match(route, /const followerRead = isInbox \? readFollowerInbox\(/);
    // Mark all read touches follower rows only for the Inbox.
    assert.match(route, /isInbox \? markFollowerAlertsRead\(user\.id, 'all', now\) : Promise\.resolve\(null\)/);
    // A portal bell's mark-read and delete reach follower rows only for an id that is not one of its own notices.
    assert.match(route, /if \(!marked\?\.length\) \{\s*const followerError = await markFollowerAlertsRead/);
    // The bells' own reads stay on notifications.
    assert.doesNotMatch(readCode('lib/notification-bell-scope.ts'), /follower_alerts/);
    for (const f of ['lib/notify.ts', 'lib/needs-attention.ts', 'lib/team-coach-notices.ts']) assert.doesNotMatch(readCode(f), /follower_alerts/, f);
  });

  it('the live badge listens to follower_alerts for the Inbox only, and only for an unread one arriving', () => {
    const hook = readCode('lib/use-notification-unread.ts');
    assert.match(hook, /if \(bell === ALL_BELL\) \{[\s\S]*?table: 'follower_alerts'/);
    assert.match(hook, /payload\.new && payload\.new\.read_at == null/);
    assert.doesNotMatch(hook, /event: '\*', schema: 'public', table: 'follower_alerts'/);
    assert.match(hook, /&countOnly=true/);
    // /review: its own channel, so one the server refuses (a database without the table) cannot silence the bells' count.
    assert.match(hook, /\.channel\(`follower-unread:/);
  });
});

describe('every follower send keeps its copies', () => {
  const src = readCode('lib/fan-notify.ts');
  for (const fn of ['notifyFansForGame', 'notifyFansForPlayoff', 'notifyFansForChampions', 'notifyFansForScheduleChange', 'notifyFansForAnnouncement']) {
    it(`${fn} sends and keeps together, through the same audience`, () => {
      const body = functionBody(src, fn);
      assert.match(body, /await sendAndKeep\(/);
      assert.doesNotMatch(body, /sendToTargets\(/);
    });
  }

  it('the copies go to the send’s own signed-in followers (paused and switched-off people are already out)', () => {
    assert.match(functionBody(src, 'accountTargetsForTeams'), /recipients: optedIn/);
  });

  it('a schedule change skips the team’s free coaches, who hear it in their bell', () => {
    assert.match(functionBody(src, 'notifyFansForScheduleChange'), /\(\) => teamCoachBellReaders\(\[teamId\]\)/);
  });

  it('an announcement skips the club’s staff (notify()’s own list) and the free coaches it is emailed to; deleting it removes its copies', () => {
    const ann = functionBody(src, 'notifyFansForAnnouncement');
    assert.match(ann, /tournamentNoticeUserIds\(ctx\.tournament\.org_id, ctx\.tournament\.id\)/);
    assert.match(ann, /teamCoachBellReaders\(\[\.\.\.keep\.emailedTeamIds\]\)/);
    const route = readCode('app/api/admin/communications/route.ts');
    assert.match(route, /emailedTeamIds: recipients\.flatMap\(r => r\.teams\.map\(t => t\.id\)\)/);
    assert.match(route, /await removeFollowerCopiesOfAnnouncement\(id\);\s*\n\s*const \{ error: deleteErr \}/);
  });

  it('/review: the coaches skipped are only those the bell tells — a Premium team’s free shadow gets no bell row, so keeps its copy', () => {
    const readers = functionBody(readCode('lib/team-coach-notices.ts'), 'teamCoachBellReaders');
    assert.match(readers, /\.filter\(t => !t\.team_workspace_id\)/);
  });

  it('/review: editing an announcement’s words rewords its kept copies first, in the alert’s own words', () => {
    const route = readCode('app/api/admin/communications/route.ts');
    const update = route.slice(route.indexOf("action === 'update'"), route.indexOf("action === 'toggle-pin'"));
    assert.ok(update.indexOf('rewordFollowerCopiesOfAnnouncement(') > 0);
    assert.ok(update.indexOf('rewordFollowerCopiesOfAnnouncement(') < update.indexOf(".from('announcements')\n        .update("));
    assert.match(update, /announcementAlertWords\(/);
    assert.match(functionBody(src, 'notifyFansForAnnouncement'), /announcementAlertWords\(message, ctx\.tournament\.name\)/);
  });

  it('the kept copy is built from the pushed payload, so its words are the alert’s (/legal MUST 3)', () => {
    assert.match(functionBody(src, 'sendAndKeep'), /title: payload\.title, body: payload\.body, link: payload\.link/);
  });

  it('a follower kind can never be sent through notify() or a bell (its own type)', () => {
    const types = readCode('lib/types.ts');
    const bellKinds = types.slice(types.indexOf('export type NotificationEventType'), types.indexOf('export type FollowerAlertEventType'));
    assert.doesNotMatch(bellKinds, /'follower_/);
  });
});
