import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NOTIFICATION_SECTIONS, OWN_EMAIL_EVENTS, emailStartsOn } from '../../lib/notification-labels.ts';
import { teamBells } from '../../lib/club-schedule-money-audience.ts';
import { TEAM_BILL_WORDS } from '../../lib/club-event-team-bill-words.ts';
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
      ['lib/club-event-team-list-server.ts', /if \(!h\.email \|\| !wants\(h\.userId, 'club_event_team_list'\)\) continue;/],
      ['lib/club-event-team-list-server.ts', /email && wants\(m\.userId, 'club_event_team_answer'\) \? \[sendEmail/],
      ['lib/club-event-team-notice-server.ts', /const emailTo = mine\.filter\(m => wants\(m\.userId, n\.kind\)\);[\s\S]*emailTo\.map\(m =>/],
      ['lib/families-payment.ts', /!!c\.email && wants\(c\.userId, 'club_payment_handed_off'\)/],
      ['lib/families-coach-ask.ts', /filter\(c => wants\(c\.userId, 'club_guardians_asked'\)\)/],
      ['lib/club-schedule-send.ts', /const sends = teams\.flatMap\(t => t\.recipients\.filter\(p => wantsIt\(t, p\)\)/],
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
    // Only a saved OFF, for this club, counts; the read is inside a try whose catch leaves everyone on.
    assert.match(choice, /\.eq\('org_id', orgId\)\.eq\('channel_email', false\)/);
    assert.match(choice, /let off = new Set<string>\(\);\s*try \{/);
    assert.doesNotMatch(choice.slice(choice.indexOf('catch (e)')), /throw|off = /);
    assert.match(choice, /return \(userId, \.\.\.notices\) => notices\.some\(n => !off\.has\(/);
  });

  it('a move or a cancel warns the club when every email that was wanted failed, whoever else opted out', () => {
    assert.match(readCode('lib/club-event-team-notice-server.ts'), /return !emailTo\.length \|\| sends\.some\(Boolean\);/);
    // The mail service's refusal is an answer, not a throw: only 'sent' is told.
    assert.match(readCode('lib/club-event-team-notice-server.ts'), /\.then\(r => r\.status === 'sent'\)/);
    assert.equal(TEAM_BILL_WORDS.moved.doneSome(1, ['U13 Ospreys']), '1 team was told. U13 Ospreys’ email couldn’t be sent. Tell them yourself.');
  });

  it('a schedule’s email carries the bill’s notice too, for someone who can open Money and nobody else', () => {
    // The switches asked are the notices this person's email carries, so the bill's switch alone still sends it.
    assert.match(readCode('lib/club-schedule-send.ts'), /const wantsIt = [\s\S]{0,140}wants\(p\.userId, \.\.\.teamBells\(\{[\s\S]{0,160}staff: \[p\],\s*\}\)\.map\(b => b\.eventType\)\);/);
    const team = { teamName: '13U', slots: 4, lines: ['Tue'], billedCents: null, bill: { cents: 5000, installments: [{ installmentNumber: 1, amount: 50, dueDate: '2027-01-01' }] } };
    const carried = (kind: 'final' | 'bill', money: boolean) => teamBells({
      kind, orgName: 'Club', scheduleName: 'Winter', replyBy: null, team, staff: [{ userId: 'u', money, isHeadCoach: true }],
    }).map(b => b.eventType);
    assert.deepEqual(carried('final', true), ['club_schedule_final', 'club_bill_arrived']);
    assert.deepEqual(carried('final', false), ['club_schedule_final']);
    assert.deepEqual(carried('bill', true), ['club_bill_arrived']);
  });
});
