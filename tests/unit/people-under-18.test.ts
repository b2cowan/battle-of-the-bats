import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  buildPeople, minorKey, planSync, proposeDuplicates, reminderAddress,
  type HelperRow, type RoleRow, type SourceSeat,
} from '../../lib/club-people-model.ts';
import { checkImportRows } from '../../lib/club-people-import.ts';
import { auditChangeSentence, PEOPLE_AUDIT_ACTIONS } from '../../lib/member-audit.ts';

/**
 * PEOPLE UNDER 18 (mig 670, /legal "Junior helpers" H1; plan PEOPLE_UNDER_18_PLAN.md): a person under 18 is never matched,
 * merged or joined by email, never given an account, and nothing is emailed to a parent's address until /legal's words exist.
 * The rules are held directly; the source guards pin the paths that must not learn to match a teen by an address.
 */
const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const NOW = '2027-01-01T00:00:00.000Z';

const helper = (over: Partial<HelperRow> & Pick<HelperRow, 'id'>): HelperRow => ({
  userId: null, email: null, first: '', last: '', joinedInto: null, joinedAt: null, createdBy: 'u-admin', addedByName: 'Admin', createdAt: NOW, ...over,
});
const seat = (over: Partial<SourceSeat>): SourceSeat => ({
  source: 'rep_seat', sourceKey: 's1', seat: 'assistant_coach', roleLabel: 'Assistant coach', title: null, teamLabel: '13U AA', seasonLabel: null,
  repTeamId: null, leagueTeamId: null, leagueSeasonId: null, userId: null, email: null, first: '', last: '', ...over,
});

describe('a teen under a parent’s address is not the parent', () => {
  const teen = helper({ id: 'teen', under18: true, email: null, parentEmail: 'parent@example.ca', first: 'Jake', last: 'Moss' });

  it('a seat that arrives at the parent’s address makes its own person and never takes the teen’s row', () => {
    const plan = planSync({
      seats: [seat({ userId: 'u-parent', email: 'Parent@Example.ca', first: 'Pat', last: 'Moss' })],
      helpers: [teen], roles: [], now: NOW,
    });
    assert.equal(plan.setUser.length, 0, 'no account is attached to the teen');
    assert.equal(plan.newHelpers.length, 1, 'the parent is a new person');
    assert.equal(plan.newHelpers[0].email, 'parent@example.ca');
  });

  it('even a stored row that carries both an address and the tick is not found by that address', () => {
    const odd = helper({ id: 'odd', under18: true, email: 'kid@example.ca', first: 'Kid', last: 'Moss' });
    const plan = planSync({ seats: [seat({ userId: 'u-k', email: 'kid@example.ca', first: 'Kid', last: 'Moss' })], helpers: [odd], roles: [], now: NOW });
    assert.equal(plan.setUser.length, 0);
    assert.equal(plan.newHelpers.length, 1);
  });

  it('an adult row is still found by its address (nothing else changed)', () => {
    const adult = helper({ id: 'adult', email: 'dana@example.ca', first: 'Dana', last: 'Q' });
    const plan = planSync({ seats: [seat({ userId: 'u-d', email: 'dana@example.ca', first: 'Dana', last: 'Q' })], helpers: [adult], roles: [], now: NOW });
    assert.deepEqual(plan.setUser, [{ id: 'adult', userId: 'u-d' }]);
    assert.equal(plan.newHelpers.length, 0);
  });
});

describe('the person as the screens read them', () => {
  const teen = helper({ id: 'teen', under18: true, parentEmail: 'parent@example.ca', first: 'Jake', last: 'Moss' });
  const role: RoleRow = {
    id: 'r1', helperId: 'teen', source: 'club', sourceKey: null, seat: null, roleNameId: null, roleLabel: 'Camp helper', title: null, teamLabel: null,
    seasonLabel: null, repTeamId: null, leagueTeamId: null, leagueSeasonId: null, endsWithSeason: false, startedAt: NOW, endedAt: null, endedBy: null,
    endedBySync: false, addedByName: 'Admin', createdAt: NOW,
  };
  it('shows the tick, keeps the parent’s address apart, and has nobody to remind', () => {
    const [p] = buildPeople([teen], [role]);
    assert.equal(p.under18, true);
    assert.equal(p.email, '');
    assert.equal(p.parentEmail, 'parent@example.ca');
    assert.equal(p.reminderTo, null);
  });
  it('an adult is reminded at their own address', () => {
    assert.equal(reminderAddress({ email: 'a@example.ca', under18: false }), 'a@example.ca');
    assert.equal(reminderAddress({ email: null, under18: false }), null);
    assert.equal(reminderAddress({ email: 'a@example.ca', under18: true }), null);
  });
  it('a person under 18 is never offered as a duplicate to join', () => {
    const a = helper({ id: 'a', under18: true, parentEmail: 'p@example.ca', first: 'Jake', last: 'Moss' });
    const b = helper({ id: 'b', under18: true, parentEmail: 'p@example.ca', first: 'Jake', last: 'Moss' });
    const roleOf = (id: string): RoleRow => ({ ...role, id: `r-${id}`, helperId: id });
    const people = buildPeople([a, b], [roleOf('a'), roleOf('b')]);
    assert.equal(people.length, 2);
    assert.deepEqual(proposeDuplicates(people, new Set()), []);
  });
});

describe('who a person under 18 is', () => {
  it('is the name and the parent’s address, never a name alone', () => {
    assert.equal(minorKey('Jake', 'Moss', null), null);
    assert.equal(minorKey('Jake', 'Moss', ''), null);
    assert.equal(minorKey(' jake ', 'MOSS', 'Parent@Example.ca'), minorKey('Jake', 'Moss', 'parent@example.ca'));
    assert.notEqual(minorKey('Jake', 'Moss', 'a@example.ca'), minorKey('Jess', 'Moss', 'a@example.ca'));
  });
});

describe('adding from a file', () => {
  const ctx = { people: new Map<string, string>(), roleNames: ['Camp helper'], where: [] };
  const row = (over: object) => ({ line: 2, first: 'Jake', last: 'Moss', email: '', role: 'Camp helper', team: '', ...over });

  it('a row marked Under 18 needs no email, and a typed one is a parent’s', () => {
    const [none, typed] = checkImportRows([row({ under18: true }), row({ line: 3, first: 'Jess', under18: true, email: 'p@example.ca' })], ctx);
    assert.equal(none.problem, null);
    assert.equal(typed.problem, null);
  });
  it('an adult row still needs an email', () => {
    assert.equal(checkImportRows([row({})], ctx)[0].problem, 'no_email');
  });
  it('a teen’s row never joins an adult who has that address', () => {
    const people = new Map([['p@example.ca', 'Pat Moss']]);
    const [r] = checkImportRows([row({ under18: true, email: 'p@example.ca' })], { ...ctx, people });
    assert.equal(r.joins, null);
  });
  it('the same name and parent address twice in one file holds the second row; a name with no parent address twice is two people', () => {
    const same = checkImportRows([row({ under18: true, email: 'p@example.ca' }), row({ line: 3, under18: true, email: 'p@example.ca' })], ctx);
    assert.equal(same[1].problem, 'twice');
    const noAddress = checkImportRows([row({ under18: true }), row({ line: 3, under18: true })], ctx);
    assert.equal(noAddress[1].problem, null);
  });
  it('a teen already in People under that name and parent address takes the role instead of a second row', () => {
    const minors = new Map([[minorKey('Jake', 'Moss', 'p@example.ca')!, 'Jake Moss']]);
    const [r] = checkImportRows([row({ under18: true, email: 'p@example.ca' })], { ...ctx, minors });
    assert.equal(r.joins, 'Jake Moss');
  });
  it('a malformed parent address is held', () => {
    assert.equal(checkImportRows([row({ under18: true, email: 'not-an-address' })], ctx)[0].problem, 'bad_email');
  });
});

describe('the paths that match by an address leave a person under 18 alone (source guard)', () => {
  const server = read('lib/club-people-server.ts');
  const model = read('lib/club-people-model.ts');

  it('the sync only files an adult under an address', () => {
    assert.match(model, /if \(h\.email && !h\.under18\) byEmail\.set\(h\.email, h\.id\)/);
  });
  it('Add a person finds an existing row by address among adults only', () => {
    assert.match(server, /helpers\.find\(h => !h\.under18 && h\.email === email\)/);
  });
  it('the import keys the people it already holds by address among adults only', () => {
    assert.match(server, /if \(n && h\.email && !h\.under18\) emails\.set\(h\.email, n\)/);
    assert.match(server, /all\.filter\(h => h\.email && !h\.under18\)\.map\(h => \[h\.email as string, rootOf\(h\.id, byId\)\]\)/);
  });
  it('the team document warning finds a person by address among adults only', () => {
    assert.match(read('lib/club-people-warning-server.ts'), /if \(h\.email && !h\.under_18\) byEmail\.set\(h\.email, root\)/);
  });
  it('a person under 18 is never joined, and the tick is refused for an account, a seat and a joined row', () => {
    assert.match(server, /pair\.a\.under18 \|\| pair\.b\.under18/);
    assert.match(server, /no\(409, 'has_account'\)/);
    assert.match(server, /no\(409, 'from_a_seat'\)/);
  });
  it('reminders and "Email everyone" skip a person with nobody to remind', () => {
    assert.match(read('lib/club-people-reminders-server.ts'), /p\.live && p\.remindersOn && p\.reminderTo/);
    assert.match(read('lib/club-people-email.ts'), /p\.reminderTo \? \[\{/);
  });
  it('the database refuses a teen with an address, an account or a join', () => {
    const sql = read('supabase/migrations/670_a_person_under_18_is_never_matched_by_email.sql');
    assert.match(sql, /under_18 AND email IS NULL AND user_id IS NULL AND joined_into IS NULL/);
  });
});

describe('the Documents list says when nobody chases a document (source guard)', () => {
  it('a person under 18 reads "nobody to remind" on the desk and the phone', () => {
    assert.match(read('lib/club-people-documents-server.ts'), /nobodyToRemind: p\.under18/);
    const board = read('components/admin/kit/club/people/PeopleDocumentsBoard.tsx');
    assert.match(board, /r\.nobodyToRemind && <span className=\{css\.email\}>/);
    assert.match(board, /r\.nobodyToRemind \? `, \$\{W\.person\.nobodyToRemind\.toLowerCase\(\)\}`/);
  });
});

describe('after the /review of 2026-12-21: what it found stays fixed', () => {
  it('a cell in the Under 18 column that is not a plain no marks the row (it never falls back to an adult row)', () => {
    const src = read('lib/club-people-import.ts');
    assert.match(src, /const isMarked = \(cell: string\): boolean =>/);
    assert.match(src, /under18: isMarked\(getCell\(r, HEADERS\.under18\)\.value\)/);
  });
  it('the key a teen is matched by is cut at the length they are stored at', () => {
    const long = 'A'.repeat(100);
    assert.equal(minorKey(long, 'Moss', 'p@example.ca'), minorKey('A'.repeat(80), 'Moss', 'p@example.ca'));
  });
  it('the sync and a join cannot write to a row that was ticked under 18 meanwhile', () => {
    const server = read('lib/club-people-server.ts');
    assert.match(server, /\.is\('user_id', null\)\.eq\('under_18', false\); \/\/ a row ticked under 18 meanwhile/);
    assert.match(server, /\.is\('joined_into', null\)\.eq\('under_18', false\)\.select\('id'\)/);
  });
  it('the tick looks again after it writes, takes itself back for a seat or a join, and is written to the Audit log', () => {
    const server = read('lib/club-people-server.ts');
    assert.match(server, /if \(joinedLate \|\| seatLate\)/);
    assert.match(server, /PEOPLE_UNDER_18_SET_ACTION, \{ under18: true \}/);
    assert.match(server, /PEOPLE_UNDER_18_SET_ACTION, \{ under18: false \}/);
  });
  it('the import adds each marked row to the person made for THAT row, not by a line number a request can repeat', () => {
    assert.match(read('lib/club-people-server.ts'), /lineRow\.get\(r\)/);
  });
});

describe('the Audit log says when a person is marked or unmarked under 18', () => {
  it('is a People action with its own sentence', () => {
    assert.ok((PEOPLE_AUDIT_ACTIONS as readonly string[]).includes('people_under_18_set'));
    assert.equal(auditChangeSentence('people_under_18_set', { under18: true }), 'Marked a person as under 18');
    assert.equal(auditChangeSentence('people_under_18_set', { under18: false }), 'Took “Under 18” off a person');
  });
});
