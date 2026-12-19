import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import {
  TOURNAMENT_LIMIT_CLEARED, TOURNAMENT_LIMIT_WORDS, isLimitedToTournaments, tournamentLimitFrom, withinTournamentReach,
} from '../../lib/member-access.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "LIMITED TO SOME TOURNAMENTS" IS ITS OWN FACT (Club Website Stage 8 follow-ups, Phase E "own piece of work", owner
 * 2026-12-12; rulings 2026-12-18). Migration 665.
 *
 *   Before: limited was GUESSED from the tournament ticks, and no ticks read as EVERY tournament. A tick's tournament_id is
 *   ON DELETE CASCADE, so deleting a member's last assigned tournament made them an unscoped admin of the whole club.
 *   After: the club SETS it (`organization_members.limited_to_tournaments`), and limited = that fact OR any tick. Either
 *   narrows; neither widens. Limited with no ticks = NO tournament, on every reader: sign-in, notices, chat, the database.
 *   Rulings: the Access window asks Every tournament / Only the ones ticked; a limited creator's new tournament is ticked
 *   for them; every limited role (not only staff) hears only about their own tournaments.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

describe('the one rule: limited = the fact OR any tick', () => {
  it('either one narrows; only "not set" with no ticks is unlimited', () => {
    assert.equal(isLimitedToTournaments(false, 0), false, 'not set, no ticks: every tournament');
    assert.equal(isLimitedToTournaments(true, 2), true);
    assert.equal(isLimitedToTournaments(true, 0), true, 'set with no tournament left: limited to NONE, never every one');
    assert.equal(isLimitedToTournaments(false, 1), true, 'ticks written without the fact (a script, older code) still limit');
  });
  it('a fact that could not be read, or was not there, is limited (fails closed)', () => {
    assert.equal(isLimitedToTournaments(null, 0), true);
    assert.equal(isLimitedToTournaments(undefined, 0), true);
  });
});

describe('sign-in: null = every tournament, the ids for a limited member, [] for a limited member with none', () => {
  it('the decision', () => {
    assert.equal(tournamentLimitFrom('admin', { failed: false, limited_to_tournaments: false }, []), null);
    assert.deepEqual(tournamentLimitFrom('staff', { failed: false, limited_to_tournaments: true }, ['t1', 't2']), ['t1', 't2']);
    assert.deepEqual(tournamentLimitFrom('admin', { failed: false, limited_to_tournaments: true }, []), [],
      'their last tournament deleted: NO tournament');
    assert.deepEqual(tournamentLimitFrom('official', { failed: false, limited_to_tournaments: false }, ['t1']), ['t1'],
      'ticks without the fact still limit');
  });
  it('an owner is never limited, whatever stale ticks or facts say', () => {
    assert.equal(tournamentLimitFrom('owner', { failed: false, limited_to_tournaments: true }, ['t1']), null);
    assert.equal(tournamentLimitFrom('owner', { failed: true }, []), null);
  });
  it('a failed read of the fact is limited to the ticks read (possibly none), never every tournament', () => {
    assert.deepEqual(tournamentLimitFrom('admin', { failed: true }, ['t1']), ['t1']);
    assert.deepEqual(tournamentLimitFrom('admin', { failed: true }, []), []);
  });
  it('the sign-in read asks the rule, and a failed read of the ticks throws', () => {
    const auth = readCode('lib/api-auth.ts');
    const read = auth.slice(auth.indexOf('export async function readAssignedTournamentIds'), auth.indexOf('export function unauthorized'));
    assert.match(read, /if \(member\.role === 'owner'\) return null;/);
    assert.match(read, /\.select\('limited_to_tournaments'\)/);
    assert.match(read, /if \(assignments\.error\) throw assignments\.error;/);
    assert.match(read, /return tournamentLimitFrom\(/);
    assert.doesNotMatch(read, /assignments\?\.length \?/, 'the old guess (no ticks = every tournament) is gone');
  });
});

describe('the database', () => {
  const mig = readSource('supabase/migrations/665_a_tournament_limit_is_its_own_fact.sql');
  it('adds the fact, backfills it from the ticks, and refuses it on an owner', () => {
    assert.match(mig, /add column if not exists limited_to_tournaments boolean not null default false/);
    assert.match(mig, /set limited_to_tournaments = true[\s\S]*?m\.role <> 'owner'[\s\S]*?exists \(select 1 from public\.org_member_tournament_assignments/);
    assert.match(mig, /check \(not \(limited_to_tournaments and role = 'owner'\)\)/);
  });
  it('can_access_tournament reads the same rule: owner, or (not limited and no ticks), or this one ticked', () => {
    const fn = mig.slice(mig.indexOf('create or replace function public.can_access_tournament'));
    assert.match(fn, /om\.role = 'owner'/);
    assert.match(fn, /not om\.limited_to_tournaments\s*and not exists/);
    assert.match(fn, /and tournament_id = t_id/);
  });
  it('every role change into owner clears the fact in the same write (the CHECK refuses it otherwise)', () => {
    assert.deepEqual(TOURNAMENT_LIMIT_CLEARED, { limited_to_tournaments: false });
    const promotions = [...filesUnder('app', '.ts'), ...filesUnder('lib', '.ts')]
      .flatMap(f => (readCode(f).match(/\.update\(\{ role: 'owner'[^}]*\}\)/g) ?? []).map(w => ({ f, w })));
    assert.ok(promotions.length >= 5, 'the promotions are where this guard expects them');
    for (const { f, w } of promotions) assert.match(w, /TOURNAMENT_LIMIT_CLEARED/, `${f}: ${w}`);
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'),
      /if \(roleChanging && resultingRole === 'owner'\) Object\.assign\(update, TOURNAMENT_LIMIT_CLEARED\);/);
  });
});

describe('every reader of the ticks reads the rule, never the old guess', () => {
  it('only the known files read the ticks table directly (a new reader would have to learn the rule)', () => {
    const readers = [...filesUnder('app', '.ts'), ...filesUnder('lib', '.ts'), ...filesUnder('components', '.tsx')]
      .filter(f => readCode(f).includes('org_member_tournament_assignments'))
      .sort();
    assert.deepEqual(readers, [
      'app/api/admin/members/[memberId]/assignments/route.ts',
      'app/api/admin/members/[memberId]/route.ts',
      'app/api/admin/members/route.ts',
      'lib/api-auth.ts',
      'lib/tournament-limit-server.ts',
    ]);
  });
  it('notices and chat ask one helper, for every role but owner (owner ruling 2026-12-18)', () => {
    const helper = readCode('lib/tournament-limit-server.ts');
    assert.match(helper, /const limitable = members\.filter\(m => m\.role !== 'owner'\);/);
    assert.match(helper, /if \(error\) throw error;/);
    assert.match(helper, /tournamentLimitFrom\(m\.role, \{ failed: false, limited_to_tournaments: m\.limited_to_tournaments \}/);
    for (const f of ['lib/notify.ts', 'lib/notify-recipients.ts', 'lib/chat-service.ts']) {
      const code = readCode(f);
      assert.match(code, /membersReachingTournament\(/, `${f} asks the one helper`);
      assert.match(code, /limited_to_tournaments/, `${f} reads the fact with the member (without it everyone counts as limited)`);
      assert.doesNotMatch(code, /role === 'staff'[\s\S]{0,200}tournament/i, `${f}: no staff-only tournament scoping`);
    }
  });
  it('a list read with an empty limit answers none, never an empty `in ()` filter', () => {
    assert.match(readCode('lib/admin-tournament-list.ts'), /if \(assignedTournamentIds\?\.length === 0\) return \[\];/);
    assert.match(readCode('app/api/admin/tournament-archives/route.ts'), /if \(ctx\.assignedTournamentIds\?\.length === 0\) return NextResponse\.json\(\[\]\);/);
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/hosted-tournaments/route.ts'),
      /ctx\.assignedTournamentIds\?\.length === 0 \? \{ data: \[\], error: null \} : await query/);
  });
});

describe('the Members screen and its save (owner ruling 2026-12-18: two choices)', () => {
  const save = readCode('app/api/admin/members/[memberId]/assignments/route.ts');
  it('the save takes the choice; a body without it reads the old way', () => {
    assert.match(save, /const limited: boolean = typeof body\.limited === 'boolean' \? body\.limited : ticked\.length > 0;/);
    assert.match(save, /const tournamentIds = limited \? \[\.\.\.new Set\(ticked\)\] : \[\];/);
  });
  it('a limited manager never gives every tournament, and gives only what they can open', () => {
    assert.match(save, /if \(mine !== null && \(!limited \|\| tournamentIds\.some\(id => !mine\.includes\(id\)\)\)\) \{/);
  });
  it('the write order fails closed: the fact goes on first; the ticks come off before the fact comes off', () => {
    const on = save.indexOf('const factError = await setFact(true);');
    const firstTick = save.indexOf('const insertError = await putTicks();');
    const takeAway = save.indexOf('const { error: deleteError } = await others;');
    const off = save.indexOf('const factError = await setFact(false);');
    assert.ok(on > 0 && on < firstTick, 'limited: the fact before any tick');
    assert.ok(takeAway > 0 && off > takeAway, 'every tournament: the fact comes off last');
  });
  it('the GET and the list say limited by the rule', () => {
    assert.match(save, /limited: target\.role !== 'owner' && isLimitedToTournaments\(target\.limited_to_tournaments, tournamentIds\.length\)/);
    assert.match(readCode('app/api/admin/members/route.ts'),
      /limitedToTournaments: {2}role !== 'owner' && isLimitedToTournaments\(m\.limited_to_tournaments, \(assignmentMap\.get\(m\.id\) \?\? \[\]\)\.length\)/);
  });
  it('the window asks Every tournament / Only the ones ticked, even before the club has a tournament', () => {
    const dialog = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(dialog, /const canScopeTournaments = canManage && !targetIsOwner;/);
    assert.match(dialog, /name="tournament-scope" checked=\{!onlyTicked\}/);
    assert.match(dialog, /body: JSON\.stringify\(\{ limited: onlyTicked, tournamentIds: onlyTicked \? assignments : \[\] \}\)/);
    assert.equal(TOURNAMENT_LIMIT_WORDS.every, 'Every tournament');
    assert.equal(TOURNAMENT_LIMIT_WORDS.onlyTicked, 'Only the ones ticked');
    assert.match(readCode('components/admin/kit/club/MembersKit.tsx'), /TOURNAMENT_LIMIT_WORDS\.none/);
  });
});

describe('a limited creator can open what they made (owner ruling 2026-12-18)', () => {
  it('New tournament and Reuse setup tick it for them', () => {
    assert.match(readCode('app/api/admin/setup-tournament/route.ts'), /tickCreatedTournamentForCreator\(auth\.org\.id, auth\.user\.id, tid\)/);
    assert.match(readCode('app/api/admin/tournaments/[tournamentId]/clone/route.ts'),
      /tickCreatedTournamentForCreator\(ctx\.org\.id, ctx\.user\.id, result\.tournament\.id\)/);
  });
  it('only a limited member gets the tick (a tick would limit an unlimited one)', () => {
    const helper = readCode('lib/tournament-limit-server.ts');
    const fn = helper.slice(helper.indexOf('export async function tickCreatedTournamentForCreator'));
    assert.match(fn, /if \(!member \|\| member\.role === 'owner'\) return null;/);
    assert.match(fn, /if \(reach === null\) return null;/);
  });
});

describe('a limited manager passes on only their own tournaments (Option A, owner ruling 2026-12-19)', () => {
  it('within reach: every tournament reaches anyone; a limited manager reaches only someone wholly inside their ticks', () => {
    assert.equal(withinTournamentReach(null, null), true, 'every tournament reaches every tournament');
    assert.equal(withinTournamentReach(null, ['a']), true);
    assert.equal(withinTournamentReach(['a', 'b'], null), false, 'limited never reaches someone who opens every tournament');
    assert.equal(withinTournamentReach(['a', 'b'], ['a']), true);
    assert.equal(withinTournamentReach(['a'], ['a', 'c']), false, 'one tournament outside is enough to refuse');
    assert.equal(withinTournamentReach(['a'], []), true, 'limited to none is inside anyone');
    assert.equal(withinTournamentReach([], ['a']), false);
  });
  it('an invitation from a limited manager is limited to the inviter\u2019s ticks, and a failed read refuses it', () => {
    const route = readCode('app/api/admin/members/invite/route.ts');
    assert.match(route, /inviterReach = await tournamentReachOfUser\(org\.id, user\.id\);/, 'an owner reads as every tournament, with no role field needed');
    assert.match(route, /catch \(e\) \{\n\s*return captureAndJson\(e, \{ error: 'The invitation couldn’t be created\. Try again\.' \}, 500\);/);
    assert.equal(route.match(/\.\.\.limitedInvite,/g)?.length, 2, 'both new rows carry the fact');
    assert.equal(route.match(/await giveInviterTicks\(/g)?.length, 2, 'and both get the inviter\u2019s ticks');
    assert.match(route, /if \(tickError\) await supabaseAdmin\.from\('organization_members'\)\.delete\(\)\.eq\('id', memberId\)\.eq\('status', 'invited'\);/,
      'a half-made invitation is taken back');
  });
  it('a limited manager does not offer a club coach a board role (the limit sits on their coaching row)', () => {
    const route = readCode('app/api/admin/members/invite/route.ts');
    const block = route.slice(route.indexOf('if (sameMember) {'));
    assert.match(block, /^if \(sameMember\) \{\s*if \(inviterReach !== null\) \{\s*return NextResponse\.json\(\{ error: TOURNAMENT_LIMIT_WORDS\.coachOfferNotYours, code: 'beyond_own_access' \}, \{ status: 403 \}\);/);
  });
  it('a role change by a limited manager reaches only someone wholly inside their tournaments; a failed read refuses', () => {
    const route = readCode('app/api/admin/members/[memberId]/route.ts');
    const block = route.slice(route.indexOf('if (roleChanging) {'));
    assert.match(block, /if \(ctx\.role !== 'owner'\) \{[\s\S]*?withinTournamentReach\(\s*await tournamentReachOfUser\(org\.id, ctx\.user\.id\),\s*await readAssignedTournamentIds\(\{ id: target\.id as string, role: target\.role as OrgRole \}\),/);
    assert.match(block, /code: 'reach_check_failed' \}, 503\)/);
    assert.match(block, /if \(!within\) \{\s*return NextResponse\.json\(\{ error: TOURNAMENT_LIMIT_WORDS\.beyondReach, code: 'beyond_own_access' \}, \{ status: 403 \}\);/);
    assert.ok(block.indexOf('withinTournamentReach(') < block.indexOf('isAssignableRole('), 'checked before anything is written');
  });
  it('the windows say it: Every tournament greyed for a limited manager, and the invite names the limit', () => {
    const manage = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    assert.match(manage, /const cannotGiveEvery = !viewerIsOwner && !opensEveryTournament && wasTournamentLimited;/);
    assert.match(manage, /checked=\{!onlyTicked\} disabled=\{cannotGiveEvery\}/);
    assert.match(manage, /\{cannotGiveEvery && <p className=\{ck\.hint\}>\{TW\.everyNotYours\}<\/p>\}/);
    const invite = readCode('components/admin/kit/club/InviteMemberDialog.tsx');
    assert.match(invite, /const invitesLimited = userRole !== 'owner' && !opensEveryTournament;/);
    assert.match(invite, /\{chosen && invitesLimited && <p className=\{ck\.hint\}>\{TOURNAMENT_LIMIT_WORDS\.inviteLimited\}<\/p>\}/);
    assert.match(readCode('app/[orgSlug]/admin/layout.tsx'), /\|\| hasCapability\(authCtx\.role, authCtx\.capabilities, 'manage_members'\)\)/,
      'the server reads the fact for anyone who manages members');
  });
});
