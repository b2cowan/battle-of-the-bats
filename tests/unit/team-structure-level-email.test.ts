/**
 * TEAM STRUCTURE STAGE 2b — EMAIL A LEVEL (ruling k; asks x, af, l; calls 1 to 3 ruled 2026-12-04; legal
 * `docs/agents/legal/TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md` conditions 1 to 3).
 *
 *   · a level is an audience: the families of the level's live teams, as the `teams` audience over those teams, nothing wider;
 *   · a LEVEL LEAD (limited to some levels, running them, the Communications switch on — call 1: both) emails their own
 *     level's families and coaches and nothing else, rechecked on every request;
 *   · the club's one allowance is shared; coach email stays outside it (call 3);
 *   · a lead reads the sends to their own levels, by anyone, as counts — never a family named (call 2, ask l).
 *
 * The pure rules are tested here; the routes and the readers (server-only) are pinned by their source, as the repo's other
 * route guards do.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import {
  audienceChoices, familyAudience, parseScope, resolveLevelScope, scopeNeedsPick, type AudiencePerson, type EmailLevel,
} from '../../lib/families-audience.ts';
import {
  canFinish, canReadSend, chooseCoaches, groupOffered, offeredLevels, parseColleagueGroup, seatMayEmailLevel, seatOf, unionCoaches,
  type RepRow, type SeatFacts,
} from '../../lib/club-group-email-rules.ts';
import { familyDoor, familyReader, memberPlaceFacts, opensCommunications, placeFacts, seasonDoorOpen } from '../../lib/club-communications-place.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgRole } from '../../lib/types.ts';

const SELECT = '11111111-1111-4111-8111-111111111111';
const REP = '22222222-2222-4222-8222-222222222222';
const OTHER_CLUB = '33333333-3333-4333-8333-333333333333';
const T1 = 'aaaaaaaa-0000-4000-8000-000000000001';
const T2 = 'aaaaaaaa-0000-4000-8000-000000000002';
const T3 = 'aaaaaaaa-0000-4000-8000-000000000003';

const CLUB_ORG = { planId: 'club', subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg;

/** A member as the server reads them: their role, their switch, and their level limit with the Run choice. */
function member(role: OrgRole, o: { comms?: boolean; levels?: string[] | null; runs?: boolean; rep?: boolean } = {}) {
  const repGroupIds = o.levels ?? null;
  const capabilities: Record<string, boolean> = { module_communications: o.comms ?? true, module_rep_teams: o.rep ?? true };
  return { role, capabilities, repGroupIds, runsRepGroups: !!repGroupIds && !!o.runs };
}
/** The facts exactly as the routes build them (`memberPlaceFacts`): the lead's levels from this request's read. */
const factsOf = (m: ReturnType<typeof member>, org: EntitlementOrg = CLUB_ORG) => memberPlaceFacts(m, org);

const LEVELS: EmailLevel[] = [
  { id: SELECT, name: 'Select', teamIds: [T2, T1] },
  { id: REP, name: 'Rep', teamIds: [T3] },
];

describe('a level as an audience: the new scope parses, and nothing else widens', () => {
  it('a level parses to its id; none picked asks for one; anything not an id is no scope', () => {
    assert.deepEqual(parseScope({ kind: 'level', levelId: SELECT }), { kind: 'level', levelId: SELECT });
    const none = parseScope({ kind: 'level', levelId: '' });
    assert.deepEqual(none, { kind: 'level', levelId: '' });
    assert.equal(scopeNeedsPick(none!), 'level');
    assert.equal(parseScope({ kind: 'level', levelId: 'select' }), null);
    assert.equal(parseScope({ kind: 'level', levelId: 42 }), null);
  });
  it('the shipped scopes parse as before (a level id on them is ignored), and an unknown kind is still no scope', () => {
    assert.deepEqual(parseScope({ kind: 'every', levelId: SELECT }), { kind: 'every' });
    assert.deepEqual(parseScope({ kind: 'teams', teamIds: [T1], levelId: SELECT }), { kind: 'teams', teamIds: [T1] });
    assert.equal(parseScope({ kind: 'levels', levelId: SELECT }), null);
  });
  it('an unresolved level reaches nobody: only the teams it stands for have an audience', () => {
    const people: AudiencePerson[] = [{ personId: 'p1', email: 'a@x.test', lists: [], roster: [{ teamId: T1, teamName: 'U13', current: true }], league: [], coGuardians: [] }];
    const a = familyAudience(people, { kind: 'level', levelId: SELECT }, new Set(), null);
    assert.equal(a.families.length + a.optedOut, 0);
  });
});

describe('the level resolves to exactly its live teams (legal condition 2)', () => {
  it('to the teams scope over the level’s teams, each once, in order; another level’s teams never join', () => {
    assert.deepEqual(resolveLevelScope({ kind: 'level', levelId: SELECT }, LEVELS), { scope: { kind: 'teams', teamIds: [T1, T2] }, level: LEVELS[0] });
    const twice = resolveLevelScope({ kind: 'level', levelId: REP }, [{ id: REP, name: 'Rep', teamIds: [T3, T3] }]);
    assert.ok('scope' in twice && twice.scope.kind === 'teams');
    assert.deepEqual('scope' in twice && twice.scope.kind === 'teams' ? twice.scope.teamIds : null, [T3]);
  });
  it('a level not offered — another club’s, invented, or not this lead’s — is one refusal that confirms nothing', () => {
    assert.deepEqual(resolveLevelScope({ kind: 'level', levelId: OTHER_CLUB }, LEVELS), { refuse: 'not_offered' });
    // A lead offered Select only: Rep is real, and refused exactly as the invented one is.
    assert.deepEqual(resolveLevelScope({ kind: 'level', levelId: REP }, [LEVELS[0]]), { refuse: 'not_offered' });
    assert.deepEqual(resolveLevelScope({ kind: 'level', levelId: '' }, LEVELS), { refuse: 'level_required' });
    assert.deepEqual(resolveLevelScope({ kind: 'every' }, LEVELS), { scope: { kind: 'every' }, level: null });
  });
  it('a level with no live team is the teams scope with none (the route says nobody, never "pick a team")', () => {
    const r = resolveLevelScope({ kind: 'level', levelId: SELECT }, [{ id: SELECT, name: 'Select', teamIds: [] }]);
    assert.ok('scope' in r && r.scope.kind === 'teams' && r.scope.teamIds.length === 0);
  });
  it('the server reads the levels’ LIVE teams of THIS club only (never archived, never ungrouped), a lead only their own', () => {
    const code = readCode('lib/families-email.ts');
    assert.match(code, /from\('rep_teams'\)\.select\('id, group_id'\)\.eq\('org_id', orgId\)\.eq\('is_archived', false\)\.not\('group_id', 'is', null\)/);
    assert.match(code, /if \(isLevelLead\(seat\) && !seat\.levels\.every\) teamsRead = teamsRead\.in\('group_id', \[\.\.\.seat\.levels\.own\]\);/);
    // The club's levels through the one reader (lib/db.ts), and the one "levels this seat may pick" rule.
    assert.match(code, /getRepTeamGroups\(orgId\)/);
    assert.match(code, /return offeredLevels\(seat, levels, l => l\.teamIds\.length > 0\);/);
    assert.match(readCode('lib/club-group-email.ts'), /offeredLevels\(seat, w\.rows\.levels, l => l\.hasTeams\)/);
  });
  it('the levels a seat may pick: the owner every level with a live team; a lead their own, even empty; nobody else any', () => {
    const hasTeams = (l: EmailLevel) => l.teamIds.length > 0;
    const club = [...LEVELS, { id: OTHER_CLUB, name: 'Empty', teamIds: [] }];
    const owner = seatOf({ role: 'owner', switchOn: true, teamLimited: false, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: true });
    assert.deepEqual(offeredLevels(owner, club, hasTeams).map(l => l.id), [SELECT, REP]);
    const lead = seatOf({ role: 'staff', switchOn: true, teamLimited: true, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: false, runsLevel: true, planFamilies: true, repModule: true, ledLevelIds: [OTHER_CLUB] });
    assert.deepEqual(offeredLevels(lead, club, hasTeams).map(l => l.id), [OTHER_CLUB]);
    const staff = seatOf({ role: 'staff', switchOn: true, teamLimited: false, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: false });
    assert.deepEqual(offeredLevels(staff, club, hasTeams), []);
  });
  it('each level’s count is the teams audience over its teams: the same families as ticking every team by hand', () => {
    const people: AudiencePerson[] = [
      { personId: 'p1', email: 'a@x.test', lists: [], roster: [{ teamId: T1, teamName: 'U13', current: true }, { teamId: T2, teamName: 'U15', current: true }], league: [], coGuardians: [] },
      { personId: 'p2', email: 'b@x.test', lists: [], roster: [{ teamId: T2, teamName: 'U15', current: true }], league: [], coGuardians: [] },
      // Last year's roster row: not this season, not in the level.
      { personId: 'p3', email: 'c@x.test', lists: [], roster: [{ teamId: T1, teamName: 'U13', current: false }], league: [], coGuardians: [] },
    ];
    const c = audienceChoices(people, new Set(), null, LEVELS);
    const byHand = familyAudience(people, { kind: 'teams', teamIds: [T1, T2] }, new Set(), null);
    assert.equal(c.levels.find(l => l.levelId === SELECT)!.families, byHand.families.length);
    assert.equal(byHand.families.length, 2, 'a family on two of the level’s teams is one family');
    assert.equal(c.levels.find(l => l.levelId === REP)!.families, 0, 'an empty level stays, with nobody');
  });
});

describe('who may email a level (one rule, the seat)', () => {
  const lead = member('staff', { levels: [SELECT], runs: true });
  const ROWS: [string, ReturnType<typeof member>, { door: 'club' | 'level' | null; place: boolean; select: boolean; rep: boolean }][] = [
    ['owner', member('owner'), { door: 'club', place: true, select: true, rep: true }],
    ['admin', member('admin'), { door: 'club', place: true, select: true, rep: true }],
    ['a lead who runs Select, with the switch', lead, { door: 'level', place: true, select: true, rep: false }],
    ['a lead without the Communications switch (call 1)', member('staff', { levels: [SELECT], runs: true, comms: false }), { door: null, place: false, select: false, rep: false }],
    ['a look-only member', member('staff', { levels: [SELECT], runs: false }), { door: null, place: false, select: false, rep: false }],
    ['a lead whose Rep teams is switched off', member('staff', { levels: [SELECT], runs: true, rep: false }), { door: null, place: false, select: false, rep: false }],
    ['an unlimited Staff member', member('staff', { comms: true }), { door: null, place: false, select: false, rep: false }],
    ['a treasurer', member('treasurer'), { door: null, place: true, select: false, rep: false }],
    // ⚠ The empty-limit trap: zero scope rows reads as EVERY level elsewhere; here it is no lead at all.
    ['an empty limit (no level rows) with Run set', { ...member('staff', { levels: [], runs: true }), repGroupIds: [] }, { door: null, place: false, select: false, rep: false }],
  ];
  for (const [who, m, want] of ROWS) {
    it(who, () => {
      const f = factsOf(m);
      assert.equal(familyDoor(f), want.door, 'which family window');
      assert.equal(opensCommunications(f), want.place, 'the place');
      assert.equal(seatMayEmailLevel(f.seat, SELECT), want.select, 'may email Select');
      assert.equal(seatMayEmailLevel(f.seat, REP), want.rep, 'may email Rep');
    });
  }
  it('a lead is a fourth seat, not a widened owner: no coach group, no board, no season door, no Families book', () => {
    const f = factsOf(lead);
    assert.equal(f.seat.coaches, null);
    assert.equal(f.seat.board, false);
    assert.equal(seasonDoorOpen(f), false);
    assert.equal(f.holdsBook, false);
    assert.deepEqual(familyReader(f), { scope: 'level' });
  });
  it('a lead needs a plan that carries Families and Rep teams', () => {
    const noRep = { planId: 'league', subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg;
    assert.equal(familyDoor(factsOf(lead, noRep)), null);
  });
  it('the browser can tell a lead and draws; which level is theirs is the server’s read on each request', () => {
    const browser = placeFacts({ role: 'staff', capabilities: { module_communications: true, module_rep_teams: true }, limited: true, runsLevel: true }, CLUB_ORG);
    assert.equal(familyDoor(browser), 'level');
    assert.equal(seatMayEmailLevel(browser.seat, SELECT), false, 'a browser seat built without ids decides no level');
    // Both server builds read the limit from THIS request's context, never from the page: the place's one builder…
    assert.match(readCode('lib/club-communications-place.ts'), /runsLevel: runsSomeLevel\(member\), runsEvery: runsEveryLevel\(member\), ledLevelIds: member\.repGroupIds \?\? \[\]/);
    assert.match(readCode('lib/club-communications-auth.ts'), /const placeFactsFor = \(ctx: AuthContextWithRole\): PlaceFacts => memberPlaceFacts\(ctx, ctx\.org\);/);
    assert.match(readCode('app/[orgSlug]/admin/club-emails/layout.tsx'), /const facts = memberPlaceFacts\(ctx, ctx\.org\);/);
    // …and the coach sender's own (it may not import the family path, legal T4).
    assert.match(readCode('lib/club-group-email.ts'), /runsLevel: runsSomeLevel\(ctx\),[\s\S]{0,240}ledLevelIds: ctx\.repGroupIds \?\? \[\]/);
  });
});

describe('the family route holds a lead to their level, as the club (legal conditions 1 and 3)', () => {
  const route = readCode('app/api/admin/families/email/route.ts');
  const send = readCode('lib/families-email.ts');
  it('a lead is refused every other family scope at the preview and the send', () => {
    assert.match(route, /if \(!familyKindAllowed\(facts\.seat, kinds, scope\.kind\)\) return notOffered\(\);/);
    assert.match(send, /if \(opts\.seat && !familyKindAllowed\(opts\.seat, opts\.kinds, asked\.kind\)\) return refuse\(403, CW\.notOffered, 'not_offered'\);/);
    // The lead is the seat's own fact, never a second flag a caller could set apart from it.
    assert.match(route, /const lead = isLevelLead\(facts\.seat\);/);
    assert.equal((send.match(/const lead = !!opts\.seat && isLevelLead\(opts\.seat\);/g) ?? []).length, 2, 'the preview and the send');
  });
  it('the level is resolved from the levels offered to THIS seat, at the preview and the send', () => {
    assert.match(route, /familyEmailPreview\(ctx, scope, \{ holdsBook: facts\.holdsBook, seat: facts\.seat, kinds \}\)/);
    assert.match(send, /opts\.seat \? offeredEmailLevels\(ctx\.org\.id, opts\.seat\) : \[\],\s*\]\);\s*const resolved = resolveLevel\(asked, levels\);/);
    assert.match(send, /const resolved = resolveLevel\(asked, asked\.kind === 'level' && opts\.seat \? await offeredEmailLevels\(ctx\.org\.id, opts\.seat\) : \[\]\);/);
  });
  it('the 409 changed still fires on the level’s re-count', () => {
    assert.match(send, /if \(audience\.families\.length !== expected\) \{\s*return refuse\(409, W\.changed\(audience\.families\.length\), 'changed'/);
  });
  it('a lead’s email replies to the club, and is refused when the club has no public contact', () => {
    assert.match(send, /asLead \? await familyReplyChoice\(ctx, \{ \.\.\.body, replyTo: 'club' \}\)/);
    assert.match(send, /refuse\(409, W\.leadNoClubContact, 'no_club_contact'\)/);
  });
  it('it goes through the one family sender and spends the club’s one allowance (no season: the club’s bucket)', () => {
    // The level is the `teams` scope by the time it is delivered: kind teams, its team ids, no season.
    assert.match(send, /p_team_ids: scope\.kind === 'teams' \|\| scope\.kind === 'season_teams' \? scope\.teamIds : \[\]/);
    assert.match(send, /p_season_id: scopeSeasonId\(scope\)/);
    assert.match(send, /kind: 'family_club_email'/);
  });
  it('a send records its level: the label names it, the audit row names it (counts only)', () => {
    assert.match(send, /label: level \? W\.audienceLevel\(level\.name\) : audienceLabel\(world\.people, scope\)/);
    assert.match(route, /\.\.\.\(result\.level \? \{ levelId: result\.level\.id, level: result\.level\.name, lead: isLevelLead\(facts\.seat\) \} : \{\}\)/);
  });
  it('a lead is never told which families it missed, at the send or the resend', () => {
    assert.match(send, /\.\.\.\(lead \|\| site \? \{ missedNamed: null \} : \{\}\)/);
    assert.match(send, /missedNamed: stillMissed\.length && !opts\.lead && !opts\.everyOnly \?/);
  });
  it('a lead finishes only their own level email, through the SAME query their list reads', () => {
    assert.match(send, /opts\.lead \? levelSendsOnly\(q\.eq\('sent_by', ctx\.user\.id\), opts\.lead\.teamIds\) : q\);/);
    assert.match(send, /pre = leadOnly\(pre\);/);
    assert.match(send, /q = leadOnly\(q\);/);
    assert.match(route, /const lead = everyOnly \? null : await levelLogReaderFor\(ctx\.org\.id, facts\.seat, ctx\.user\.id\);/);
  });
  it('the preview is counts only for a lead: no other choice, no family named, no club-wide Last sent', () => {
    assert.match(send, /audienceChoices\(world\.people, world\.suppressed, senderEmail, levels, \{ levelsOnly: lead && !site, everyOnly: site \}\)/);
    assert.match(send, /optedOutNamed: counts \? null :/);
    assert.match(send, /counts \? null : lastFamilyEmail\(ctx\.org\.id\)/);
    const people: AudiencePerson[] = [{ personId: 'p1', email: 'a@x.test', lists: [], roster: [{ teamId: T1, teamName: 'U13', current: true }], league: [], coGuardians: [] }];
    const only = audienceChoices(people, new Set(), null, LEVELS, { levelsOnly: true });
    assert.deepEqual({ every: only.every, teams: only.teams, seasons: only.seasons, lists: only.lists }, { every: 0, teams: [], seasons: [], lists: [] });
    assert.equal(only.levels.find(l => l.levelId === SELECT)!.families, 1);
  });
  it('a one-family send stays the Families book’s, which a limited member never holds', () => {
    assert.match(readCode('app/api/admin/families/[personId]/message/route.ts'), /requireFamiliesAccess\(req\)/);
  });
});

describe('a level’s coaches (the second send)', () => {
  const rep = (userId: string, teamId: string, levelId: string | null, head = false): RepRow =>
    ({ userId, teamId, teamName: teamId, word: head ? 'Head coach' : 'Assistant', head, name: `Coach ${userId}`, email: `${userId}@x.test`, levelId });
  const people = unionCoaches([
    rep('u1', T1, SELECT, true), rep('u2', T2, SELECT), rep('u1', T2, SELECT), rep('u3', T3, REP, true), rep('u4', 'ungrouped', null),
  ], []);
  const sender = { userId: 'u9', email: null };
  const seatFor = (f: Partial<SeatFacts> & Pick<SeatFacts, 'role'>) => seatOf({
    switchOn: true, teamLimited: false, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: false, planFamilies: true, ...f,
  });
  const owner = seatFor({ role: 'owner' });
  const lead = seatFor({ role: 'staff', teamLimited: true, runsLevel: true, repModule: true, ledLevelIds: [SELECT] });
  it('resolves only the level’s coaches, each person once, the sender dropped', () => {
    const r = chooseCoaches(people, { kind: 'coaches', group: 'level_coaches', levelId: SELECT }, owner, sender, []);
    assert.ok(r.ok);
    assert.deepEqual(r.people.map(p => p.userId).sort(), ['u1', 'u2']);
    // A coach on teams in two levels is recorded with THIS level's team only (never another level's team name).
    const both = unionCoaches([rep('u5', T3, REP, true), rep('u5', T1, SELECT)], []);
    const sel = chooseCoaches(both, { kind: 'coaches', group: 'level_coaches', levelId: SELECT }, owner, sender, []);
    assert.ok(sel.ok && sel.people[0].rep.every(r => r.levelId === SELECT) && sel.people[0].rep.length === 1);
    const asU1 = chooseCoaches(people, { kind: 'coaches', group: 'level_coaches', levelId: SELECT }, owner, { userId: 'u1', email: null }, []);
    assert.ok(asU1.ok && asU1.people.every(p => p.userId !== 'u1'));
  });
  it('a lead may email their own level’s coaches only; another level is refused as a group not offered', () => {
    assert.equal(groupOffered(lead, 'level_coaches'), true);
    assert.equal(groupOffered(lead, 'rep_staff'), false);
    assert.equal(groupOffered(lead, 'coaches_picked'), false);
    assert.ok(chooseCoaches(people, { kind: 'coaches', group: 'level_coaches', levelId: SELECT }, lead, sender, []).ok);
    const other = chooseCoaches(people, { kind: 'coaches', group: 'level_coaches', levelId: REP }, lead, sender, []);
    assert.ok(!other.ok && other.code === 'not_offered');
  });
  it('a family field never rides colleague mail; a level id does (it is the group’s parameter)', () => {
    assert.ok(parseColleagueGroup({ kind: 'coaches', group: 'level_coaches', levelId: SELECT }).ok);
    const both = parseColleagueGroup({ kind: 'coaches', group: 'level_coaches', levelId: SELECT, teamIds: [T1] });
    assert.ok(!both.ok && both.code === 'both_paths');
    const famKind = parseColleagueGroup({ kind: 'level', levelId: SELECT });
    assert.ok(!famKind.ok && famKind.code === 'both_paths');
  });
  it('a lead reads and finishes the coach emails to their own levels only; no other coach or board email', () => {
    const sel = { kind: 'coaches' as const, groupKind: 'level_coaches', reachesRep: true, sentBy: 'owner', levelId: SELECT };
    assert.equal(canReadSend(lead, 'lead', sel, false), true);
    assert.equal(canReadSend(lead, 'lead', { ...sel, levelId: REP }, false), false);
    assert.equal(canReadSend(lead, 'lead', { ...sel, groupKind: 'rep_staff', levelId: null }, false), false);
    assert.equal(canReadSend(lead, 'lead', { kind: 'board', groupKind: 'board_all', reachesRep: false, sentBy: 'owner' }, false), false);
    // Not even a board email they received, as a limited league seat who runs a level (/review 2026-12-05).
    const leagueLead = seatFor({ role: 'league_admin', teamLimited: true, runsLevel: true, repModule: true, ledLevelIds: [SELECT] });
    assert.equal(canReadSend(leagueLead, 'u', { kind: 'board', groupKind: 'board_all', reachesRep: false, sentBy: 'owner' }, true), false);
    assert.equal(leagueLead.board, false);
    assert.equal(canFinish(lead, 'lead', sel), true);
    assert.equal(canFinish(lead, 'lead', { ...sel, levelId: REP }), false);
  });
  it('the coach send records its level, and coach email spends no family allowance (call 3)', () => {
    const code = readCode('lib/club-group-email.ts');
    assert.match(code, /case 'level_coaches': return \{ levelId: g\.levelId \};/);
    assert.doesNotMatch(code, /family_email_claim/);
  });
});

describe('what a lead’s list holds (call 2): their levels’ sends, by anyone, never a family named', () => {
  const log = readCode('lib/families-emails-log.ts');
  it('only club-wide rep-team sends whose teams are ALL in their levels; no season’s, no list’s, no Every family', () => {
    assert.match(log, /q\.eq\('audience_kind', 'teams'\)\.is\('season_id', null\)\.neq\('team_ids', '\{\}'\)\.containedBy\('team_ids', \[\.\.\.teamIds\]\)/);
    assert.match(log, /reader\.scope === 'level' \? levelSendsOnly\(q, reader\.teamIds\)/);
    assert.match(log, /return row\.audience_kind === 'teams' && !row\.season_id && ids\.length > 0 && ids\.every\(id => reader\.teamIds\.includes\(id\)\);/);
  });
  it('no one-family message, no season list, and no family name in a record', () => {
    assert.match(log, /const readsMessages = reader\.scope === 'league' \|\| \(reader\.scope === 'all' && reader\.oneFamily\);/);
    assert.match(log, /before \|\| reader\.scope === 'level'/);
    assert.match(log, /if \(reader\.scope === 'level' \|\| reader\.scope === 'website'\) return false;/);
  });
  it('the lead’s teams are read on the server for this request, from their own limit, by the gate', () => {
    assert.match(readCode('lib/club-communications-auth.ts'), /reader\?\.scope === 'level' \? await levelLogReaderFor\(ctx\.org\.id, seat, ctx\.user\.id\) : reader/);
    assert.match(log, /if \(!isLevelLead\(seat\)\) return null;[\s\S]{0,200}\.in\('group_id', \[\.\.\.seat\.levels\.own\]\)/);
  });
});
