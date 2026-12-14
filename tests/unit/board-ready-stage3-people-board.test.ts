import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { ADMIN_LIMIT_TURN_OFF_CAPS, isLimitTurnOffOnly, LIMIT_BARRED_CAPS, limitTurnOffCaps } from '../../lib/member-access.ts';
import { peopleTabs, peoplePersonId } from '../../lib/admin-kit-nav.ts';
import { PEOPLE_WORDS as W } from '../../lib/club-people-words.ts';
import { auditChangeSentence } from '../../lib/member-audit.ts';
import { DUE_SOON_CHOICES, FILE_CLOCKS } from '../../lib/club-people-documents.ts';

/**
 * Board Ready Stage 3, Session 2, second half: THE DOCUMENTS TAB, SETTINGS, DELETE A PERSON, WHAT THE CLUB HOLDS, and the
 * §653 call 3 guard. The pure rules are held directly; the source guards pin the promises (no line, no file; no delete while a
 * role is live; an admin turns People off and nothing else).
 */
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

describe('the tabs', () => {
  it('People · Documents · Document types · Duplicates, and none of them is a person', () => {
    assert.deepEqual(peopleTabs('/x/admin').map(t => t.label), ['People', 'Documents', 'Document types', 'Duplicates']);
    for (const seg of ['documents', 'document-types', 'duplicates']) assert.equal(peoplePersonId(`/x/admin/people/${seg}`, '/x/admin'), null);
    assert.equal(peoplePersonId('/x/admin/people/abc', '/x/admin'), 'abc');
  });
});

describe('call 3: an admin who limits a member turns People off, and only that (§653, owner 2026-12-12)', () => {
  it('the two keys are People and its saved files, and both are barred from a limited member', () => {
    assert.deepEqual([...ADMIN_LIMIT_TURN_OFF_CAPS].sort(), ['module_people', 'people_files']);
    for (const c of ADMIN_LIMIT_TURN_OFF_CAPS) assert.ok(LIMIT_BARRED_CAPS.includes(c), `${c} must be barred for a limited member`);
  });
  it('turning People off is allowed', () => {
    // A registrar holds People by default: the dialog writes an explicit Off.
    assert.equal(isLimitTurnOffOnly('league_registrar', null, { module_people: false }), true);
    assert.equal(isLimitTurnOffOnly('league_registrar', { people_files: true }, { module_people: false, people_files: false }), true);
    // Clearing a grant on a role that does not give it by default reads Off too.
    assert.equal(isLimitTurnOffOnly('staff', { module_people: true }, null), true);
  });
  it('anything else about access is still the owner\'s', () => {
    assert.equal(isLimitTurnOffOnly('league_registrar', null, { module_accounting: true }), false, 'granting another program');
    assert.equal(isLimitTurnOffOnly('league_registrar', { module_people: true }, { module_people: false, manage_members: true }), false, 'a grant beside the turn-off');
    assert.equal(isLimitTurnOffOnly('league_registrar', { module_accounting: true }, null), false, 'clearing another grant');
  });
  it('it can never GIVE People or its files', () => {
    assert.equal(isLimitTurnOffOnly('league_registrar', null, { module_people: true }), false);
    assert.equal(isLimitTurnOffOnly('league_registrar', { people_files: false }, { people_files: true }), false);
    // A role that gives People by default: removing the explicit Off (or the grant) would hand it back.
    assert.equal(isLimitTurnOffOnly('league_registrar', { module_people: false }, null), false);
    assert.equal(isLimitTurnOffOnly('league_registrar', { module_people: true }, null), false);
  });
  it('the route lets an ADMIN through only for that, in a save that leaves the member limited', () => {
    const src = read('app/api/admin/members/[memberId]/route.ts');
    assert.match(src, /isLimitTurnOffOnly\(resultingRole as OrgRole/);
    assert.match(src, /ctx\.role === 'admin' && bodyCaps !== undefined/);
    assert.match(src, /limitedToSomeGroups\(memberId\)/);
    assert.match(src, /if \(!jobOnly && !limitTurnOff\)/, 'every other change keeps owner_only_access');
  });
  it('the dialog sends only the two keys for an admin and still sends anything else to the owner', () => {
    const src = read('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(src, /ownerOnlyTurnsOff = turnsOffAccess\.filter\(a => !ADMIN_LIMIT_TURN_OFF_CAPS\.includes\(a\.module\)\)/);
    assert.match(src, /limitNeedsOwner = canScopeGroups && !canChangeAccess && ownerOnlyTurnsOff\.length > 0/);
    assert.match(src, /limitTurnOffCaps\(role, member\.capabilities\)/);
  });
  it('what the dialog sends is always what the server accepts (one helper, one rule)', () => {
    for (const role of ['league_registrar', 'staff'] as const) {
      const starts: (Record<string, boolean> | null)[] = [null, { module_people: true }, { people_files: true }, { module_people: false }, { module_accounting: true }];
      for (const before of starts) {
        const sent = limitTurnOffCaps(role, before);
        const others = Object.fromEntries(Object.entries(before ?? {}).filter(([k]) => !ADMIN_LIMIT_TURN_OFF_CAPS.includes(k as never)));
        // Only the two keys ever move: anything else the member held is sent back untouched.
        assert.deepEqual(Object.fromEntries(Object.entries(sent ?? {}).filter(([k]) => !ADMIN_LIMIT_TURN_OFF_CAPS.includes(k as never))), others);
        // Both read Off for the role afterwards, so the server's rule takes it unless another grant was in the way.
        if (Object.keys(others).length === 0) assert.equal(isLimitTurnOffOnly(role, before, sent), true, `${role} ${JSON.stringify(before)}`);
      }
    }
  });
});

describe('the Documents tab (ruling 8)', () => {
  it('its Export writes the Audit log line BEFORE the page makes a file, and the page makes none without it', () => {
    const route = read('app/api/admin/people/documents/export/route.ts');
    assert.match(route, /recordDocumentsExport/);
    assert.match(route, /status: 503/);
    const board = read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx');
    assert.ok(board.indexOf("'/documents/export'") < board.indexOf('make();'), 'the log call comes first');
    assert.match(board, /if \(!r\.ok\) \{[^\n]*return; \}\s*\n\s*make\(\)/);
    const srv = read('lib/club-people-documents-server.ts');
    assert.match(srv, /writeOrgAuditFirst\(actor\.orgId, actor\.userId, null, 'people_exported', \{ rows \}\)/);
  });
  it('the list carries names, document names, status and dates: never a file, a file name or an address', () => {
    const srv = read('lib/club-people-documents-server.ts');
    const rows = srv.slice(srv.indexOf('export interface DocumentsTabRow'), srv.indexOf('export interface DocumentsTabRead'));
    assert.ok(!/file|email|address/i.test(rows), 'the row type names no file or address');
    const board = read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx');
    const cols = board.slice(board.indexOf('const EXPORT_COLS'), board.indexOf('const expiresWord'));
    assert.ok(!/email|address|file/i.test(cols));
  });
  it('a person not helping now has no row (nothing is Missing for them)', () => {
    assert.match(read('lib/club-people-documents-server.ts'), /people\.filter\(p => p\.live\)/);
  });
  it('the up-to-date band folds, and the words say what Due soon means', () => {
    assert.equal(W.board.dueNote(60), 'Due soon means it expires within 60 days.');
    assert.match(read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx'), /upShown = upOpen \|\| status === 'ok'/);
  });
});

describe('delete a person (ruling 9; /legal)', () => {
  it('the confirm is /legal\'s sentence, word for word', () => {
    assert.equal(W.person.deleteBody('Dana Lee'), 'Deletes Dana Lee’s record and files for good. We keep no backup copy of the files, so this can’t be undone.');
  });
  it('a live role refuses, naming where each one ends', () => {
    assert.equal(W.person.deleteBlocked('Dana', ['Head coach (ends in Rep teams)']), 'Dana still holds a role: Head coach (ends in Rep teams). End it first, then delete the person.');
    assert.equal(W.person.endsIn('Treasurer', 'Members'), 'Treasurer (ends in Members)');
    const srv = read('lib/club-people-documents-server.ts');
    assert.match(srv, /if \(read\.person\.roles\.some\(r => r\.live\)\) return no\(409, 'live_role'\)/);
  });
  it('the line is written first, the files go through the queue, and a failure is counted, not swallowed', () => {
    const srv = read('lib/club-people-documents-server.ts');
    const body = srv.slice(srv.indexOf('export async function deletePerson'), srv.indexOf('const esc ='));
    assert.ok(body.indexOf("writeOrgAuditFirst(actor.orgId, actor.userId, read.person.id, 'people_deleted'") < body.indexOf(".from('club_helpers').delete()"));
    assert.match(body, /drainFileRemovals/);
    assert.match(W.person.removalLeft(2), /2 files couldn’t be removed yet/);
  });
});

describe('what the club holds about {name}', () => {
  it('is one page with an Audit log line first, no file and no file name, never cached', () => {
    const route = read('app/api/admin/people/[personId]/held/route.ts');
    assert.match(route, /no-store/);
    const srv = read('lib/club-people-documents-server.ts');
    const body = srv.slice(srv.indexOf('export async function personHeldPage'));
    assert.ok(body.indexOf("'people_exported', { person: true }") < body.indexOf('<!doctype html>'));
    assert.ok(!/file_name|file_path|createSignedUrl/.test(body), 'the page names no file');
    assert.match(body, /esc\(person\.name\)|esc\(W\.person\.held\(person\.name\)\)/, 'every name is escaped');
  });
  it('the Audit log reads a person export differently from the list export', () => {
    assert.equal(auditChangeSentence('people_exported', { person: true }), 'Exported what the club holds about a person');
    assert.equal(auditChangeSentence('people_exported', { rows: 3 }), 'Exported who is missing a document');
  });
});

describe('Settings › People and documents (ruling 7)', () => {
  it('reads and writes only the three settings, and the three words are the club\'s own', () => {
    assert.deepEqual(Object.keys(W.settings.clock), ['when_stopped', '12_months', '36_months', 'until_deleted']);
    assert.equal(W.settings.dueSoon(60), '60 days before it expires');
    const srv = read('lib/club-people-documents-server.ts');
    assert.match(srv, /isDueSoon\(input\.dueSoonDays\)/);
    assert.deepEqual([...DUE_SOON_CHOICES], [30, 60, 90]);
    assert.deepEqual([...FILE_CLOCKS], Object.keys(W.settings.clock), 'every clock the server accepts has a word, and the other way round');
  });
  it('the card shows on both Settings pages, where the club has People', () => {
    const src = read('components/admin/kit/club/SettingsKit.tsx');
    assert.equal((src.match(/<PeopleSettingsCard/g) ?? []).length, 2);
    assert.equal((src.match(/hasModuleEntitlement\(currentOrg, 'module_people'\) && <PeopleSettingsCard/g) ?? []).length, 2);
  });
});

describe('after the review of 8e1a9ab2b (2026-12-12): the defects it found stay fixed', () => {
  it('the missing-documents export is about no one person, so the Audit log names no one', () => {
    const src = read('app/api/admin/members/audit/route.ts');
    assert.match(src, /targetId \? names\.get\(targetId\) \?\? 'Deleted person' : null/);
  });
  it('the CSV export can never run as a spreadsheet formula, header row included', () => {
    const src = read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx');
    assert.match(src, /generateCSV\(formulaSafeRow\(serializeHeaders\(EXPORT_COLS\)\), serializeRows\(exportRows\(\), EXPORT_COLS\)\.map\(formulaSafeRow\)\)/);
  });
  it('the Settings card shows nothing to an admin who does not open People, never an error a refresh cannot fix', () => {
    const src = read('components/admin/kit/club/PeopleSettingsCard.tsx');
    assert.match(src, /r\.status === 403 \? null/);
    assert.match(src, /if \(notYours\) return null;/);
  });
  it('the admin turn-off door opens only for a real role a limit can narrow', () => {
    const src = read('app/api/admin/members/[memberId]/route.ts');
    assert.match(src, /Object\.hasOwn\(ROLE_DEFAULTS, resultingRole\) && !GROUP_UNSCOPED_ROLES\.includes\(resultingRole\)/);
  });
  it('a renewal looks under every row joined into the person, and a late-filed older paper never displaces a newer one', () => {
    const src = read('lib/club-people-documents-server.ts');
    assert.match(src, /\.in\('helper_id', person\.ids\)\.eq\('type_id', type\.id\)\.is\('superseded_by', null\)/);
    assert.match(src, /String\(c\.received_on\) > received/);
    assert.match(src, /superseded_by: newer\.id/);
  });
  it('deleting a renewal takes the file clock off the copy it brings back', () => {
    const src = read('lib/club-people-documents-server.ts');
    assert.match(src, /\.eq\('superseded_by', documentId\)/);
    assert.match(src, /update\(\{ file_remove_after: null, updated_at: new Date\(\)\.toISOString\(\) \}\)/);
  });
  it('a bad type id says the type is gone, not the person', () => {
    const src = read('lib/club-people-documents-server.ts');
    assert.match(src, /if \(!isUuid\(input\.typeId\)\) return no\(404, 'type_gone'\);/);
  });
});
