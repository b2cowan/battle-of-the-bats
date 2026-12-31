/**
 * A CAMP'S INSTRUCTORS AND HELPERS (Board Ready Stage 7 Session 5; drawing tab 8, C12a to C12d, C19, C20, C23, C24). The pure rules
 * (lib/club-camp-staff.ts), the words that carry a ruling, and what the instructor's reads may never touch.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  campRoleSeat, dayOf, healthAnswerShows, hereDayAllowed, orderStaffSessions, shiftDay, staffLineState, staffRoleLastDay, staffWindow,
  windowState,
} from '../../lib/club-camp-staff.ts';
import { STAFF_WORDS as S, sessionsList } from '../../lib/club-camp-staff-words.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const WEEK = ['2027-07-12', '2027-07-13', '2027-07-14', '2027-07-15', '2027-07-16'];

describe('the window an instructor sees a session in', () => {
  it('runs from the day before its first day to the day after its last, across a month end', () => {
    assert.deepEqual(staffWindow(WEEK), { opens: '2027-07-11', closes: '2027-07-17' });
    assert.deepEqual(staffWindow(['2027-08-02', '2027-07-30']), { opens: '2027-07-29', closes: '2027-08-03' });
    assert.equal(staffWindow([]), null);
    assert.equal(shiftDay('2027-03-01', -1), '2027-02-28');
  });
  it('is before, open (both edge days included) or after', () => {
    assert.equal(windowState(WEEK, '2027-07-10'), 'before');
    assert.equal(windowState(WEEK, '2027-07-11'), 'open');
    assert.equal(windowState(WEEK, '2027-07-17'), 'open');
    assert.equal(windowState(WEEK, '2027-07-18'), 'after');
    assert.equal(windowState([], '2027-07-18'), 'after');
  });
  it('a camp role in People ends the day after the last session', () => {
    assert.equal(staffRoleLastDay([WEEK, ['2027-07-26']]), '2027-07-27');
    assert.equal(staffRoleLastDay([]), null);
  });
  it('counts "day 1 of 5" only on a session day', () => {
    assert.deepEqual(dayOf(WEEK, '2027-07-12'), { n: 1, of: 5 });
    assert.equal(dayOf(WEEK, '2027-07-11'), null);
  });
  it('a Here tick: a session day, up to today, while the window is open', () => {
    assert.equal(hereDayAllowed(WEEK, '2027-07-13', '2027-07-13'), true);
    assert.equal(hereDayAllowed(WEEK, '2027-07-12', '2027-07-13'), true, 'a day already past, inside the window');
    assert.equal(hereDayAllowed(WEEK, '2027-07-14', '2027-07-13'), false, 'never ahead of today');
    assert.equal(hereDayAllowed(WEEK, '2027-07-11', '2027-07-11'), false, 'the day before is not a session day');
    assert.equal(hereDayAllowed(WEEK, '2027-07-16', '2027-07-18'), false, 'the window has closed');
  });
  it('orders the Session dropdown: open first, then ahead, then ended, then cancelled', () => {
    const s = (sessionName: string, days: string[], state?: 'cancelled') => ({ sessionName, days, ...(state ? { state } : {}) });
    const out = orderStaffSessions([s('Ended', ['2027-07-01']), s('Gone', WEEK, 'cancelled'), s('Ahead', ['2027-08-02']), s('Now', WEEK)], '2027-07-13');
    assert.deepEqual(out.map(x => x.sessionName), ['Now', 'Ahead', 'Ended', 'Gone']);
  });
});

describe('the Health button (/legal S1: filled, and not a "no")', () => {
  it('shows for a yes or real words, never for a no, a blank or a word that only says no', () => {
    assert.equal(healthAnswerShows({ bool: true }), true);
    assert.equal(healthAnswerShows({ bool: false }), false);
    assert.equal(healthAnswerShows({ text: 'Peanuts. EpiPen in the bag.' }), true);
    for (const no of ['', '  ', 'No', 'no.', 'None', 'N/A', 'na', 'Nothing', 'nil']) assert.equal(healthAnswerShows({ text: no }), false, no);
    assert.equal(healthAnswerShows({ text: 'None known' }), true, 'anything more than a bare no shows (the safe side)');
  });
});

describe('a staff line', () => {
  it('reads as no sign-in, invited, didn’t send, expired or signed in', () => {
    const now = new Date('2027-06-01T12:00:00Z');
    const line = (o: Partial<Parameters<typeof staffLineState>[0]>) => staffLineState({ kind: 'instructor', acceptedAt: null, inviteFailedAt: null, expiresAt: '2027-06-05T00:00:00Z', ...o }, now);
    assert.equal(staffLineState({ kind: 'helper', acceptedAt: null, inviteFailedAt: null, expiresAt: null }, now), 'helper');
    assert.equal(line({}), 'invited');
    assert.equal(line({ inviteFailedAt: '2027-06-01T00:00:00Z' }), 'invite_failed');
    assert.equal(line({ expiresAt: '2027-05-31T00:00:00Z' }), 'expired');
    assert.equal(line({ acceptedAt: '2027-06-01T00:00:00Z', expiresAt: null }), 'accepted');
  });
  it('takes its own People seats, never a coach’s', () => {
    assert.equal(campRoleSeat('instructor'), 'camp_instructor');
    assert.equal(campRoleSeat('helper'), 'camp_helper');
  });
});

describe('the words that carry a ruling', () => {
  it('lists sessions in a sentence', () => {
    assert.equal(sessionsList(['Week 1']), 'Week 1');
    assert.equal(sessionsList(['Week 1', 'Week 2', 'Week 3']), 'Week 1, Week 2 and Week 3');
  });
  it('the failure sheet always carries the 911 line (/legal F2)', () => {
    assert.match(S.phone.failed, /call 911\.$/);
  });
  it('the invite and the accept page do not narrate what is recorded (owner 2026-12-22)', () => {
    assert.doesNotMatch(S.mail.body('Riverdale', 'Week 2'), /can see that you did|recorded/);
    assert.doesNotMatch(S.accept.line('Riverdale', 'Week 2', 'Jul 12–16'), /can see that you did|recorded/);
  });
  it('a helper under 18 is told of no document reminders (no reminder goes to a parent, owner 2026-12-21)', () => {
    assert.doesNotMatch(S.window.helperNote('Jake', 'Week 2', true), /reminders/);
    assert.match(S.window.helperNote('Jake', 'Week 2', false), /reminders about it go to the email in People/);
  });
  it('Remove ends camp access only (C23 as ruled 2026-12-21)', () => {
    assert.match(S.part.removeInstructor('Priya'), /Their own account isn’t touched/);
  });
});

describe('what an instructor’s reads never touch (ruling 15)', () => {
  const src = read('lib/club-camp-instructor-server.ts');
  const roster = src.slice(src.indexOf('export async function readInstructorHome'), src.indexOf('export type HealthOpen'));
  it('the roster reads accepted children only, and no money, email or address', () => {
    assert.match(roster, /\.eq\('state', 'accepted'\)/);
    assert.match(roster, /select\('id, contact_name, guardian_phone, submission_id, created_at'\)/);
    assert.doesNotMatch(roster, /email|address|_cents|amount|birth_date/);
  });
  it('a child\'s row carries these fields and no others; of the photo answer, only whether to show "No photos" (owner 2026-12-30)', () => {
    const type = src.slice(src.indexOf('export interface RosterChild'), src.indexOf('export interface InstructorSession'));
    assert.deepEqual([...type.matchAll(/^  (\w+):/gm)].map(m => m[1]), ['rowId', 'childId', 'name', 'age', 'guardian', 'phone', 'noPhotos', 'health', 'notes', 'here']);
    assert.match(type, /noPhotos: boolean;/);
  });
  it('a health answer opens only after its opening is recorded, and a file is never shown', () => {
    const open = src.slice(src.indexOf('export async function openChildHealth'), src.indexOf('export async function setChildHere'));
    assert.ok(open.indexOf("rpc('club_camp_health_opened'") < open.indexOf('markedAnswers('), 'recorded first');
    assert.match(open, /if \(recErr\) \{[^}]*return \{ kind: 'unrecorded' \};/);
    assert.match(src, /if \(r\.file_id \|\| q\.type === 'file'\) return null;/);
  });
  it('the phone page keeps nothing: no-store reads, no storage, no download or print', () => {
    const phone = read('components/camp-instructor/InstructorPhone.tsx');
    assert.match(phone, /cache: 'no-store'/);
    assert.doesNotMatch(phone, /localStorage|sessionStorage|indexedDB|window\.print|download=/);
    assert.match(read('app/api/instructor/[orgSlug]/route.ts'), /'Cache-Control': 'no-store, private'/);
  });
});

// /review of the walk (2026-12-22): every camp line was written to the club's log and none was listed, so the club never saw
// C24's lasting record. Session 5's four are listed now, each with its own sentence; the health line's "To" never names a child.
describe('the club’s Audit log shows Session 5’s camp lines (C12c, C24)', async () => {
  const { AUDIT_LOG_ACTIONS, CAMP_STAFF_AUDIT_ACTIONS, auditChangeSentence, campStaffAuditTarget } = await import('../../lib/member-audit.ts');
  it('each is on the owner’s log with a sentence of its own, never "viewed"', () => {
    for (const a of CAMP_STAFF_AUDIT_ACTIONS) {
      assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(a), `${a} is listed`);
      const s = auditChangeSentence(a, {});
      assert.ok(s && s !== a, `${a} has a sentence`);
      assert.ok(!/view/i.test(s ?? ''), `${a}: never "viewed"`);
    }
    assert.equal(auditChangeSentence('camp_health_opened', { as: 'club' }), 'Opened a camp sign-up’s health answers');
    assert.equal(auditChangeSentence('camp_staff_added', { kind: 'helper' }), 'Put a helper on a camp');
  });
  it('the health line names the camp, the session and the reference, never a child', () => {
    assert.equal(campStaffAuditTarget('camp_health_opened', { session: 'Week A', signupRef: '0F156577', childName: 'Maya Chen' }, 'Summer camp'),
      'Summer camp, Week A, sign-up 0F156577');
    assert.equal(campStaffAuditTarget('camp_staff_added', { kind: 'instructor' }, null), 'Deleted event');
  });
  it('the writers write exactly these codes', () => {
    assert.match(readFileSync('supabase/migrations/671_a_camp_has_instructors_and_helpers.sql', 'utf8'), /'camp_health_opened'/);
    assert.match(readFileSync('lib/club-camp-instructor-server.ts', 'utf8'), /CAMP_GUARDIAN_PHONE_ACTION = 'camp_guardian_phone_opened'/);
    const staff = readFileSync('lib/club-camp-staff-server.ts', 'utf8');
    assert.match(staff, /CAMP_STAFF_ADDED_ACTION = 'camp_staff_added'/);
    assert.match(staff, /CAMP_STAFF_REMOVED_ACTION = 'camp_staff_removed'/);
  });
});

describe('the Add window says an adult needs an email before Add, not after', () => {
  const win = readFileSync('components/admin/kit/club/events/CampStaffWindow.tsx', 'utf8');
  it('labels the field required for an adult, and a parent\u2019s as optional', () => {
    assert.match(S.window.email, /required/);
    assert.match(S.window.parentEmail, /optional/);
    assert.match(win, /under18 \? W\.parentEmail : W\.email/);
    // No line under the Under 18 tick: "optional" shows only on the parent's field, once the tick is made.
    assert.equal('under18Hint' in S.window, false);
  });
  it('refuses an empty adult address and a malformed one on the spot, with the server\u2019s own sentences', () => {
    assert.match(win, /adding && !under18 && !email\.trim\(\)\) \{ setError\(S\.say\.noEmail\)/);
    assert.match(win, /adding && email\.trim\(\) && !looksLikeEmail\(email\.trim\(\)\)\) \{ setError\(S\.say\.badEmail\)/);
  });
});

// Second half (2026-12-23): Sessions 3 and 4's camp lines were written to the club's log since 2026-12-19 and never listed,
// and changing an instructor's or helper's sessions wrote no line. Each is listed now, with its own sentence; the "To" is the
// camp; no sentence names a child or a family (the payloads hold ids only).
describe('the club’s Audit log shows Sessions 3 and 4’s camp lines and the sessions change', async () => {
  const { AUDIT_LOG_ACTIONS, CAMP_SIGNUP_AUDIT_ACTIONS, auditChangeSentence, campStaffAuditTarget, isCampAuditAction } = await import('../../lib/member-audit.ts');
  const { AUDIT_SCOPE_GROUPS } = await import('../../lib/audit-log-scope.ts');
  const all = [...CAMP_SIGNUP_AUDIT_ACTIONS, 'camp_staff_sessions_changed'];
  it('each is on the owner’s log, a camp line, with a sentence of its own and a line in What’s listed here', () => {
    const scoped = new Set(AUDIT_SCOPE_GROUPS.flatMap(g => g.lines.flatMap(l => [...l.actions])));
    for (const a of all) {
      assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(a), `${a} is listed`);
      assert.ok(isCampAuditAction(a), `${a} is a camp line (its target is the camp, never a person)`);
      const s = auditChangeSentence(a, { cents: 4000, childName: 'Maya Chen' });
      assert.ok(s && s !== a, `${a} has a sentence`);
      assert.ok(!/Maya|Chen/.test(s ?? ''), `${a}: never a child's name`);
      assert.ok(scoped.has(a), `${a} has a line in What's listed here`);
    }
  });
  it('money lines say the amount when there is one', () => {
    assert.equal(auditChangeSentence('camp_payment_received', { cents: 4000 }), 'Marked $40.00 received on a camp sign-up');
    assert.equal(auditChangeSentence('camp_refund', { cents: 1250 }), 'Refunded $12.50 on a camp sign-up');
    assert.equal(auditChangeSentence('camp_withdraw_yes', { cents: 0 }), 'Said yes to a request to withdraw from a camp');
    assert.equal(auditChangeSentence('camp_staff_sessions_changed', { kind: 'helper' }), 'Changed a camp helper’s sessions');
  });
  it('the "To" is the camp', () => {
    assert.equal(campStaffAuditTarget('camp_signup_approve', { row: 'x' }, 'Summer camp'), 'Summer camp');
    assert.equal(campStaffAuditTarget('camp_payment_received', { cents: 4000 }, null), 'Deleted event');
  });
  it('the writers write exactly these codes', () => {
    const admin = readFileSync('lib/club-camp-admin-server.ts', 'utf8');
    assert.match(admin, /`camp_signup_\$\{act\}`/);
    for (const a of ['camp_signup_move', 'camp_signup_add', 'camp_signup_send_link', 'camp_session_cancel', 'camp_session_put_back']) {
      assert.ok(admin.includes(`'${a}'`), `${a} written in club-camp-admin-server.ts`);
    }
    const signup = readFileSync('lib/club-camp-signup.ts', 'utf8');
    assert.match(signup, /CAMP_DECIDE_ACTS: readonly CampDecideAct\[\] = \['approve', 'decline', 'waitlist', 'offer', 'more_time', 'take_back', 'take_off'\]/);
    const money = readFileSync('lib/club-camp-money-server.ts', 'utf8');
    for (const a of ['camp_payment_received', 'camp_payment_undone']) assert.ok(money.includes(`'${a}'`), a);
    const refund = readFileSync('lib/club-camp-refund-server.ts', 'utf8');
    for (const a of ['camp_withdraw_yes', 'camp_refund', 'camp_withdraw_no', 'camp_refund_marked']) assert.ok(refund.includes(`'${a}'`), a);
    assert.match(readFileSync('lib/club-camp-staff-server.ts', 'utf8'), /CAMP_STAFF_SESSIONS_ACTION = 'camp_staff_sessions_changed'/);
  });
});
