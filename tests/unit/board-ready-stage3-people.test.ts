import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROLE_DEFAULTS, ALL_CAPABILITY_KEYS } from '../../lib/roles.ts';
import { PLAN_CONFIG } from '../../lib/plan-config.ts';
import { MODULE_CATALOG } from '../../lib/plan-module-entitlements.ts';
import { LIMIT_BARRED_CAPS, LIMIT_BARRED_PROGRAMS, MEMBER_PROGRAMS, whatTheyCanOpen } from '../../lib/member-access.ts';
import { opensPeople, opensPeopleFiles } from '../../lib/club-people-access.ts';
import {
  buildPeople, firstNamesClose, planSync, proposeDuplicates, roleLine, rootOf, splitName,
  type HelperRow, type RoleRow, type RoleView, type SourceSeat,
} from '../../lib/club-people-model.ts';
import { checkImportRows } from '../../lib/club-people-import.ts';
import { clubPlaceGroups, kitPeopleLink, peoplePersonId, peopleTabs } from '../../lib/admin-kit-nav.ts';
import type { OrgRole } from '../../lib/types.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * BOARD READY STAGE 3, SESSION 1 — THE CLUB'S PEOPLE: THE RECORD AND THE LIST (owner rulings 2026-12-09, plan
 * BOARD_READY_PLAN.md §5 Stage 3). Who opens it and its saved files (ruling 2), where it sits (rulings 3, 14), one person on
 * a fact (ruling 1) across every source, a close name only a question with an exact Undo, the sync's role ends, the import's
 * check, and the gate every route asks.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const org = (planId: string, extra: Partial<EntitlementOrg> = {}) =>
  ({ planId, subscriptionStatus: 'active', enabledAddons: [], ...extra }) as unknown as EntitlementOrg;
const CLUB = org('club');
const member = (role: OrgRole, capabilities: Record<string, boolean> | null = null, limited = false) => ({ role, capabilities, limited });

describe('who opens People and its saved files (ruling 2)', () => {
  it('People is on by default for owner, admin, league admin and registrar; files for owner and admin only', () => {
    assert.ok(ALL_CAPABILITY_KEYS.includes('module_people'));
    assert.ok(ALL_CAPABILITY_KEYS.includes('people_files'));
    for (const [role, caps] of Object.entries(ROLE_DEFAULTS)) {
      if (role === 'owner') continue;
      assert.equal(caps.has('module_people'), ['admin', 'league_admin', 'league_registrar'].includes(role), `People: ${role}`);
      assert.equal(caps.has('people_files'), role === 'admin', `files: ${role}`);
    }
    for (const role of ['owner', 'admin', 'league_admin', 'league_registrar'] as const) assert.ok(opensPeople(member(role), CLUB), role);
    for (const role of ['treasurer', 'staff', 'official', 'coach'] as const) assert.ok(!opensPeople(member(role), CLUB), role);
    for (const role of ['owner', 'admin'] as const) assert.ok(opensPeopleFiles(member(role), CLUB), role);
    assert.ok(!opensPeopleFiles(member('league_registrar'), CLUB), 'a registrar opens People, not the files');
  });
  it('either is given to anyone by name; files open nothing without People', () => {
    assert.ok(opensPeople(member('treasurer', { module_people: true }), CLUB));
    assert.ok(opensPeopleFiles(member('league_registrar', { people_files: true }), CLUB), 'the screening officer');
    assert.ok(!opensPeopleFiles(member('treasurer', { people_files: true }), CLUB), 'files without People open nothing');
    assert.ok(!opensPeople(member('admin', { module_people: false }), CLUB));
  });
  it('never a coach, never a member limited to some teams', () => {
    assert.ok(!opensPeople(member('coach', { module_people: true }), CLUB));
    // Club seats Stage 3, ruling 2 (owner 2026-12-21): a member limited to some levels who holds People opens it (scoped on the server).
    assert.ok(opensPeople(member('staff', { module_people: true }, true), CLUB));
    // Club seats Stage 3, ruling 2 (owner 2026-12-21): a limited member may hold People and its files (scoped to their levels' coaches).
    assert.ok(!LIMIT_BARRED_PROGRAMS.includes('module_people'));
    assert.ok(!LIMIT_BARRED_CAPS.includes('people_files'));
  });
  it('rides League Plus and both Club bands; absent below (ruling 14)', () => {
    for (const p of ['league', 'club', 'club_large'] as const) assert.ok(PLAN_CONFIG[p].moduleEntitlements.includes('module_people'), p);
    for (const p of ['tournament', 'tournament_plus', 'team'] as const) assert.ok(!PLAN_CONFIG[p].moduleEntitlements.includes('module_people'), p);
    assert.ok(!opensPeople(member('owner'), org('tournament_plus')));
    assert.ok(MODULE_CATALOG.some(m => m.key === 'module_people'));
    assert.equal(kitPeopleLink({ base: '/c/admin', opens: false, isCanceled: false, tournamentTier: false }), null);
    assert.equal(kitPeopleLink({ base: '/c/admin', opens: true, isCanceled: true, tournamentTier: false }), null);
  });
  it('Manage member lists People after Families, only on a plan that carries it', () => {
    const i = MEMBER_PROGRAMS.findIndex(p => p.module === 'module_people');
    assert.equal(MEMBER_PROGRAMS[i - 1]?.module, 'module_families');
    assert.ok(whatTheyCanOpen({ role: 'treasurer', capabilities: null }, CLUB).some(r => r.module === 'module_people' && !r.roleDefault));
    assert.ok(!whatTheyCanOpen({ role: 'admin', capabilities: null }, org('tournament_plus')).some(r => r.module === 'module_people'));
  });
  it('Manage member folds "Open saved files" under People', () => {
    const src = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(src, /a\.module === 'module_people' && canChangeAccess && !barred \? 'people'/);
    assert.match(src, /fold === 'people' && draftOpens\('module_people'\)/);
    assert.match(src, /setCap\('people_files', on\)/);
  });
});

describe('where it sits (ruling 3)', () => {
  // ⚖ Club seats Stage 1 (asks 1 and 2, owner 2026-12-18): People and Families are Community, People right after Families.
  it('in Community, right after Families', () => {
    const k = (key: string) => ({ key });
    const groups = clubPlaceGroups({
      programs: [k('rep-teams'), k('accounting'), k('families'), k('public-site')], alsoOnPlan: [], organization: k('org'),
      communications: k('club-emails'), sponsorships: k('sponsorships'), people: k('people'),
    });
    assert.deepEqual(groups.find(g => g.key === 'community')!.places.map(p => p.key), ['families', 'people']);
    assert.deepEqual(clubPlaceGroups({ programs: [], alsoOnPlan: [], organization: null, people: k('people') }).map(g => [g.key, g.places.map(p => p.key)]),
      [['community', ['people']]], 'without Families, People holds Community alone');
  });
  it('tabs People · Documents · Document types · Duplicates; a person is a record page, not a tab', () => {
    assert.deepEqual(peopleTabs('/c/admin').map(t => t.label), ['People', 'Documents', 'Document types', 'Duplicates']);
    assert.equal(peoplePersonId('/c/admin/people/abc', '/c/admin'), 'abc');
    assert.equal(peoplePersonId('/c/admin/people/duplicates', '/c/admin'), null);
    assert.equal(peoplePersonId('/c/admin/people', '/c/admin'), null);
  });
});

// ── The model ─────────────────────────────────────────────────────────────────────────────────

const T0 = '2027-01-01T00:00:00.000Z';
const seat = (over: Partial<SourceSeat> & Pick<SourceSeat, 'source' | 'sourceKey'>): SourceSeat => ({
  seat: 'admin', roleLabel: 'Admin', title: null, teamLabel: null, seasonLabel: null, repTeamId: null, leagueTeamId: null,
  leagueSeasonId: null, userId: null, email: null, first: '', last: '', ...over,
});
/** Apply a plan the way the server does, so a test can run the sync twice. */
function apply(helpers: HelperRow[], roles: RoleRow[], plan: ReturnType<typeof planSync>, now = T0) {
  const ids = new Map<string, string>();
  let n = helpers.length;
  for (const h of plan.newHelpers) {
    const id = `h${++n}`;
    ids.set(h.key, id);
    helpers.push({ id, userId: h.userId, email: h.email, first: h.first, last: h.last, joinedInto: null, joinedAt: null, createdBy: null, addedByName: null, createdAt: now });
  }
  for (const u of plan.setUser) helpers.find(h => h.id === u.id)!.userId = u.userId;
  let m = roles.length;
  for (const r of plan.insertRoles) {
    roles.push({ id: `r${++m}`, helperId: ids.get(r.helperRef) ?? r.helperRef, source: r.source, sourceKey: r.sourceKey, seat: r.seat, roleNameId: null,
      roleLabel: r.roleLabel, title: r.title, teamLabel: r.teamLabel, seasonLabel: r.seasonLabel, repTeamId: r.repTeamId, leagueTeamId: r.leagueTeamId,
      leagueSeasonId: r.leagueSeasonId, endsWithSeason: false, startedAt: now, endedAt: null, endedBy: null, endedBySync: false, addedByName: null, createdAt: now });
  }
  for (const e of plan.endRoles) Object.assign(roles.find(r => r.id === e.id)!, { endedAt: e.endedAt, endedBySync: true });
  for (const id of plan.reopenRoles) Object.assign(roles.find(r => r.id === id)!, { endedAt: null, endedBySync: false });
  for (let i = roles.length - 1; i >= 0; i--) if (plan.dropRoles.includes(roles[i].id)) roles.splice(i, 1);
}

describe('one person on a fact (ruling 1)', () => {
  // Tab 9's worked example: Jordan Patel is the VP of rep (Admin seat, same account), an assistant coach on 13U AA, and a
  // house-league coach whose row carries the same address but no account yet.
  const jordan = [
    seat({ source: 'member', sourceKey: 'm1:admin', seat: 'admin', roleLabel: 'Admin', title: 'VP of rep', userId: 'u-j', email: 'Jordan.Patel@example.ca', first: 'Jordan', last: 'Patel' }),
    seat({ source: 'rep_seat', sourceKey: 's1', seat: 'assistant_coach', roleLabel: 'Assistant coach', teamLabel: '13U AA', userId: 'u-j', email: 'jordan.patel@example.ca', first: 'Jordan', last: 'Patel' }),
    seat({ source: 'league_coach', sourceKey: 'c1', seat: 'league_coach', roleLabel: 'House league coach', teamLabel: 'U11 Blue', seasonLabel: '2027', userId: null, email: ' JORDAN.PATEL@example.ca ', first: 'Jordan', last: 'Patel' }),
  ];
  it('the same account or the same email is one row, whatever the order of the sources', () => {
    for (const seats of [jordan, [...jordan].reverse()]) {
      const helpers: HelperRow[] = [];
      const roles: RoleRow[] = [];
      apply(helpers, roles, planSync({ seats, helpers, roles, now: T0 }));
      const people = buildPeople(helpers, roles);
      assert.equal(people.length, 1, 'one person');
      assert.equal(people[0].roles.length, 3, 'three roles');
      assert.equal(people[0].email, 'jordan.patel@example.ca');
      assert.equal(people[0].userId, 'u-j');
      assert.equal(people[0].roles[0].title, 'VP of rep', 'members first, the title shown');
    }
  });
  it('a second sync changes nothing', () => {
    const helpers: HelperRow[] = [];
    const roles: RoleRow[] = [];
    apply(helpers, roles, planSync({ seats: jordan, helpers, roles, now: T0 }));
    const again = planSync({ seats: jordan, helpers, roles, now: T0 });
    assert.deepEqual(again, { newHelpers: [], setUser: [], setName: [], insertRoles: [], refreshRoles: [], endRoles: [], reopenRoles: [], dropRoles: [] });
  });
  it('a person the club added by hand is found again by the seat that arrives later, and gains the account', () => {
    const helpers: HelperRow[] = [{ id: 'h0', userId: null, email: 'sam.liu@example.ca', first: 'Sam', last: 'Liu', joinedInto: null, joinedAt: null, createdBy: 'u-a', addedByName: 'Aisha Noor', createdAt: T0 }];
    const roles: RoleRow[] = [];
    const plan = planSync({ seats: [seat({ source: 'rep_seat', sourceKey: 's9', seat: 'assistant_coach', roleLabel: 'Assistant coach', userId: 'u-s', email: 'SAM.LIU@example.ca' })], helpers, roles, now: T0 });
    assert.equal(plan.newHelpers.length, 0);
    assert.deepEqual(plan.setUser, [{ id: 'h0', userId: 'u-s' }]);
    assert.equal(plan.insertRoles[0].helperRef, 'h0');
  });
  it('two different addresses with no shared account stay two people (a close name is only a question)', () => {
    const seats = [
      seat({ source: 'league_coach', sourceKey: 'c2', seat: 'league_coach', roleLabel: 'House league coach', email: 'ben.hart@example.ca', first: 'Ben', last: 'Hart' }),
      seat({ source: 'rep_seat', sourceKey: 's2', seat: 'assistant_coach', roleLabel: 'Assistant coach', userId: 'u-b', email: 'bhart@example.ca', first: 'Benjamin', last: 'Hart' }),
    ];
    const helpers: HelperRow[] = [];
    const roles: RoleRow[] = [];
    apply(helpers, roles, planSync({ seats, helpers, roles, now: T0 }));
    const people = buildPeople(helpers, roles);
    assert.equal(people.length, 2);
    const pairs = proposeDuplicates(people, new Set());
    assert.equal(pairs.length, 1, 'Ben Hart and Benjamin Hart are a question');
    assert.equal(pairs[0].a.userId, 'u-b', 'the row with an account is the one kept');
    // Answered "Not the same person": never asked again.
    assert.equal(proposeDuplicates(people, new Set([pairs[0].key])).length, 0);
  });
});

describe('joining is a pointer, so Undo is exact (ruling 1)', () => {
  const h = (id: string, email: string, first: string, joinedInto: string | null = null): HelperRow =>
    ({ id, userId: null, email, first, last: 'Hart', joinedInto, joinedAt: joinedInto ? T0 : null, createdBy: 'u-a', addedByName: null, createdAt: T0 });
  const role = (id: string, helperId: string, label: string): RoleRow => ({
    id, helperId, source: 'club', sourceKey: null, seat: null, roleNameId: 'n1', roleLabel: label, title: null, teamLabel: null, seasonLabel: null,
    repTeamId: null, leagueTeamId: null, leagueSeasonId: null, endsWithSeason: false, startedAt: T0, endedAt: null, endedBy: null, endedBySync: false, addedByName: 'Aisha Noor', createdAt: T0,
  });
  it('a joined row folds into the row it was joined into, roles and all; clearing the pointer splits them back', () => {
    const roles = [role('r1', 'a', 'Umpire'), role('r2', 'b', 'Bench helper')];
    const joined = buildPeople([h('a', 'ben.hart@example.ca', 'Ben'), h('b', 'bhart@example.ca', 'Benjamin', 'a')], roles);
    assert.equal(joined.length, 1);
    assert.deepEqual(joined[0].roles.map(r => r.label).sort(), ['Bench helper', 'Umpire']);
    assert.deepEqual(joined[0].joined.map(j => j.email), ['bhart@example.ca']);
    const undone = buildPeople([h('a', 'ben.hart@example.ca', 'Ben'), h('b', 'bhart@example.ca', 'Benjamin')], roles);
    assert.equal(undone.length, 2);
  });
  it('a seat arriving by the joined row\'s address still lands on the joined row, and reads as the kept person', () => {
    const helpers = [h('a', 'ben.hart@example.ca', 'Ben'), h('b', 'bhart@example.ca', 'Benjamin', 'a')];
    const plan = planSync({ seats: [seat({ source: 'league_coach', sourceKey: 'c7', seat: 'league_coach', roleLabel: 'House league coach', email: 'bhart@example.ca' })], helpers, roles: [], now: T0 });
    assert.equal(plan.insertRoles[0].helperRef, 'b');
    assert.equal(rootOf('b', new Map(helpers.map(x => [x.id, x]))), 'a');
  });
});

describe('roles end, and Not helping now (rulings 1 and 16)', () => {
  it('a seat that is gone ends on its own date, never deletes; the person is Not helping now since the last end', () => {
    const helpers: HelperRow[] = [];
    const roles: RoleRow[] = [];
    const kelly = seat({ source: 'league_coach', sourceKey: 'c3', seat: 'league_coach', roleLabel: 'House league coach', teamLabel: 'U13 Gold', seasonLabel: '2026', email: 'kbrandt@example.ca', first: 'Kelly', last: 'Brandt' });
    apply(helpers, roles, planSync({ seats: [kelly], helpers, roles, now: '2026-04-01T00:00:00.000Z' }), '2026-04-01T00:00:00.000Z');
    const plan = planSync({ seats: [], helpers, roles, goneAt: new Map([[roles[0].id, '2026-10-15T16:00:00.000Z']]), now: '2026-11-01T00:00:00.000Z' });
    assert.deepEqual(plan.endRoles, [{ id: roles[0].id, endedAt: '2026-10-15T16:00:00.000Z' }]);
    apply(helpers, roles, plan);
    const [p] = buildPeople(helpers, roles);
    assert.equal(p.live, false);
    assert.equal(p.notHelpingSince, '2026-10-15T16:00:00.000Z');
    // Coaching again next season: a new role on the same row.
    const again = planSync({ seats: [{ ...kelly, sourceKey: 'c4', seasonLabel: '2027' }], helpers, roles, now: T0 });
    assert.equal(again.newHelpers.length, 0);
    assert.equal(again.insertRoles[0].helperRef, p.id);
  });
  it('an invitation’s nameless row takes the name its accepted seat brings (/review 2026-12-09)', () => {
    const helpers: HelperRow[] = [{ id: 'h1', userId: null, email: 'sam@example.ca', first: '', last: '', joinedInto: null, joinedAt: null, createdBy: null, addedByName: null, createdAt: T0 }];
    const plan = planSync({ seats: [seat({ source: 'rep_seat', sourceKey: 'm1', seat: 'assistant_coach', userId: 'u-sam', email: 'sam@example.ca', first: 'Sam', last: 'Liu' })], helpers, roles: [], now: T0 });
    assert.deepEqual(plan.setUser, [{ id: 'h1', userId: 'u-sam' }]);
    assert.deepEqual(plan.setName, [{ id: 'h1', first: 'Sam', last: 'Liu' }]);
    const named: HelperRow[] = [{ ...helpers[0], first: 'Samantha', last: 'Liu' }];
    assert.deepEqual(planSync({ seats: [seat({ source: 'rep_seat', sourceKey: 'm1', seat: 'assistant_coach', email: 'sam@example.ca', first: 'Sam', last: 'Liu' })], helpers: named, roles: [], now: T0 }).setName, [], 'a name the row has is never overwritten');
  });
  it('a reopened season brings the role back; an invitation that closed was never a role', () => {
    const helpers: HelperRow[] = [{ id: 'h1', userId: null, email: 'x@example.ca', first: 'X', last: 'Y', joinedInto: null, joinedAt: null, createdBy: null, addedByName: null, createdAt: T0 }];
    const base = { helperId: 'h1', roleNameId: null, title: null, teamLabel: null, seasonLabel: null, repTeamId: null, leagueTeamId: null, leagueSeasonId: null, endsWithSeason: false, startedAt: T0, endedBy: null, endedBySync: false, addedByName: null, createdAt: T0 };
    const roles: RoleRow[] = [
      { ...base, id: 'r1', source: 'league_coach', sourceKey: 'c1', seat: 'league_coach', roleLabel: 'House league coach', endedAt: '2027-02-01T00:00:00.000Z', endedBySync: true },
      { ...base, id: 'r2', source: 'rep_invite', sourceKey: 't1', seat: 'head_coach', roleLabel: 'Head coach', endedAt: null },
    ];
    const plan = planSync({ seats: [seat({ source: 'league_coach', sourceKey: 'c1', seat: 'league_coach', roleLabel: 'House league coach', email: 'x@example.ca' })], helpers, roles, now: T0 });
    assert.deepEqual(plan.reopenRoles, ['r1']);
    assert.deepEqual(plan.dropRoles, ['r2']);
    // A person the sync made whose only role was a closed invitation is not listed at all.
    assert.equal(buildPeople(helpers, []).length, 0);
  });
  it('a club-added role that ends with its season ends at the season\'s finish; one ended by hand stays ended', () => {
    const base = { helperId: 'h1', source: 'club' as const, sourceKey: null, seat: null, roleNameId: 'n1', roleLabel: 'Umpire', title: null, teamLabel: 'House league', seasonLabel: '2027', repTeamId: null, leagueTeamId: null, leagueSeasonId: 'S27', endsWithSeason: true, startedAt: T0, addedByName: 'Aisha Noor', createdAt: T0 };
    const roles: RoleRow[] = [
      { ...base, id: 'r1', endedAt: null, endedBy: null, endedBySync: false },
      // Ended by hand, and the person's account since deleted (ended_by cleared): still never back by itself.
      { ...base, id: 'r2', endedAt: '2027-03-01T00:00:00.000Z', endedBy: null, endedBySync: false },
    ];
    const plan = planSync({ seats: [], helpers: [], roles, finishedSeasons: new Map([['S27', '2027-09-30T00:00:00.000Z']]), now: '2027-10-01T00:00:00.000Z' });
    assert.deepEqual(plan.endRoles, [{ id: 'r1', endedAt: '2027-09-30T00:00:00.000Z' }]);
    assert.deepEqual(plan.reopenRoles, []);
  });
});

describe('names and close names', () => {
  it('a display name splits on its last word', () => {
    assert.deepEqual(splitName('Dana Q. Whitlock'), { first: 'Dana Q.', last: 'Whitlock' });
    assert.deepEqual(splitName('Cher'), { first: 'Cher', last: '' });
  });
  it('first names agree on the same name, a start of three letters or more, or an initial', () => {
    assert.ok(firstNamesClose('Ben', 'Benjamin'));
    assert.ok(firstNamesClose('J.', 'Jordan'));
    assert.ok(firstNamesClose('Zoë', 'Zoe'));
    assert.ok(!firstNamesClose('Al', 'Alexandra'), 'two letters is not enough');
    assert.ok(!firstNamesClose('Sam', 'Dana'));
    assert.ok(!firstNamesClose('', 'Dana'));
  });
  it('a member title that repeats its seat is said once (the /ux pass at 390)', () => {
    const seat = { title: 'Treasurer', label: 'Treasurer', team: null } as RoleView;
    assert.deepEqual(roleLine(seat), { main: 'Treasurer', quiet: null });
    assert.deepEqual(roleLine({ ...seat, title: 'VP of rep', label: 'Admin' }), { main: 'VP of rep', quiet: 'Admin' });
  });
});

describe('Add people from a file: check, then add (drawing tab 2)', () => {
  const where = [
    { value: 'league:S27', label: 'House league', kind: 'league' },
    { value: 'lteam:T1', label: 'U11 Blue', kind: 'lteam' },
    { value: 'rteam:R1', label: '13U AA', kind: 'rteam' },
  ];
  const row = (line: number, over: Partial<{ first: string; last: string; email: string; role: string; team: string }>) =>
    ({ line, first: 'Sam', last: 'Liu', email: `p${line}@example.ca`, role: 'Bench helper', team: '', ...over });
  it('holds a row with no email, a bad one, no name, no role, an unknown team or a repeat; joins an address already listed', () => {
    const out = checkImportRows([
      row(2, { email: '' }), row(3, { email: 'not-an-email' }), row(4, { first: '' }), row(5, { role: '' }), row(6, { team: 'Nowhere FC' }),
      row(7, {}), row(8, { email: 'P7@example.ca' }), row(9, { email: 'jordan.patel@example.ca', first: '', last: '', role: 'Umpire', team: 'house league' }),
      row(10, { team: 'u11 blue' }),
    ], { people: new Map([['jordan.patel@example.ca', 'Jordan Patel']]), roleNames: ['Bench helper'], where });
    assert.deepEqual(out.map(r => r.problem), ['no_email', 'bad_email', 'no_name', 'no_role', 'no_team', null, 'twice', null, null]);
    assert.equal(out[7].joins, 'Jordan Patel', 'an address already in People adds the role to that row, no name needed');
    assert.equal(out[7].where, 'league:S27');
    assert.equal(out[7].newRole, true);
    assert.equal(out[8].where, 'lteam:T1');
    assert.equal(out[5].newRole, false);
  });
  it('a team name two places share is held, never guessed (/review 2026-12-09)', () => {
    const shared = [...where, { value: 'rteam:R2', label: 'U11 Blue', kind: 'rteam' }, { value: 'league:S28', label: 'House league, 2028', kind: 'league' }];
    const out = checkImportRows([row(2, { team: 'U11 Blue' }), row(3, { team: 'house league' })], { people: new Map(), roleNames: [], where: shared });
    assert.equal(out[0].problem, 'no_team', 'a rep and a house-league team of one name');
    assert.equal(out[1].problem, null, '"House league" names the one place labelled so');
    const twoSeasons = [{ value: 'league:S27', label: 'House league, 2027', kind: 'league' }, { value: 'league:S28', label: 'House league, 2028', kind: 'league' }];
    assert.equal(checkImportRows([row(2, { team: 'house league' })], { people: new Map(), roleNames: [], where: twoSeasons })[0].problem, 'no_team', 'two running seasons');
  });
});

describe('the gate every route asks', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('route.ts') ? [p.replace(/\\/g, '/')] : [];
  });
  it('every handler asks requirePeople first', () => {
    const routes = walk('app/api/admin/people');
    assert.ok(routes.length >= 5, `${routes.length} routes`);
    for (const r of routes) {
      const src = readCode(r);
      const handlers = src.match(/export const (GET|POST|PATCH|DELETE) = withObservability/g) ?? [];
      const gates = src.match(/requirePeople\(req\)/g) ?? [];
      assert.ok(handlers.length > 0, r);
      assert.equal(gates.length, handlers.length, r);
    }
  });
  it('the place\'s layout asks the same pure answer before any tab mounts, and refuses below the plan', () => {
    const src = readCode('app/[orgSlug]/admin/people/layout.tsx');
    assert.match(src, /opensPeople\(/);
    assert.match(src, /hasModuleEntitlement\(ctx\.org, 'module_people'\)/);
  });
  it('the migration keeps every People table server-only', () => {
    const sql = readFileSync('supabase/migrations/626_a_club_lists_the_people_who_help_run_it.sql', 'utf8');
    for (const t of ['club_helpers', 'club_helper_roles', 'club_helper_role_names', 'club_helper_match_rejections', 'club_people_settings']) {
      assert.match(sql, new RegExp(`ALTER TABLE public\\.${t} ENABLE ROW LEVEL SECURITY`), t);
      assert.match(sql, new RegExp(`REVOKE ALL ON public\\.${t} FROM anon, authenticated`), t);
    }
    assert.doesNotMatch(sql, /CREATE POLICY/i);
  });
  it('Where is the club\'s team picker: our dropdown, Type to find, rep teams in the one order under their levels', () => {
    for (const f of ['components/admin/kit/club/people/AddPersonWindow.tsx', 'components/admin/kit/club/people/RoleWindow.tsx']) {
      const src = readCode(f);
      assert.match(src, /<SingleSelectDropdown face="field"[^>]*findable[\s\S]{0,200}options=\{whereOptions\}/, f);
      assert.doesNotMatch(src, /<select[^>]*where/i, f);
    }
    assert.match(readCode('components/admin/kit/club/people/people-api.ts'), /teamPickOneOptions\(picksFromLevels\(/);
    assert.match(readCode('lib/club-people-server.ts'), /\(await teamPicks\(org, teams\)\)\.teams/);
  });
});
