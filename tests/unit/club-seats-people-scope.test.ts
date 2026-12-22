import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { opensPeople, opensPeopleFiles, deletesInPeople, editsDocumentTypes } from '../../lib/club-people-access.ts';

// lib/club-people-scope.ts imports 'server-only', which node:test cannot load: its one pure function is run from its own source.
interface PeopleScope { helperIds: ReadonlySet<string>; teamIds: ReadonlySet<string> }
const scopeSrc = readFileSync(new URL('../../lib/club-people-scope.ts', import.meta.url), 'utf8');
const inPeopleScope = new Function('scope', 'helperId', /export function inPeopleScope\([^)]*\): boolean \{([\s\S]*?)\n\}/.exec(scopeSrc)![1]) as (scope: PeopleScope | null, helperId: string | null | undefined) => boolean;
import type { OrgRole } from '../../lib/types.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB SEATS STAGE 3, SESSION 3A — A LEVEL HEAD OPENS PEOPLE, AND READS THEIR LEVELS' COACHES ONLY (ruling 2, owner 2026-12-21;
 * /legal CLUB_SEATS_STAGE3_SEATS_REVIEW.md MUST 1). "Their level's coaches" is decided on the SERVER for EVERY door: the list, the
 * person page, the export, the reminders, the Documents tab and the assignment warning. Lifting the bar for the list while the
 * export reads the whole register is the leak, so every route file names itself here and a new one fails the build.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

const org = (planId: string) => ({ planId, subscriptionStatus: 'active', enabledAddons: [] }) as unknown as EntitlementOrg;
const CLUB = org('club');
const member = (role: OrgRole, capabilities: Record<string, boolean> | null = null, limited = false) => ({ role, capabilities, limited });

/** EVERY route under app/api/admin/people that calls requirePeople, each with the word that proves it narrows or refuses. A new
 *  route is not here, so the completeness test below fails until it is added with its answer. */
const ROUTES: Record<string, RegExp> = {
  'route.ts': /inPeopleScope\(gate\.scope/,
  'check/route.ts': /inPeopleScope\(gate\.scope/,
  'document-types/route.ts': /gate\.editsTypes/,
  'document-types/[typeId]/route.ts': /gate\.editsTypes/,
  'documents/export/route.ts': /gate\.scope/,
  'documents/route.ts': /readDocumentsTab\(org, gate\.scope\)/,
  'documents/[documentId]/file/route.ts': /inPeopleScope\(gate\.scope/,
  'documents/[documentId]/route.ts': /inPeopleScope\(gate\.scope/,
  'duplicates/route.ts': /scopedRefusal\(\)/,
  'email/route.ts': /gate\.scope/,
  'import/route.ts': /scopedRefusal\(\)/,
  'roles/[roleId]/route.ts': /scopedRefusal\(\)/,
  'settings/route.ts': /gate\.scope/,
  '[personId]/documents/route.ts': /inPeopleScope\(gate\.scope/,
  '[personId]/held/route.ts': /inPeopleScope\(gate\.scope/,
  '[personId]/route.ts': /inPeopleScope\(gate\.scope/,
};
const route = (f: string) => read(`app/api/admin/people/${f}`);

import { join } from 'node:path';
function routeFiles(dir: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...routeFiles(full, `${prefix}${name}/`));
    else if (name === 'route.ts') out.push(`${prefix}${name}`);
  }
  return out.sort();
}

describe('every People route narrows by the scope, or refuses a level head (a new route fails here)', () => {
  const found = routeFiles(new URL('../../app/api/admin/people', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' '));
  it('the census is complete: every route file that asks requirePeople is listed, and every listed file exists', () => {
    const asking = found.filter(f => route(f).includes('requirePeople('));
    assert.deepEqual(asking, Object.keys(ROUTES).sort(), 'a People route is missing from (or extra in) the census');
  });
  for (const [file, proof] of Object.entries(ROUTES)) {
    it(`${file} reads the scope`, () => {
      const src = route(file);
      assert.match(src, /requirePeople\(req\)/);
      assert.match(src, /gate\.scope|inPeopleScope|outOfScope|scopedRefusal/, 'names the scope at all');
      assert.match(src, proof, 'and does the specific thing this door needs');
    });
  }
});

describe('document types: the owner and admins only, for every write', () => {
  it('the create, the edit and the retire each ask editsTypes before anything is read or written', () => {
    const create = route('document-types/route.ts');
    assert.ok(create.indexOf('gate.editsTypes') > 0 && create.indexOf('gate.editsTypes') < create.indexOf('createDocumentType('), 'POST');
    const one = route('document-types/[typeId]/route.ts');
    for (const method of ['PATCH', 'POST']) {
      const at = one.indexOf(`export const ${method}`);
      const body = one.slice(at, one.indexOf('export const', at + 10) > 0 ? one.indexOf('export const', at + 10) : undefined);
      assert.ok(body.includes('gate.editsTypes'), method);
      assert.ok(body.indexOf('gate.editsTypes') < body.indexOf('await params'), `${method} refuses before it reads`);
    }
  });
  it('the type list is counted over the member\u2019s scope, never the club', () => {
    assert.match(route('document-types/route.ts'), /readDocumentTypes\(gate\.ctx\.org, gate\.scope\)/);
    assert.match(read('lib/club-document-types-server.ts'), /heldAll\.filter\(h => inPeopleScope\(scope, h\.helperId\)\)/);
  });
  it('the page draws no add or edit door for anyone but the owner and admins', () => {
    const ui = read('components/admin/kit/club/people/DocumentTypes.tsx');
    assert.match(ui, /canEdit = userRole === 'owner' \|\| userRole === 'admin'/);
    assert.match(ui, /actions=\{canEdit \?/);
    assert.match(ui, /readOnly = type\.retired \|\| !canEdit/);
  });
});

describe('deleting a file, a document or a person: the owner and admins by default, never a level head', () => {
  it('a person: refused for a level head and for anyone without Open saved files, before anything is read', () => {
    const src = route('[personId]/route.ts');
    const del = src.slice(src.indexOf('export const DELETE'));
    assert.match(del, /if \(gate\.scope\) return scopedRefusal\(\)/);
    assert.ok(del.indexOf('gate.deletes') > 0 && del.indexOf('gate.deletes') < del.indexOf('liveRoleEnds('));
    assert.match(src, /canDelete: gate\.deletes, scoped: !!gate\.scope/);
  });
  it('a file and a document: the route passes `deletes` (never `files`) to the lib, and refuses a level head first', () => {
    const src = route('documents/[documentId]/route.ts');
    assert.match(src, /deleteDocumentFile\(await actorOf\(gate\.ctx\), documentId, gate\.deletes\)/);
    assert.match(src, /deleteDocument\(await actorOf\(gate\.ctx\), documentId, gate\.deletes\)/);
    assert.doesNotMatch(src, /gate\.files/);
    const post = src.slice(src.indexOf('export const POST'), src.indexOf('export const DELETE'));
    assert.ok(post.indexOf('scopedRefusal()') > 0 && post.indexOf('scopedRefusal()') < post.indexOf('deleteDocumentFile('));
    const del = src.slice(src.indexOf('export const DELETE'));
    assert.ok(del.indexOf('scopedRefusal()') > 0 && del.indexOf('scopedRefusal()') < del.indexOf('deleteDocument('));
  });
  it('a document outside the scope reads as gone for every method (PATCH, POST and DELETE look the document up first)', () => {
    const src = route('documents/[documentId]/route.ts');
    assert.equal((src.match(/await scopeRefusal\(gate, documentId\)/g) ?? []).length, 3);
    assert.match(src, /readDoc\(gate\.ctx\.org\.id, documentId\)/);
    assert.match(src, /inPeopleScope\(gate\.scope, doc\.helper_id\) \? null : outOfScope\(\)/);
  });
  it('the page draws no delete door for a level head', () => {
    const ui = read('components/admin/kit/club/people/PersonDocuments.tsx');
    assert.match(ui, /doc\.hasFile && canOpenFiles && !limitedToTeamGroups/);
    assert.match(ui, /!limitedToTeamGroups && \(!doc\.hasFile \|\| canOpenFiles\)/);
    assert.match(read('components/admin/kit/club/people/PersonScreen.tsx'), /data\.canDelete && \(/);
  });
});

describe('opening a saved file: in scope, switched on in Manage, and audit-first', () => {
  it('the file route checks the scope AND the switch before the open, and the lib still writes the line first', () => {
    const src = route('documents/[documentId]/file/route.ts');
    assert.ok(src.indexOf('gate.files') > 0 && src.indexOf('gate.files') < src.indexOf('openDocumentFile('));
    assert.ok(src.indexOf('inPeopleScope(gate.scope') < src.indexOf('openDocumentFile('));
    const srv = read('lib/club-people-documents-server.ts');
    const open = srv.slice(srv.indexOf('export async function openDocumentFile('), srv.indexOf('// ── The removal queue'));
    assert.ok(open.indexOf('writeOrgAuditFirst(') > 0 && open.indexOf('writeOrgAuditFirst(') < open.indexOf('createSignedUrl('), 'no record, no link');
  });
});

describe('the export, the reminders, the Documents tab and the warning narrow on the server', () => {
  it('the Documents tab and the reminder email read ONE function, narrowed inside it', () => {
    const srv = read('lib/club-people-documents-server.ts');
    assert.match(srv, /export async function readLiveDocLines\(org: AgeOrg, read: 'tab' \| 'stored' \| 'synced' = 'tab', scope: PeopleScope \| null = null\)/);
    assert.match(srv, /people\.filter\(p => p\.live && inPeopleScope\(scope, p\.id\)\)/);
    assert.match(srv, /readDocumentsTab\(org: AgeOrg, scope: PeopleScope \| null = null\)[\s\S]*?readLiveDocLines\(org, 'tab', scope\)/);
  });
  it('the export is logged first, says it was scoped, and never reads the whole register for a level head', () => {
    const src = route('documents/export/route.ts');
    assert.match(src, /recordDocumentsExport\(await actorOf\(gate\.ctx\), capped, gate\.scope\)/);
    assert.match(read('lib/club-people-documents-server.ts'), /scope \? \{ rows, scope: 'levels', people: scope\.helperIds\.size \} : \{ rows \}/);
    assert.ok(src.indexOf('recordDocumentsExport(') < src.indexOf("{ ok: true }"), 'the line comes before the answer that lets the file be made');
  });
  it('every door of the reminder email takes the scope, with no default a caller could forget', () => {
    const lib = read('lib/club-people-email.ts');
    for (const fn of ['peopleMailOptions', 'peopleMailCount', 'peopleMailPreview', 'sendPeopleEmail']) {
      assert.match(lib, new RegExp(`export async function ${fn}\\(ctx: AuthContextWithRole, scope: PeopleScope \\| null`), fn);
    }
    assert.match(lib, /readLiveDocLines\(ctx\.org, read, scope\)/);
    const r = route('email/route.ts');
    for (const fn of ['peopleMailOptions', 'peopleMailCount', 'peopleMailPreview', 'sendPeopleEmail']) assert.match(r, new RegExp(`${fn}\\(gate\\.ctx, gate\\.scope`), fn);
  });
  it('the list and a person page carry only the scope\u2019s people, and no club-wide duplicate count', () => {
    assert.match(route('route.ts'), /people: read\.people\.filter\(p => inPeopleScope\(gate\.scope, p\.id\)\), duplicates: 0/);
    assert.match(route('[personId]/route.ts'), /people: read\.people\.filter\(p => inPeopleScope\(gate\.scope, p\.id\)\), duplicates: 0/);
    assert.match(read('lib/club-brief.ts'), /!countsForToday && !ctx\.repGroupIds && opensPeople\(/);
  });
  it('the assignment warning answers only about a person in scope (a person the register does not hold has nothing to leak)', () => {
    assert.match(route('check/route.ts'), /!w\.personId \|\| inPeopleScope\(gate\.scope, w\.personId\)/);
  });
  it('a person page, their documents and the held page answer "gone" outside the scope, before reading', () => {
    for (const f of ['[personId]/route.ts', '[personId]/documents/route.ts', '[personId]/held/route.ts']) {
      const src = route(f);
      assert.ok(src.indexOf('if (!inPeopleScope(gate.scope, personId)) return outOfScope()') > 0, f);
    }
    const held = route('[personId]/held/route.ts');
    assert.ok(held.indexOf('outOfScope()') < held.indexOf('personHeldPage('), 'no Audit line for a person a level head cannot read');
  });
  it('a level head changes a person\u2019s reminders only; every other People write refuses them', () => {
    const src = route('[personId]/route.ts');
    assert.match(src, /if \(gate\.scope && typeof b\.remindersOn !== 'boolean'\) return scopedRefusal\(\)/);
    assert.match(src, /typeof b\.under18 === 'boolean' && !gate\.scope/);
    const post = src.slice(src.indexOf('export const POST'), src.indexOf('export const PATCH'));
    assert.match(post, /if \(gate\.scope\) return scopedRefusal\(\)/);
    assert.match(route('route.ts').slice(route('route.ts').indexOf('export const POST')), /if \(gate\.scope\) return scopedRefusal\(\)/);
  });
  it('a level head\u2019s refusal never says they have no access to People', () => {
    assert.match(read('lib/club-people-auth.ts'), /scopedRefusal = \(\) => NextResponse\.json\(\{ error: W\.settings\.ownerAdmin/);
    assert.doesNotMatch(read('app/[orgSlug]/admin/people/layout.tsx'), /peopleLimited|familiesBarredFor/);
  });
});

describe('the pure answers', () => {
  const scope: PeopleScope = { helperIds: new Set(['a', 'b']), teamIds: new Set(['t1']) };
  it('inPeopleScope: null is everyone; a set is exactly its helpers; an empty scope or no id reads no one', () => {
    assert.equal(inPeopleScope(null, 'z'), true);
    assert.equal(inPeopleScope(null, null), true);
    assert.equal(inPeopleScope(scope, 'a'), true);
    assert.equal(inPeopleScope(scope, 'z'), false);
    assert.equal(inPeopleScope(scope, null), false);
    assert.equal(inPeopleScope(scope, undefined), false);
    assert.equal(inPeopleScope({ helperIds: new Set(), teamIds: new Set() }, 'a'), false);
  });
  it('opensPeople: a limited member who holds People opens it; a coach never does', () => {
    assert.equal(opensPeople(member('staff', { module_people: true }, true), CLUB), true);
    assert.equal(opensPeople(member('staff', null, true), CLUB), false, 'not given People = no place');
    assert.equal(opensPeople(member('coach', { module_people: true }, true), CLUB), false);
  });
  it('deletesInPeople: Open saved files AND no level limit: a limited member with files ON still never deletes', () => {
    assert.equal(deletesInPeople(member('staff', { module_people: true, people_files: true }, true), CLUB), false);
    assert.equal(opensPeopleFiles(member('staff', { module_people: true, people_files: true }, true), CLUB), true, 'they may OPEN');
    assert.equal(deletesInPeople(member('admin'), CLUB), true);
    assert.equal(deletesInPeople(member('owner'), CLUB), true);
    assert.equal(deletesInPeople(member('league_registrar', { people_files: false }), CLUB), false);
    assert.equal(deletesInPeople(member('league_registrar', { people_files: true }), CLUB), true);
  });
  it('editsDocumentTypes: the owner and admins only, never staff or the league admin, limited or not', () => {
    assert.equal(editsDocumentTypes(member('owner'), CLUB), true);
    assert.equal(editsDocumentTypes(member('admin'), CLUB), true);
    for (const role of ['staff', 'league_admin', 'league_registrar', 'treasurer'] as const) {
      assert.equal(editsDocumentTypes(member(role, { module_people: true }), CLUB), false, role);
      assert.equal(editsDocumentTypes(member(role, { module_people: true }, true), CLUB), false, `${role} limited`);
    }
  });
});

describe('/review 2026-12-21: a level head reads no other level’s team names', () => {
  it('the list and the person answers carry their levels’ rep teams only in "where"', () => {
    assert.match(scopeSrc, /export function whereInScope<T extends \{ value: string; kind: string \}>\(scope: PeopleScope, where: readonly T\[\]\): T\[\] \{\s*return where\.filter\(w => w\.kind === 'rteam' && scope\.teamIds\.has\(w\.value\.slice\('rteam:'\.length\)\)\);/);
    assert.match(read('app/api/admin/people/route.ts'), /where: whereInScope\(gate\.scope, read\.where\)/);
    assert.match(read('app/api/admin/people/[personId]/route.ts'), /where: whereInScope\(gate\.scope, read\.where\)/);
  });
});
