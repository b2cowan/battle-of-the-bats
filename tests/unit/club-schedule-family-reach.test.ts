import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reachFamilies, type FamilyLink } from '../../lib/club-schedule-family-reach.ts';
import { readCode } from './_source-code.ts';

/**
 * ⚖ WHO A REP TEAM'S FAMILIES ARE, FOR ONE CLUB SEND (Scheduling end to end Stage 8; /legal REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md):
 * connected, verified families only; one notice per person; an unsubscribed family gets the bell, not the email; the ones
 * not connected are counted, never named; a closed schedule tells nobody.
 */

const link = (userId: string | null, email: string, childId: string): FamilyLink => ({ userId, email, childId });
const none = new Set<string>();

describe('who is reached', () => {
  it('a closed schedule tells nobody and counts nobody', () => {
    const r = reachFamilies({ open: false, rosterChildIds: ['c1', 'c2'], links: [link('u1', 'a@x.ca', 'c1')], suppressed: none, paused: none });
    assert.deepEqual(r, { closed: true, emails: [], bellUserIds: [], heldUserIds: [], shownEmails: 0, unconnected: 0 });
  });
  it('a parent with two children on the team is one bell and one email', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1', 'c2'], links: [link('u1', 'Mum@x.ca', 'c1'), link('u1', 'mum@x.ca ', 'c2')], suppressed: none, paused: none });
    assert.deepEqual(r.emails, ['mum@x.ca']);
    assert.deepEqual(r.bellUserIds, ['u1']);
    assert.equal(r.unconnected, 0);
  });
  it('a family who unsubscribed keeps the bell and loses the email', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1', 'c2'], links: [link('u1', 'a@x.ca', 'c1'), link('u2', 'b@x.ca', 'c2')], suppressed: new Set(['b@x.ca']), paused: none });
    assert.deepEqual(r.emails, ['a@x.ca']);
    assert.deepEqual(r.bellUserIds.sort(), ['u1', 'u2']);
  });
  it('a child with no connected parent is counted, never named', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1', 'c2', 'c3'], links: [link('u1', 'a@x.ca', 'c1')], suppressed: none, paused: none });
    assert.equal(r.unconnected, 2);
    assert.ok(!JSON.stringify(r).includes('c2') && !JSON.stringify(r).includes('c3'));
  });
  it('no connected family: nobody is emailed, everyone is counted', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1', 'c2'], links: [], suppressed: none, paused: none });
    assert.deepEqual(r, { closed: false, emails: [], bellUserIds: [], heldUserIds: [], shownEmails: 0, unconnected: 2 });
  });
  it('a parent who paused notifications gets neither, still counts as connected, and the other parent still hears', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1'], links: [link('u1', 'a@x.ca', 'c1'), link('u2', 'b@x.ca', 'c1')], suppressed: none, paused: new Set(['u1']) });
    // Before the send the club still reads two: one fewer would say that somebody paused.
    assert.deepEqual(r, { closed: false, emails: ['b@x.ca'], bellUserIds: ['u2'], heldUserIds: ['u1'], shownEmails: 2, unconnected: 0 });
  });
  it('two parents of one child are two people; a bad address is no email', () => {
    const r = reachFamilies({ open: true, rosterChildIds: ['c1'], links: [link('u1', 'a@x.ca', 'c1'), link('u2', 'b@x.ca', 'c1'), link('u3', '  ', 'c1')], suppressed: none, paused: none });
    assert.deepEqual(r.emails.sort(), ['a@x.ca', 'b@x.ca']);
    assert.equal(r.bellUserIds.length, 3);
    assert.equal(r.unconnected, 0);
  });
});

describe('the reader keeps the rules the coach’s own notice keeps', () => {
  const code = readCode('lib/club-schedule-family-tell.ts');
  it('reads the one reach (a verified link whose child is on the live, non-call-up roster), never a roster address', () => {
    assert.match(code, /verifiedLinksReachingRepTeam/);
    assert.match(code, /\.neq\('status', 'callup'\)/);
    assert.ok(!/guardian_email|parent_email|contact_email/.test(code), 'an address typed on a roster is never a recipient');
  });
  it('sends only through the one family sender, and tells the bell on the family kind', () => {
    assert.match(code, /sendFamilyEmail\(/);
    assert.ok(!/sendEmail\(/.test(code), 'family email goes through sendFamilyEmail only');
    assert.match(code, /eventType: 'family_game_update'/);
  });
  it('the schedule gate is the same one the coach’s own change uses', () => {
    assert.match(code, /isVisibleToFamilies/);
    assert.match(readCode('lib/family-notify.ts'), /isVisibleToFamilies\(team\.schedule_visibility\)/);
  });
  it('never reads a child’s or a coach’s name', () => {
    assert.ok(!/first_name|last_name|display_name|full_name|player_name|child_name/.test(code));
  });
  it('never throws into a landed send', () => {
    assert.match(code, /catch \(err\)/);
  });
});
