import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  buildDocLines, documentStatus, dueSoonStarts, neededFor, readDay, STATUS_ORDER, STATUS_WORDS,
  type HeldDoc, type RoleForNeed, type TypeRule,
} from '../../lib/club-people-documents.ts';
import { AUDIT_LOG_ACTIONS, PEOPLE_AUDIT_ACTIONS, auditChangeSentence, isPeopleAuditAction } from '../../lib/member-audit.ts';
import { ORG_FILE_BUCKETS } from '../../lib/org-storage-purge.ts';
import { PEOPLE_WORDS } from '../../lib/club-people-words.ts';

/**
 * Board Ready Stage 3, Session 2: A PERSON'S DOCUMENTS (rulings 5, 6, 17, 18; /legal B1, B3, B4, B6). The rules are pure, so each
 * is held without a database; the source guards pin the two promises a policy sentence will make (no line, no link; a bucket
 * that club deletion finds).
 */
const role = (o: Partial<RoleForNeed>): RoleForNeed => ({ source: 'member', seat: 'admin', roleNameId: null, live: true, label: 'Admin', ...o });
const type = (o: Partial<TypeRule>): TypeRule => ({ id: 't1', name: 'First aid', neededBy: [], retired: false, lastsMonths: 36, ...o });
const doc = (o: Partial<HeldDoc>): HeldDoc => ({ id: 'd1', typeId: 't1', receivedOn: '2026-01-01', expiresOn: null, supersededBy: null, createdAt: '2026-01-02T00:00:00Z', ...o });

describe('status comes from dates only', () => {
  it('Up to date, Due soon, Expired, from the club\'s own window', () => {
    assert.equal(documentStatus(null, '2027-04-12', 60), 'ok', 'never expires');
    assert.equal(documentStatus('2027-12-31', '2027-04-12', 60), 'ok');
    assert.equal(documentStatus('2027-06-11', '2027-04-12', 60), 'soon', '60 days left is the first Due soon day');
    assert.equal(documentStatus('2027-06-12', '2027-04-12', 60), 'ok', '61 days left is still Up to date');
    assert.equal(documentStatus('2027-06-12', '2027-04-12', 90), 'soon', 'a 90-day window reaches it');
    assert.equal(documentStatus('2027-04-13', '2027-04-12', 30), 'soon', 'the last good day');
    assert.equal(documentStatus('2027-04-12', '2027-04-12', 30), 'expired', 'a document expires ON the day it names');
    assert.equal(documentStatus('2024-03-03', '2027-04-12', 30), 'expired');
  });
  it('the first day it reads Due soon is its expiry minus the window', () => {
    assert.equal(dueSoonStarts('2027-06-01', 60), '2027-04-02');
  });
  it('the statuses are worded for a date, never a judgment (words record: "Up to date", not "Valid")', () => {
    assert.deepEqual(STATUS_ORDER, ['missing', 'expired', 'soon', 'ok']);
    assert.equal(STATUS_WORDS.ok, 'Up to date');
    assert.ok(!Object.values(STATUS_WORDS).some(w => /valid|clear|pass|fail/i.test(w)));
  });
});

describe('Needed for (ruling 18)', () => {
  const t = type({ neededBy: ['group:board', 'group:coaches'] });
  it('names the live roles that need the type, once each, in the roles\' order', () => {
    const roles = [role({ seat: 'admin', label: 'Admin' }), role({ source: 'rep_seat', seat: 'head_coach', label: 'Head coach' }), role({ source: 'league_coach', seat: 'league_coach', label: 'House league coach' }), role({ source: 'rep_seat', seat: 'assistant_coach', label: 'Head coach' })];
    assert.deepEqual(neededFor(roles, t), ['Admin', 'Head coach', 'House league coach']);
  });
  it('an ended role needs nothing, a retired type needs no one', () => {
    assert.deepEqual(neededFor([role({ live: false })], t), []);
    assert.deepEqual(neededFor([role({})], type({ neededBy: ['group:board'], retired: true })), []);
  });
});

describe('the Documents card\'s lines', () => {
  const base = { today: '2027-04-12', dueSoonDays: 60 };
  const board = type({ id: 'board', name: 'Vulnerable sector check', neededBy: ['group:board'] });
  const first = type({ id: 'aid', name: 'First aid', neededBy: ['group:coaches'] });
  const respect = type({ id: 'rs', name: 'Respect in Sport', neededBy: ['group:coaches', 'group:board'], lastsMonths: null });
  const roles = [role({ seat: 'admin', label: 'Admin' }), role({ source: 'rep_seat', seat: 'head_coach', label: 'Head coach' })];

  it('a needed type with no document is Missing; the worst status leads, then the type name', () => {
    const { lines } = buildDocLines({
      ...base, roles, live: true, types: [board, first, respect],
      docs: [doc({ id: 'a', typeId: 'aid', expiresOn: '2027-03-03' }), doc({ id: 'b', typeId: 'rs', expiresOn: null })],
    });
    assert.deepEqual(lines.map(l => [l.type.name, l.status]), [['Vulnerable sector check', 'missing'], ['First aid', 'expired'], ['Respect in Sport', 'ok']]);
    assert.equal(lines[0].doc, null);
    assert.deepEqual(lines[0].neededFor, ['Admin']);
  });

  it('renewing: the renewed copy is an earlier line and the new one is current', () => {
    const { lines, earlier } = buildDocLines({
      ...base, roles, live: true, types: [first],
      docs: [doc({ id: 'old', typeId: 'aid', receivedOn: '2024-03-03', expiresOn: '2027-03-03', supersededBy: 'new' }),
        doc({ id: 'new', typeId: 'aid', receivedOn: '2027-04-12', expiresOn: '2030-04-12' })],
    });
    assert.equal(lines[0].doc?.id, 'new');
    assert.equal(lines[0].status, 'ok');
    assert.deepEqual(earlier.map(d => d.id), ['old']);
  });

  it('a person not helping now is never Missing, but still shows what they hold', () => {
    const { lines } = buildDocLines({
      ...base, roles: roles.map(r => ({ ...r, live: false })), live: false, types: [board, first],
      docs: [doc({ typeId: 'aid', expiresOn: '2027-12-01' })],
    });
    assert.deepEqual(lines.map(l => [l.type.id, l.status]), [['aid', 'ok']]);
  });

  it('a document held for a type nobody needs of them still shows, with no Needed for', () => {
    const { lines } = buildDocLines({ ...base, roles: [role({ seat: 'staff', label: 'Staff' })], live: true, types: [board], docs: [doc({ typeId: 'board', expiresOn: '2027-09-01' })] });
    assert.deepEqual(lines.map(l => [l.status, l.neededFor]), [['ok', []]]);
  });

  it('a retired type needs nothing, but a document of it already held still shows', () => {
    const retired = type({ id: 'old', name: 'Old check', neededBy: ['group:board'], retired: true });
    assert.deepEqual(buildDocLines({ ...base, roles, live: true, types: [retired], docs: [] }).lines, []);
    assert.equal(buildDocLines({ ...base, roles, live: true, types: [retired], docs: [doc({ typeId: 'old', expiresOn: '2026-01-01' })] }).lines[0].status, 'expired');
  });
});

describe('a typed date', () => {
  it('is a real calendar day or nothing', () => {
    assert.equal(readDay('2027-04-12'), '2027-04-12');
    for (const bad of ['2027-02-30', '2027-13-01', 'Apr 12, 2027', '', null, undefined, 20270412]) assert.equal(readDay(bad), null, String(bad));
  });
});

describe('the Audit log lists every People kind, ids only (/legal B4)', () => {
  it('each kind is on the owner\'s log, has a sentence, and says "opened", never "viewed"', () => {
    for (const a of PEOPLE_AUDIT_ACTIONS) {
      assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(a), `${a} is listed`);
      assert.equal(isPeopleAuditAction(a), true);
      const s = auditChangeSentence(a, {});
      assert.ok(s && s !== a, `${a} has a sentence`);
      assert.ok(!/view/i.test(s ?? ''), `${a}: never "viewed"`);
    }
    assert.equal(auditChangeSentence('people_file_opened', {}), 'Opened a document file');
  });
  it('Session 1\'s join answers are on the log now (they were written and never listed)', () => {
    for (const a of ['people_joined', 'people_join_undone', 'people_not_same']) assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(a), a);
  });
});

describe('the promises a policy sentence will make', () => {
  const server = readFileSync(new URL('../../lib/club-people-documents-server.ts', import.meta.url), 'utf8');
  const audit = readFileSync(new URL('../../app/api/admin/members/audit/route.ts', import.meta.url), 'utf8');

  it('NO LINE, NO LINK: the open is written first, and the link is made only after it', () => {
    const open = server.slice(server.indexOf('export async function openDocumentFile'));
    const written = open.indexOf('writeOrgAuditFirst(');
    const signed = open.indexOf('createSignedUrl(');
    assert.ok(written > 0 && signed > written, 'writeOrgAuditFirst comes before createSignedUrl');
    assert.match(open, /return 'unrecorded'/);
    assert.match(open, /createSignedUrl\(cur\.file_path, 3600/, 'a one-hour link');
  });
  it('the line holds ids only: never a file or document name', () => {
    const open = server.slice(server.indexOf('export async function openDocumentFile'), server.indexOf('// ── The removal queue'));
    assert.match(open, /\{ documentId \}/);
    assert.ok(!/file_name\s*[,}]\s*\)/.test(open.split('writeOrgAuditFirst(')[1]?.split(')')[0] ?? ''), 'no file name in the payload');
  });
  it('the bucket is listed so deleting a club finds its people files', () => {
    assert.ok((ORG_FILE_BUCKETS as readonly string[]).includes('club-people-files'));
  });
  it('a person\'s row is named at read time and reads "Deleted person" once gone', () => {
    assert.match(audit, /Deleted person/);
  });
  it('the add-file notice is /legal\'s words, with the club\'s own clock', () => {
    assert.equal(PEOPLE_WORDS.docs.notice('Priya', '12_months'),
      'Priya should know the club keeps this file. Only people you give document access to, and Priya when signed in, can open it, and each time it is opened FieldLogicHQ records who and when. It is deleted 12 months after Priya stops helping the club, unless you change that in People › Setup. You can delete it yourself at any time.');
    // Club seats Stage 2C (ruling 8): someone who can't open People › Setup reads who changes it, never the place.
    assert.match(PEOPLE_WORDS.docs.notice('Priya', '12_months', false), /stops helping the club, unless the club’s owner or an admin changes that\. You can/);
    assert.match(PEOPLE_WORDS.docs.notice('Priya', 'until_deleted'), /It stays until you delete it\./);
    assert.match(PEOPLE_WORDS.docs.notice('Priya', '36_months'), /36 months after Priya stops helping/);
    // Walk §675 call 3 (2026-12-15): "stops helping" waits 30 days (the stored value is unchanged).
    assert.match(PEOPLE_WORDS.docs.notice('Priya', 'when_stopped'), /deleted 30 days after Priya stops helping/);
    assert.equal(PEOPLE_WORDS.settings.clock.when_stopped, '30 days after they stop helping');
  });
});
