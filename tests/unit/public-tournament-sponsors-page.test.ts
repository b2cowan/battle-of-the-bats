import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { opensTournamentSponsorList, opensSponsorships } from '../../lib/club-sponsorships-place.ts';
import { placesFitTournamentList, type SponsorPlace } from '../../lib/club-sponsorships.ts';
import { isTournamentEventShell, isTournamentOrgScreen, kitTournamentSponsorsLink, tournamentOrgScreenName, TOURNAMENT_SPONSORS_TITLE } from '../../lib/admin-kit-nav.ts';
import { TOUR_GROUPS } from '../../components/admin/admin-nav-config.ts';
import { adminTabTitle } from '../../lib/admin-tab-title.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgRole } from '../../lib/types.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PUBLIC TOURNAMENT PAGES · SPONSORS, PART 3 — A TOURNAMENT-ONLY ORGANIZATION'S SPONSORS PAGE (owner rulings 2026-11-27, plan
 * PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md §7a ruling 2; build prompt PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md Part 3).
 * The club's Sponsors list and window beside Tournaments, "Shows on" only its tournaments; Tournament Plus only, absent on the
 * free plan; opened by the control that decides a tournament's sponsors ("Manage tournament branding and sponsors") for
 * every tournament. One list, one set of routes: a club still passes only through Sponsorships.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const org = (planId: string, extra: Record<string, unknown> = {}) =>
  ({ planId, subscriptionStatus: 'active', enabledAddons: [], ...extra }) as unknown as EntitlementOrg & { accountKind?: string | null };
const member = (role: OrgRole, capabilities: Record<string, boolean> | null = null, limitedToTournaments = false) => ({ role, capabilities, limitedToTournaments });
const clubMember = (role: OrgRole) => ({ role, capabilities: null, limited: false });
const PLUS = org('tournament_plus');

describe('who opens the page (ruling 2, with ruling 1’s control)', () => {
  it('Tournament Plus: the owner and admins, who hold the control by default; a staff member only once it is turned on', () => {
    assert.ok(opensTournamentSponsorList(member('owner'), PLUS));
    assert.ok(opensTournamentSponsorList(member('admin'), PLUS));
    assert.ok(!opensTournamentSponsorList(member('staff'), PLUS), 'staff start with it off');
    assert.ok(opensTournamentSponsorList(member('staff', { manage_branding: true }), PLUS), 'turned on for one person');
    assert.ok(!opensTournamentSponsorList(member('admin', { manage_branding: false }), PLUS), 'turned off for an admin');
  });
  it('someone limited to some tournaments keeps each tournament’s own section, never the shared list', () => {
    assert.ok(!opensTournamentSponsorList(member('admin', null, true), PLUS));
  });
  it('absent on the free plan, in a club, and in a one-team workspace', () => {
    assert.ok(!opensTournamentSponsorList(member('owner'), org('tournament')), 'the free plan');
    for (const p of ['league', 'club', 'club_large']) assert.ok(!opensTournamentSponsorList(member('owner'), org(p)), p);
    assert.ok(!opensTournamentSponsorList(member('owner'), org('team')), 'a team workspace');
    assert.ok(!opensTournamentSponsorList(member('owner'), org('tournament_plus', { accountKind: 'team_workspace' })), 'a team workspace on a Tournament plan');
    assert.ok(!opensTournamentSponsorList(member('owner'), org('tournament_plus', { subscriptionStatus: 'canceled' })), 'a cancelled organization');
  });
  it('never the same person twice: where the page opens, Sponsorships does not, and the other way round', () => {
    assert.ok(!opensSponsorships(clubMember('owner'), PLUS));
    assert.ok(!opensTournamentSponsorList(member('owner'), org('club')));
  });
});

describe('every place it saves is one of its tournaments', () => {
  const p = (kind: SponsorPlace['kind'], targetId: string | null): SponsorPlace => ({ id: `${kind}${targetId}`, kind, targetId, endsOn: null, source: 'typed', dealId: null });
  it('a tournament is fine; a new club, division or team place is refused', () => {
    assert.ok(placesFitTournamentList(null, [{ kind: 'tournament', targetId: 't1' }]));
    assert.ok(placesFitTournamentList(null, []), 'a sponsor showing nowhere yet');
    for (const kind of ['club', 'division', 'team'] as const) {
      assert.ok(!placesFitTournamentList(null, [{ kind, targetId: kind === 'club' ? null : 'x' }]), kind);
    }
  });
  it('a place the sponsor already has from a club plan it left is sent back and kept, never a new one of that kind', () => {
    const before = { places: [p('club', null), p('division', 'd1')] };
    assert.ok(placesFitTournamentList(before, [{ kind: 'club', targetId: null }, { kind: 'division', targetId: 'd1' }, { kind: 'tournament', targetId: 't1' }]));
    assert.ok(!placesFitTournamentList(before, [{ kind: 'division', targetId: 'd2' }]));
  });
  it('both write routes ask it when the door is the page, after the gate', () => {
    for (const r of ['app/api/admin/sponsorships/sponsors/route.ts', 'app/api/admin/sponsorships/sponsors/[sponsorId]/route.ts']) {
      const src = readCode(r);
      assert.match(src, /gate\.tournamentsOnly && !placesFitTournamentList\((null|current), v\.places\)/, r);
    }
  });
});

describe('where it sits (the drawing’s tab 7)', () => {
  const base = '/coastal/admin';
  it('one row, named once: the org’s screens name it, and the browser tab', () => {
    assert.deepEqual(kitTournamentSponsorsLink({ base, opens: true, isCanceled: false }), {
      key: 'sponsors', label: 'Sponsors', href: `${base}/tournaments/sponsors`, icon: kitTournamentSponsorsLink({ base, opens: true, isCanceled: false })!.icon,
    });
    assert.equal(kitTournamentSponsorsLink({ base, opens: false, isCanceled: false }), null);
    assert.equal(kitTournamentSponsorsLink({ base, opens: true, isCanceled: true }), null);
    assert.equal(tournamentOrgScreenName(`${base}/tournaments/sponsors`, base), 'Sponsors');
    assert.equal(adminTabTitle({ pathname: `${base}/tournaments/sponsors`, orgName: 'Coastal', tournamentName: 'Open 2026', membersLabel: 'Members' }), 'Sponsors - Coastal - FieldLogicHQ', 'no event’s name: it is the organization’s');
  });
  it('an organization screen: no event’s chip or dates; with an event, the event’s sidebar stays (as Settings & access)', () => {
    assert.ok(isTournamentOrgScreen(`${base}/tournaments/sponsors`, base));
    assert.ok(isTournamentEventShell(`${base}/tournaments/sponsors`, base, { tournamentOnly: true, hasEvent: true }));
    assert.ok(!isTournamentEventShell(`${base}/tournaments/sponsors`, base, { tournamentOnly: true, hasEvent: false }));
  });
  it('the server reads the one fact (no tournament ticks); the row, the page’s layout and the routes ask the same rule', () => {
    const admin = readCode('app/[orgSlug]/admin/layout.tsx');
    assert.match(admin, /\(\(isTournamentOnlyWorkspace\(authCtx\.org\) \? hasCapability\(authCtx\.role, authCtx\.capabilities, 'manage_branding'\) : authCtx\.role === 'admin'\)\s*\|\| hasCapability\(authCtx\.role, authCtx\.capabilities, 'manage_members'\)\)\s*\? opensEveryTournament\(authCtx\)\.catch\(\(\) => false\) : Promise\.resolve\(false\)/);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/sponsors/layout.tsx'), /opensTournamentSponsorListNow\(ctx\)\.catch\(\(\) => false\)/, 'a failed read is a refusal');
    assert.match(readCode('lib/api-auth.ts'), /if \(assignments\.error\) throw assignments\.error;\n\s*return tournamentLimitFrom\(/, 'the ticks read never turns an error into "every tournament"');
    assert.match(admin, /opensEveryTournament=\{everyTournament\}/);
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'),
      /opensTournamentSponsorList\(\{ role: userRole, capabilities: userCapabilities, limitedToTournaments: !opensEveryTournament \}, currentOrg\)/);
    assert.match(readCode('lib/tournament-sponsor-list-server.ts'), /readAssignedTournamentIds\(/, 'the tournament-ticks rule is the scope context’s own');
    assert.doesNotMatch(readCode('lib/tournament-sponsor-list-server.ts'), /getAuthContext/, 'it resolves no auth: the layouts that import it opt out of the billing rail themselves');
    const layout = readCode('app/[orgSlug]/admin/tournaments/sponsors/layout.tsx');
    assert.match(layout, /opensTournamentSponsorListNow\(ctx\)/);
    assert.match(layout, /redirect\(`\$\{base\}\/tournaments\/manage`\)/, 'a visit it is not open to lands on the Tournaments list');
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'), /sponsorsPage: !!tournamentSponsorsLink/);
  });
  it('the page is the Sponsors tab’s list with tournaments only, and the home page’s count is not said', () => {
    assert.match(readCode('app/[orgSlug]/admin/tournaments/sponsors/page.tsx'), /<SponsorsList \{\.\.\.list\} tournamentsOnly \/>/);
    const screen = readCode('components/admin/kit/club/sponsorships/SponsorsScreen.tsx');
    assert.match(screen, /\{!tournamentsOnly && <p className=\{css\.note\}>\{W\.sponsors\.homeCount/);
    const win = readCode('components/admin/kit/club/sponsorships/SponsorWindow.tsx');
    assert.match(win, /offered\('club'\) \? \[\{ value: 'club'/, 'no “The club” unless a row already has it');
    assert.match(win, /dealId && sponsorships\n/, 'no door to a deal page it cannot open (Sponsorships’ own row decides)');
  });
  it('a tournament’s Sponsors section gets its door to the page (held back in Part 2 until the page existed)', () => {
    const section = readCode('components/admin/tournament/sponsors/TournamentSponsorsSection.tsx');
    assert.match(section, /tournamentOnly && sponsorsPage \? \{ href: sponsorsPage\.href, label: sponsorsPage\.label \}/);
  });
  it('one spelling of its name: the More sheet’s row says what the sidebar, the page and the tab say', () => {
    const sheet = TOUR_GROUPS.flatMap(g => g.items).find(i => i.key === 'sponsors');
    assert.equal(sheet?.label, TOURNAMENT_SPONSORS_TITLE);
  });
});

describe('the tournament-ticks read fails closed on every scoped route (owner ruling 2026-11-27, Part 4 step 0)', () => {
  it('the scope context lets a failed read throw: never "every tournament", never caught into "not signed in"', () => {
    const auth = readCode('lib/api-auth.ts');
    const scope = auth.slice(auth.indexOf('export async function getAuthContextWithScope'), auth.indexOf('export async function readAssignedTournamentIds'));
    assert.match(scope, /const assignedTournamentIds = await readAssignedTournamentIds\(\{ id: member\.id as string, role \}\);/);
    assert.doesNotMatch(scope, /\.catch\(/, 'no catch in the scope context');
    assert.doesNotMatch(scope, /\btry\s*\{/, 'no try around the read');
  });
  it('the three other readers of the ticks fail closed too (folded into step 0 by the owner, 2026-11-27)', () => {
    const notify = readCode('lib/notify.ts');
    // mig 665: one batch read of every limited member's ticks (any role, owner ruling 2026-12-18), by the one rule.
    assert.match(notify, /members = await membersReachingTournament\(members, opts\.tournamentId\);/);
    assert.match(notify, /catch \(aErr\) \{\s*await captureError\(aErr, \{[\s\S]*?\}\);\s*members = members\.filter\(m => m\.role === 'owner'\);\s*\}/, 'ticks that cannot be read leave everyone but the owners out of the notice');

    const save = readCode('app/api/admin/members/[memberId]/assignments/route.ts');
    const insertAt = save.indexOf(".upsert(rows, { onConflict: 'org_member_id,tournament_id', ignoreDuplicates: true })");
    const deleteAt = save.indexOf('.delete()');
    assert.ok(insertAt > 0 && deleteAt > insertAt, 'the new ticks go in before the others are taken away: a half-done save never leaves no rows');
    assert.match(save, /others = others\.not\('tournament_id', 'in', `\(\$\{tournamentIds\.join\(','\)\}\)`\)/, 'only the ticks not kept are taken away');
    assert.ok(save.lastIndexOf('await putTicks()') > deleteAt && save.indexOf('await putTicks()') < deleteAt,
      'the save puts its ticks in before the take-away AND after it, so two saves at once never leave none');

    const list = readCode('app/api/admin/members/route.ts');
    assert.match(list, /if \(assignmentsErr \|\| groupScopesErr\) \{\s*return NextResponse\.json\(\{ error: [^}]*\}, \{ status: 500 \}\);/, 'the Members list never shows a failed read as "every tournament"');
  });
  it('team groups fail closed the same way (owner ruling 2026-11-27: "team groups get the same ruling")', () => {
    const auth = readCode('lib/api-auth.ts');
    const role = auth.slice(auth.indexOf('export async function getAuthContextWithRole'), auth.indexOf('export function repGroupScopeGuard'));
    // Team Structure Stage 3a: the limit is ONE read (`readLevelLimit`): a failed read of the rows throws, a failed read of the
    // fact is limited with no levels (tests/unit/team-structure-stage3a.test.ts proves the decision).
    assert.match(role, /const limit = await readLevelLimit\(member\.id as string\);/);
    assert.match(role, /const repGroupIds = limit\.limited \? limit\.groupIds : null;/);
    assert.match(role, /if \(scopes\.error\) throw scopes\.error;/, 'a failed read of a member’s team groups is never "every group"');
    assert.doesNotMatch(role, /\.catch\(/);

    const member = readCode('app/api/admin/members/[memberId]/route.ts');
    assert.match(member, /async function limitedToSomeGroups\(memberId: string\): Promise<boolean> \{\s*return \(await readLevelLimit\(memberId\)\)\.limited;/);
    // Team Structure Stage 2a: Families, Sponsorships, Accounting, Members and the Members power ask it once, in one loop
    // (LIMIT_BARRED_CAPS).
    assert.equal((member.match(/: await limitedToSomeGroups\(memberId\);/g) ?? []).length, 1, 'the barred programs ask it, in one place');
    assert.match(member, /const held = LIMIT_BARRED_CAPS\.filter\(m => hasCapability\(resultingRole, resultingCaps, m\)\);/);
    assert.doesNotMatch(member, /\.count \?\? 0\) > 0;/, 'no failed count read as "not limited"');
    const firstPut = member.indexOf('const putErr = await putGroups();');
    const takeOff = member.indexOf("let others = supabaseAdmin.from('org_member_rep_group_scopes').delete()");
    const again = member.indexOf('const againErr = await putGroups();');
    assert.ok(firstPut > 0 && takeOff > firstPut && again > takeOff, 'saving groups: in, the others off, in again — never no rows');
    assert.match(member, /if \(offErr\) return NextResponse\.json\(\{ error: offErr\.message \}, \{ status: 500 \}\);/, 'a failed write is an error, never a success');

    // Online payments Stage 1 Session A (C6): who hears a sponsor payment moved to the one notice helper, rule unchanged.
    const landing = readCode('lib/money-notice-people.ts');
    assert.match(landing, /!GROUP_UNSCOPED_ROLES\.includes\(m\.role\)\s*&& \(!!scopedErr \|\| isLimitedToLevels\(m\.limited_to_levels, limited\.has\(m\.id\) \? 1 : 0\)\)/,'a failed read: only the never-limited roles hear a sponsor payment');
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /const scoped = await limitedCtx\(\);\s*if \(!scoped\) return forbidden\(\);/, 'the permits team list: no answer is a refusal, never every group');
  });
});
