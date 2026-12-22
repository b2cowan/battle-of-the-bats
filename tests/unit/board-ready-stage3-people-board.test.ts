import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { LIMIT_BARRED_CAPS } from '../../lib/member-access.ts';
import { peopleTabs, peoplePersonId } from '../../lib/admin-kit-nav.ts';
import { PEOPLE_WORDS as W } from '../../lib/club-people-words.ts';
import { auditChangeSentence } from '../../lib/member-audit.ts';
import { DUE_SOON_CHOICES, FILE_CLOCKS } from '../../lib/club-people-documents.ts';
import { peopleSetupShows } from '../../lib/place-setup.ts';

/**
 * Board Ready Stage 3, Session 2, second half: THE DOCUMENTS TAB, SETTINGS, DELETE A PERSON, WHAT THE CLUB HOLDS, and the
 * §653 call 3 guard. The pure rules are held directly; the source guards pin the promises (no line, no file; no delete while a
 * role is live; an admin turns People off and nothing else).
 */
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

describe('the tabs', () => {
  it('People · Documents · Document types · Duplicates, and none of them is a person', () => {
    assert.deepEqual(peopleTabs('/x/admin').map(t => t.label), ['People', 'Documents', 'Document types', 'Duplicates']);
    for (const seg of ['documents', 'document-types', 'duplicates', 'setup']) assert.equal(peoplePersonId(`/x/admin/people/${seg}`, '/x/admin'), null);
    assert.equal(peoplePersonId('/x/admin/people/abc', '/x/admin'), 'abc');
  });
});

describe('call 3, overtaken (owner ruling 2026-12-19, "everything in Manage"): whoever limits a member turns off what a limited member can\u2019t hold', () => {
  // ⚖ Club seats Stage 3, ruling 2 (owner 2026-12-21) overtook Board Ready Stage 3's ruling 2: a limited member MAY hold People and
  // its saved files, scoped on the server to their levels' coaches (lib/club-people-scope.ts).
  it('People and its saved files are no longer among the programs a limited member never holds', () => {
    for (const c of ['module_people', 'people_files']) assert.ok(!LIMIT_BARRED_CAPS.includes(c as never), `${c} must be open to a limited member`);
  });
  it('the route no longer keeps access changes for the owner, and has no admin-only turn-off door', () => {
    const src = read('app/api/admin/members/[memberId]/route.ts');
    assert.doesNotMatch(src, /isLimitTurnOffOnly|owner_only_access/);
  });
  it('the dialog reads the barred programs Off for whoever limits the member, and sends them with the limit', () => {
    const src = read('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.doesNotMatch(src, /limitTurnOffCaps|ADMIN_LIMIT_TURN_OFF_CAPS/);
    assert.match(src, /if \(!canChangeAccess\) return caps;[\s\S]*?if \(draftLimited\) \{\s*for \(const m of LIMIT_BARRED_CAPS\)/);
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
    assert.match(srv, /writeOrgAuditFirst\(actor\.orgId, actor\.userId, null, 'people_exported', scope \? /);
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
    assert.match(read('lib/club-people-documents-server.ts'), /people\.filter\(p => p\.live && inPeopleScope\(scope, p\.id\)\)/);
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
  it('lives in People › Setup since Club seats Stage 2C, for the owner and admins; Settings no longer holds it', () => {
    assert.doesNotMatch(read('components/admin/kit/club/SettingsKit.tsx'), /PeopleSettings|PeopleSetup/);
    assert.deepEqual(peopleTabs('/x/admin', { setup: true }).map(t => t.label), ['People', 'Documents', 'Document types', 'Duplicates', 'Setup']);
    assert.match(read('app/[orgSlug]/admin/people/setup/page.tsx'), /if \(!ctx \|\| isOrgBillingSuspended\(ctx\.org\) \|\| !peopleSetupShows\(ctx\.role\)\) redirect\(`\/\$\{encodeURIComponent\(orgSlug\)\}\/admin\/people`\);/);
    assert.match(read('components/admin/AdminBarPlace.tsx'), /peopleSetup: peopleSetupShows\(userRole\),/);
    assert.equal(peopleSetupShows('owner'), true);
    assert.equal(peopleSetupShows('admin'), true);
    assert.equal(peopleSetupShows('treasurer'), false);
    assert.equal(peopleSetupShows('registrar'), false);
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
  it('an admin who does not open People never reaches People › Setup: the place\'s layout answers first', () => {
    // Since Club seats Stage 2C the settings sit inside People, whose layout sends anyone it is not open to the "not yours" screen.
    assert.match(read('app/[orgSlug]/admin/people/layout.tsx'), /if \(!opensPeople\(/);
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
