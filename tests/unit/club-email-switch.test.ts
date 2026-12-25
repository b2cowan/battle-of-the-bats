import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NOTIFICATION_SECTIONS, OWN_EMAIL_EVENTS, emailStartsOn } from '../../lib/notification-labels.ts';
import { teamBells } from '../../lib/club-schedule-money-audience.ts';
import { TEAM_BILL_WORDS } from '../../lib/club-event-team-bill-words.ts';
import { TEAM_SIGNUP_WORDS } from '../../lib/club-event-team-words.ts';
import { FAMILY_COACH_ASK_WORDS, FAMILY_PAYMENT_WORDS } from '../../lib/families-words.ts';
import { readCode } from './_source-code.ts';

/** The Email switch governs the emails a club's own act sends its coaches, and starts on (owner 2026-12-24). */
describe('The club’s emails follow the coach’s Email switch', () => {
  it('starts on for these ten notices whoever the person is, and for a failed payment only for owners and admins', () => {
    assert.deepEqual([...OWN_EMAIL_EVENTS].sort(), [
      'club_bill_arrived', 'club_event_team_answer', 'club_event_team_cancelled', 'club_event_team_list', 'club_event_team_moved',
      'club_guardians_asked', 'club_payment_handed_off', 'club_schedule_changes', 'club_schedule_final', 'club_schedule_review',
    ]);
    for (const e of OWN_EMAIL_EVENTS) for (const role of ['member', 'coach', 'admin']) assert.equal(emailStartsOn(e, role), true, e);
    assert.deepEqual(['owner', 'admin', 'member'].map(r => emailStartsOn('payment_failed', r)), [true, true, false]);
    assert.equal(emailStartsOn('club_schedule_trade_offered', 'member'), false);
  });

  it('the screen and the dispatch read one starting value', () => {
    assert.match(readCode('components/notifications/useOrgPreferences.ts'), /channelEmail: emailStartsOn\(eventType, role\)/);
    assert.match(readCode('lib/notify.ts'), /email: emailStartsOn\(eventType, role\)/);
    // The admin card's footnote says Email is off except for a failed payment.
    for (const s of NOTIFICATION_SECTIONS) for (const e of s.eventTypes) assert.equal(OWN_EMAIL_EVENTS.has(e), false, e);
  });

  it('notify() never sends a second email beside the sender’s own', () => {
    assert.match(readCode('lib/notify.ts'), /if \(prefs\.email && !OWN_EMAIL_EVENTS\.has\(opts\.eventType\)\)/);
  });

  it('every sender asks the switch before it emails', () => {
    const asks: [string, RegExp][] = [
      ['lib/club-event-team-list-server.ts', /if \(!h\.email \|\| reach\(h\.userId, 'club_event_team_list'\) !== 'email'\) continue;/],
      ['lib/club-event-team-list-server.ts', /email && reach\(m\.userId, 'club_event_team_answer'\) === 'email' \? \[sendEmail/],
      ['lib/club-event-team-notice-server.ts', /const emailTo = mine\.filter\(m => reach\(m\.userId, n\.kind\) === 'email'\);[\s\S]*emailTo\.map\(m =>/],
      ['lib/families-payment.ts', /!!c\.email && reach\(c\.userId, 'club_payment_handed_off'\) === 'email'/],
      ['lib/families-coach-ask.ts', /filter\(c => reach\(c\.userId, 'club_guardians_asked'\) === 'email'\)/],
      ['lib/club-schedule-send.ts', /const sends = teams\.flatMap\(t => t\.recipients\.filter\(p => reachOf\(t, p\) === 'email'\)/],
    ];
    for (const [file, re] of asks) assert.match(readCode(file), re, file);
  });

  it('a coach told by the bell alone still counts as told, and a failed read of the switches emails everyone', () => {
    const send = readCode('lib/club-schedule-send.ts');
    // A late bill's notice says "Emailed N", so there only the emails that went are counted.
    assert.match(send, /people: sent \+ \(kind === 'bill' \? 0 : bellOnly\.length\)/);
    assert.match(send, /const reached = .*\.\.\.bellOnly\]\)\];/);
    assert.match(readCode('lib/families-coach-ask.ts'), /const went[^=]*= \[\.\.\.emailed, \.\.\.bellOnly\];/);
    const choice = readCode('lib/notice-email-choice.ts');
    // Only a saved OFF, for this club, counts; each read's failure leaves everyone on.
    assert.match(choice, /\.eq\('org_id', orgId\)\.eq\('channel_email', false\)/);
    // The third is an empty list, which reads nothing.
    assert.equal(choice.split('return new Set();').length - 1, 3);
    assert.doesNotMatch(choice, /throw/);
    assert.match(choice, /people\.filter\(id => !open\.has\(id\)\)/);
    assert.match(choice, /paused\.has\(userId\) \? 'held' : notices\.some\(n => !off\.has\([^)]*\)\) \? 'email' : 'bell'/);
  });

  it('a move or a cancel warns the club when every email that was wanted failed, whoever else opted out', () => {
    assert.match(readCode('lib/club-event-team-notice-server.ts'), /return emailTo\.length \? sends\.some\(Boolean\) : mine\.some\(m => reach\(m\.userId, n\.kind\) === 'bell'\);/);
    // The mail service's refusal is an answer, not a throw: only 'sent' is told.
    assert.match(readCode('lib/club-event-team-notice-server.ts'), /\.then\(r => r\.status === 'sent'\)/);
    assert.equal(TEAM_BILL_WORDS.moved.doneSome(1, ['U13 Ospreys']), '1 team was told. U13 Ospreys’ email wasn’t sent. Tell them yourself.');
  });

  it('Pause holds these emails, and the club reads a paused coach as not reached, never as paused', () => {
    const send = readCode('lib/club-schedule-send.ts');
    assert.match(send, /filter\(p => reachOf\(t, p\) === how\)/);
    assert.match(send, /const bellOnly = teamOfEach\('bell'\);\s*const held = teamOfEach\('held'\);/);
    // Every team billed is counted, reached or not, as the window said before the send.
    assert.match(send, /const teamsSaid = kind === 'bill' \? preview\.splits\?\.length \?\? reached\.length : reached\.length;/);
    assert.match(send, /teams: teamsSaid \+ league\.teams/);
    assert.match(send, /failed: results\.length - sent \+ held\.length/);
    assert.match(send, /failed_count: [^\n]*held\.filter/);
    const ask = readCode('lib/families-coach-ask.ts');
    assert.match(ask, /const bellOnly = [^\n]*reach\(c\.userId, 'club_guardians_asked'\) === 'bell'\)/);
    assert.match(ask, /failed: teams\.reduce\(\(n, t\) => n \+ t\.coaches\.length, 0\) - went\.length/);
    // A reminder nobody would get is refused before the day is claimed.
    const list = readCode('lib/club-event-team-list-server.ts');
    const body = list.slice(list.indexOf('export async function remindTeam('));
    assert.ok(body.indexOf('T.whos.remindHeld') > 0 && body.indexOf('T.whos.remindHeld') < body.indexOf(".update({ reminded_at: now })"));
    assert.match(body, /if \(heads\.every\(h => reach\(h\.userId, 'club_event_team_list'\) === 'held'\)\) return \{ ok: false, status: 409, error: T\.whos\.remindHeld \};/);
    // A team newly offered whose head coaches all paused is not claimed, so a later save tells it.
    const offered = list.slice(list.indexOf('export async function tellOfferedTeams('), list.indexOf('export async function remindTeam('));
    const skip = offered.indexOf("if (mine.every(h => reach(h.userId, 'club_event_team_list') === 'held')) continue;");
    assert.ok(skip > 0 && skip < offered.indexOf('.insert('));
    // The answer says it reached no one, and the club's window adds the line only then.
    assert.match(list, /return people\.some\(m => reach\(m\.userId, 'club_event_team_answer'\) !== 'held'\);/);
    assert.equal(list.split('notTold = !await tellTeamAnswer(').length - 1, 2);
    const lists = readCode('components/admin/kit/club/events/TeamLists.tsx');
    assert.equal(lists.split("${notTold ? AW.notTold(t.teamName) : ''}").length - 1, 2);
    assert.match(readCode('lib/families-payment.ts'), /return !coaches\.length \|\| coaches\.some\(c => reach\(c\.userId, 'club_payment_handed_off'\) !== 'held'\);/);
    assert.equal(FAMILY_PAYMENT_WORDS.done([], [{ child: 'Riley', amount: '$100.00', coaches: ['Pat Moreau'], notTold: false }]), 'Sent Riley’s $100.00 to Pat Moreau.');
    const said = [TEAM_BILL_WORDS.answer.notTold('U13 Ospreys'), TEAM_SIGNUP_WORDS.whos.remindHeld, FAMILY_COACH_ASK_WORDS.nobodyTold,
      FAMILY_PAYMENT_WORDS.done([], [{ child: 'Riley', amount: '$100.00', coaches: ['Pat Moreau'], notTold: true }])];
    assert.equal(said[3], 'Sent Riley’s $100.00 to Pat Moreau. The notice didn’t reach them, so tell them yourself.');
    for (const line of said) { assert.doesNotMatch(line, /pause/i); assert.match(line, /yourself/); }
  });

  it('a schedule’s email carries the bill’s notice too, for someone who can open Money and nobody else', () => {
    // The switches asked are the notices this person's email carries, so the bill's switch alone still sends it.
    assert.match(readCode('lib/club-schedule-send.ts'), /const reachOf = [\s\S]{0,140}reach\(p\.userId, \.\.\.teamBells\(\{[\s\S]{0,160}staff: \[p\],\s*\}\)\.map\(b => b\.eventType\)\);/);
    const team = { teamName: '13U', slots: 4, lines: ['Tue'], billedCents: null, bill: { cents: 5000, installments: [{ installmentNumber: 1, amount: 50, dueDate: '2027-01-01' }] } };
    const carried = (kind: 'final' | 'bill', money: boolean) => teamBells({
      kind, orgName: 'Club', scheduleName: 'Winter', replyBy: null, team, staff: [{ userId: 'u', money, isHeadCoach: true }],
    }).map(b => b.eventType);
    assert.deepEqual(carried('final', true), ['club_schedule_final', 'club_bill_arrived']);
    assert.deepEqual(carried('final', false), ['club_schedule_final']);
    assert.deepEqual(carried('bill', true), ['club_bill_arrived']);
  });
});
