/**
 * Board Ready Stage 5 Part 4 Session 3, ask 3 — CHANGED by the owner 2026-12-04: a family on the card or bank page is a ROW in
 * Who's coming (a quiet Paying pill, names and amount), not a loose "{n} sign-up paying now" line. The guards: it is a row in
 * Coming that opens nothing, it never reaches a file, the Held figure or the cancel's list of people to tell, and a cancelled
 * event lists none.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { exportPersonRows } from '../../lib/club-event-whos-coming.ts';
import { PAID_WORDS as PW } from '../../lib/club-event-paid-words.ts';
import type { ClubSignup } from '../../lib/club-event-signup-server.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const person = { id: 'p1', position: 1, firstName: 'Lou', lastName: 'Walker', child: false, coming: true, withdrawnAt: null, withdrawRequestId: null };
const signup = (id: string, paying: boolean): ClubSignup => ({
  id, ref: id, state: 'coming', view: 'coming', status: 'coming', paying, takenOffBy: null, money: null,
  contactName: 'Walk Family', contactEmail: 'w@example.com', createdAt: '2026-12-04T15:00:00Z', endedAt: null, people: [person], answers: {},
});

describe('a family paying now is a row, not a line', () => {
  it('the files carry the people signed up, never a family still on the payment page', () => {
    const rows = exportPersonRows({ signups: [signup('a', false), signup('b', true)], questions: [] }, d => d);
    assert.deepEqual(rows.map(r => r.reference), ['a']);
  });

  it('its words: a quiet pill, and a phone caption', () => {
    assert.equal(PW.whosComing.payingPill, 'Paying');
    assert.equal(PW.whosComing.phonePaying(1), '1 person, paying now');
    assert.equal((PW.whosComing as Record<string, unknown>).payingNow, undefined, 'the loose line is gone');
  });

  it('the server lists it, flags it, and keeps it out of the figures and a cancelled event', () => {
    const s = read('lib/club-event-signup-server.ts');
    assert.match(s, /const payingNow = \(r: \(typeof named\)\[number\]\) => onThePage\(r\) && r\.state === 'coming' && !event\.cancelledAt;/);
    assert.match(s, /const kept = named\.filter\(r => !onThePage\(r\)\);/, 'the figures and the answers read the others only');
    assert.match(s, /const listed = named\.filter\(r => !onThePage\(r\) \|\| payingNow\(r\)\);/);
    assert.match(s, /signups: ClubSignup\[\] = listed\.map\(/);
    assert.match(s, /readSignupAnswers\(kept, /, 'a family still paying has no answers read');
    assert.match(s, /contactEmail: payingNow\(r\) \? '' : r\.contact_email \?\? ''/, 'and its email never leaves the server');
  });

  it('the screen: a Paying pill, no window, no chevron, not in Held, not in the cancel preview', () => {
    const w = read('components/admin/kit/club/events/WhosComing.tsx');
    assert.match(w, /if \(s\.paying\) return <span className=\{repKit\.chip\}>\{PW\.whosComing\.payingPill\}<\/span>;/);
    assert.match(w, /className=\{s\.paying \? undefined : repKit\.rowOpens\}/);
    assert.match(w, /m && !s\.paying && \(/);
    assert.doesNotMatch(w, /whosComing\.payingNow/);
    assert.match(read('components/admin/kit/club/events/EventPage.tsx'), /cancelPreview\(who\.data\.signups\.filter\(s => !s\.paying\)\)/);
  });
});
