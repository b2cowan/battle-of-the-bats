import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  choosePeople, milestoneDue, needLinesFor, personKey, reasonKindOf, reasonKindsFor, renderPeopleEmail, renderReminder,
} from '../../lib/club-people-reminders.ts';
import { PEOPLE_MAIL, REMINDER, WARN, reasonClause } from '../../lib/club-people-reminder-words.ts';
import { hasShortfall, shortfallFor } from '../../lib/club-people-warning.ts';
import type { DocLine, HeldDoc, TypeRule } from '../../lib/club-people-documents.ts';
import type { NeedRole } from '../../lib/club-document-types.ts';
import { canFinish, canReadSend, seatOf, type Seat } from '../../lib/club-group-email-rules.ts';
import { PEOPLE_AUDIT_ACTIONS, auditChangeSentence } from '../../lib/member-audit.ts';
import { EMAIL_KINDS } from '../../lib/email-kinds.ts';

/**
 * Board Ready Stage 3, Session 3: REMINDERS, THE BULK EMAIL, THE WARNING, YOUR OWN VIEW (rulings 10, 11, 12; /legal B5). The
 * rules are pure, so each is held without a database or a transport; the source guards pin what a screen must never do.
 */
const CLUB = 'Riverdale Minor Ball';
const type = (o: Partial<TypeRule>): TypeRule => ({ id: 't1', name: 'First aid', neededBy: ['group:coaches'], retired: false, lastsMonths: 36, ...o });
const doc = (o: Partial<HeldDoc>): HeldDoc => ({ id: 'd1', typeId: 't1', receivedOn: '2026-01-01', expiresOn: null, supersededBy: null, createdAt: '2026-01-02T00:00:00Z', ...o });
const line = (o: Partial<DocLine>): DocLine => ({ type: type({}), neededFor: ['Head coach'], status: 'missing', doc: null, ...o });

describe('ruling 10: two milestones per document, once each, never for a day already passed when recorded', () => {
  const d = (expiresOn: string | null, recordedOn = '2026-01-01') => ({ expiresOn, recordedOn });
  it('Due soon: from the first day of the window until the day before expiry', () => {
    // A 60-day window on 2027-06-01 starts 2027-04-02.
    assert.equal(milestoneDue(d('2027-06-01'), '2027-04-01', 60), null, 'the day before the window');
    assert.equal(milestoneDue(d('2027-06-01'), '2027-04-02', 60), 'soon');
    assert.equal(milestoneDue(d('2027-06-01'), '2027-05-31', 60), 'soon', 'a missed first day is still sent, still true');
  });
  it('expiry: on the day only ("expired today" is true on no other day)', () => {
    assert.equal(milestoneDue(d('2027-06-01'), '2027-06-01', 60), 'expiry');
    assert.equal(milestoneDue(d('2027-06-01'), '2027-06-02', 60), null);
  });
  it('a milestone already passed when the document was recorded sends nothing', () => {
    assert.equal(milestoneDue(d('2027-06-01', '2027-05-01'), '2027-05-02', 60), null, 'recorded inside the window');
    assert.equal(milestoneDue(d('2027-06-01', '2027-05-01'), '2027-06-01', 60), 'expiry', 'its expiry day is still ahead');
    assert.equal(milestoneDue(d('2027-06-01', '2027-06-01'), '2027-06-01', 60), null, 'recorded on its expiry day');
  });
  it('a document that never expires has no milestone', () => {
    assert.equal(milestoneDue(d(null), '2027-06-01', 60), null);
  });
});

describe('the reason line is true for the roles that need THIS document (/legal condition b; tab 9)', () => {
  const r = (o: Partial<NeedRole>): NeedRole => ({ source: 'member', seat: 'admin', roleNameId: null, live: true, ...o });
  it('each source says its own reason', () => {
    assert.equal(reasonKindOf(r({ source: 'rep_seat', seat: 'head_coach' })), 'coaching');
    assert.equal(reasonKindOf(r({ source: 'rep_invite', seat: 'assistant_coach' })), 'coaching');
    assert.equal(reasonKindOf(r({ source: 'league_coach', seat: 'coach' })), 'league');
    assert.equal(reasonKindOf(r({ source: 'member', seat: 'treasurer' })), 'board');
    assert.equal(reasonKindOf(r({ source: 'club', seat: null, roleNameId: 'n1' })), 'helper');
  });
  it('only LIVE roles that the type names count; none = no reminder', () => {
    const board = r({ source: 'member', seat: 'admin' });
    const coach = r({ source: 'league_coach', seat: 'coach' });
    assert.deepEqual([...reasonKindsFor([board, coach], ['group:coaches'])], ['league']);
    assert.deepEqual([...reasonKindsFor([board, { ...coach, live: false }], ['group:coaches'])], []);
  });
  it('tab 9: one person, three roles, one sentence', () => {
    assert.equal(reasonClause(CLUB, new Set(['board', 'coaching', 'league'])),
      'you’re on Riverdale Minor Ball’s board and its coaching staff, and you coach in its house league');
    assert.equal(reasonClause(CLUB, new Set(['league'])), 'you coach in Riverdale Minor Ball’s house league');
    assert.equal(reasonClause(CLUB, new Set(['helper'])), 'Riverdale Minor Ball lists you as a helper');
    assert.equal(reasonClause(CLUB, new Set(['helper', 'board'])), 'you’re on Riverdale Minor Ball’s board', '"helper" only when nothing narrower');
  });
});

describe('the reminder email, /legal word for word (B5)', () => {
  const mail = (addedBy: string | null = null) => renderReminder({
    club: CLUB, first: 'Jordan', docName: 'Vulnerable sector check', milestone: 'soon', expiresOn: '2027-06-01',
    reasons: new Set(['board']), addedBy,
  });
  it('the subject never names the document', () => {
    assert.equal(mail().subject, REMINDER.subject(CLUB));
    assert.ok(!mail().subject.includes('Vulnerable'));
  });
  it('no link at all, in the HTML or the text', () => {
    for (const m of [mail(), mail('Sam Lee')]) {
      assert.ok(!/<a[\s>]/i.test(m.html), 'no anchor');
      assert.ok(!/https?:\/\//i.test(m.html) && !/https?:\/\//i.test(m.text), 'no address of ours');
    }
  });
  it('From "{Club} via FieldLogicHQ"; the fixed lines; the removal line says reply', () => {
    const m = mail();
    assert.match(m.fromName, /via FieldLogicHQ/);
    assert.ok(m.text.includes(REMINDER.lead(CLUB)));
    assert.ok(m.text.includes(REMINDER.renew(CLUB)));
    assert.ok(m.text.includes('or to stop these reminders, reply to this email.'));
  });
  it('the "added your address" line only when the email is the first to an address the club typed', () => {
    assert.ok(!mail().text.includes('added your address'));
    assert.ok(mail('Sam Lee').text.includes(REMINDER.added('Sam Lee', CLUB)));
  });
  it('every word is escaped', () => {
    const m = renderReminder({ club: CLUB, first: '<b>x</b>', docName: '<script>', milestone: 'expiry', expiresOn: '2027-06-01', reasons: new Set(['helper']), addedBy: null });
    assert.ok(!m.html.includes('<script>') && !m.html.includes('<b>x'));
  });
});

describe('"Email everyone who needs a document" (item 2): who it reaches, and what each email says', () => {
  const needed = line({ type: type({ id: 't1', name: 'First aid' }), status: 'missing' });
  const soon = line({ type: type({ id: 't2', name: 'Police check' }), status: 'soon', doc: { ...doc({ id: 'd2', typeId: 't2', expiresOn: '2027-06-01' }) } });
  const notNeeded = line({ type: type({ id: 't3', name: 'Coaching course' }), neededFor: [], status: 'expired', doc: doc({ id: 'd3', typeId: 't3', expiresOn: '2026-01-01' }) });
  const ok = line({ type: type({ id: 't4', name: 'Concussion' }), status: 'ok', doc: doc({ id: 'd4', typeId: 't4' }) });
  const person = (id: string, lines: DocLine[], remindersOn = true) => ({ id, remindersOn, lines });

  it('a document held without being needed is never chased; Up to date never listed', () => {
    assert.deepEqual(needLinesFor([needed, soon, notNeeded, ok], 'attention').map(l => l.docName), ['First aid', 'Police check']);
  });
  it('"Missing or expired" leaves out anyone whose document is only due soon', () => {
    const r = choosePeople([person('a', [needed]), person('b', [soon])], 'overdue');
    assert.deepEqual(r.people.map(p => p.id), ['a']);
  });
  it('a person whose own reminders are off is left out and counted', () => {
    const r = choosePeople([person('a', [needed]), person('b', [needed], false)], 'attention');
    assert.deepEqual(r.people.map(p => p.id), ['a']);
    assert.deepEqual(r.off.map(p => p.id), ['b']);
  });
  it('a pick is made only from those who need something', () => {
    const r = choosePeople([person('a', [needed]), person('b', [ok])], 'picked', [personKey('a'), personKey('b')]);
    assert.deepEqual(r.people.map(p => p.id), ['a']);
  });
  it('each email lists that person\'s own documents, the generic reason, and no link', () => {
    const m = renderPeopleEmail({
      club: CLUB, mode: 'club', sender: { name: 'Pat Doe', role: 'registrar' as never }, subject: 'Documents', body: 'Please send these.',
      first: 'Jordan', lines: needLinesFor([needed, soon], 'attention'), addedBy: null,
    });
    assert.ok(m.text.includes(PEOPLE_MAIL.missing('First aid')));
    assert.ok(m.text.includes('Police check: expires on'));
    assert.ok(m.text.includes(PEOPLE_MAIL.why(CLUB, CLUB)));
    assert.ok(!/<a[\s>]/i.test(m.html) && !/https?:\/\//i.test(m.text));
  });
});

describe('ruling 11: the warning names a document and a status, never blocks', () => {
  const types = [type({ id: 't1', name: 'First aid', neededBy: ['seat:head_coach'] }), type({ id: 't2', name: 'Police check', neededBy: ['group:coaches'] }),
    type({ id: 't3', name: 'Old form', neededBy: ['group:coaches'], retired: true })];
  const base = { types, today: '2027-04-12', dueSoonDays: 60 };
  it('someone with nothing is missing every type the role needs (retired types never)', () => {
    const s = shortfallFor({ ...base, role: 'head_coach', held: [] });
    assert.deepEqual(s.missing, ['First aid', 'Police check']);
  });
  it('a house-league coach needs only what names coaches', () => {
    assert.deepEqual(shortfallFor({ ...base, role: 'league_coach', held: [] }).missing, ['Police check']);
  });
  it('expired is named with its day; Due soon is never a warning', () => {
    const s = shortfallFor({ ...base, role: 'league_coach', held: [doc({ typeId: 't2', expiresOn: '2027-01-01' })] });
    assert.deepEqual(s.expired, [{ doc: 'Police check', on: '2027-01-01' }]);
    const soon = shortfallFor({ ...base, role: 'league_coach', held: [doc({ typeId: 't2', expiresOn: '2027-05-01' })] });
    assert.equal(hasShortfall(soon), false);
  });
  it('the words say the person is still added; the invitation can still be sent', () => {
    assert.match(WARN.league('Priya Raman', 'Priya', ['Police check'], []), /Priya is still added\./);
    assert.match(WARN.rep('Chris Doyle', 'Head coach', ['First aid'], []), /You can still send the invitation\.$/);
  });
});

describe('the sent record: People emails in Communications, to their sender and People openers only', () => {
  const facts = { switchOn: true, teamLimited: false, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: true };
  const seat = (role: 'owner' | 'admin' | 'league_registrar', opensPeople: boolean): Seat => seatOf({ role, ...facts, opensPeople });
  const row = { kind: 'people' as const, groupKind: 'people_attention', reachesRep: false, sentBy: 'sender' };
  it('a People opener reads it; its sender reads it; an owner who does not open People does not', () => {
    assert.equal(canReadSend(seat('league_registrar', true), 'someone', row, false), true);
    assert.equal(canReadSend(seat('owner', false), 'sender', row, false), true);
    assert.equal(canReadSend(seat('owner', false), 'someone', row, false), false);
  });
  it('no Communications seat reads nothing, People or not', () => {
    const none = seatOf({ role: 'admin', ...facts, switchOn: false, opensPeople: true });
    assert.equal(canReadSend(none, 'sender', row, false), false);
  });
  it('it is never finished from its record', () => {
    assert.equal(canFinish(seat('owner', true), 'sender', row), false);
  });
});

describe('the audit lines and the email kinds', () => {
  it('the switch and the send are People rows with their own sentences', () => {
    assert.ok((PEOPLE_AUDIT_ACTIONS as readonly string[]).includes('people_reminders_set'));
    assert.ok((PEOPLE_AUDIT_ACTIONS as readonly string[]).includes('people_emailed'));
    assert.equal(auditChangeSentence('people_reminders_set', { on: false }), 'Turned a person’s document reminders off');
    assert.equal(auditChangeSentence('people_emailed', {}), 'Emailed people about their documents');
  });
  it('both emails have a support-console label', () => {
    assert.equal(EMAIL_KINDS.people_reminder.label, 'Document reminder');
    assert.equal(EMAIL_KINDS.club_people_email.label, 'Club email about documents');
  });
});

describe('source guards', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?)$/.test(n) ? [p] : [];
  });
  it('the warning never reaches the coach portal (ruling 11)', () => {
    const coachFiles = [...walk('app/coaches'), ...walk('app/[orgSlug]/coaches'), ...walk('components/coaches')];
    for (const f of coachFiles) assert.ok(!/DocumentWarning|club-people-warning/.test(read(f)), `${f} must not show the documents warning`);
  });
  it('the bulk email and the check are People routes (every one asks requirePeople)', () => {
    for (const f of ['app/api/admin/people/email/route.ts', 'app/api/admin/people/check/route.ts']) assert.match(read(f), /requirePeople\(req\)/);
  });
  it('the sweep and the bulk email never write an anchor', () => {
    for (const f of ['lib/club-people-reminders.ts', 'lib/club-people-reminders-server.ts', 'lib/club-people-email.ts']) {
      assert.ok(!/<a[\s>]|href=/.test(read(f)), `${f} writes no link`);
    }
  });
});

describe('/review fixes (Session 3): what the review found, pinned', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  const has = (src: string, text: string, why?: string) => assert.ok(src.includes(text), why ?? `expected: ${text}`);
  it('a corrected expiry resets the document’s reminders, and claims unsent the milestones the new date has already reached', () => {
    const src = read('lib/club-people-documents-server.ts');
    has(src, 'expires !== cur.expires_on) await resetReminders(');
    const fn = src.slice(src.indexOf('async function resetReminders'));
    has(fn, ".from('club_helper_reminders').delete().eq('org_id', orgId).eq('document_id', documentId)");
    has(fn, 'today >= dueSoonStarts(expires, dueSoonDays)');
    has(fn, 'today >= expires');
  });
  it('one account never reads a document recorded under a person joined with another account', () => {
    const src = read('lib/club-people-own-server.ts');
    has(src, '.every(r => String(r.user_id) === userId) ? person : null');
    assert.equal(src.split('await personOf(orgId, userId,').length - 1, 2, 'the page and the file opener both ask it');
  });
  it('the sweep: one person failing never stops the others; a throw before the hand-over gives the claim back', () => {
    const src = read('lib/club-people-reminders-server.ts');
    has(src, 'remindPerson(person).catch(');
    has(src, "if (!r || (r.status === 'provider_error' && (r.refused || r.throttled)))");
    has(src, 'idempotencyKey: `people-reminder:${claimId}`', 'a claim taken again is a new send');
    has(src, ".is('superseded_by', null).order('id')", 'paged on a unique order');
  });
  it('a pick is its own group, as Coaches’ picks are', () => {
    has(read('lib/club-people-email.ts'), "p_group_key: a.group === 'picked' ? `${groupKind}:${pickPrint(a.keys)}` : groupKind");
  });
  it('the Documents tab offers the door only when a role needs what is missing', () => {
    has(read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx'), "rows.some(r => r.needed && r.status !== 'ok')");
    has(read('lib/club-people-documents-server.ts'), 'needed: l.neededFor.length > 0');
  });
});
