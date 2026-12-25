/**
 * Club seats Stage 4, Session 4A (owner rulings 2026-12-23): the ask on a page wall, who is told, how it is answered; the walls
 * closed on purpose; the tournament wall. Plan: docs/projects/active/CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 4 and §11.
 *
 * What these pin, and why:
 *  - An ask is offered ONLY where giving one switch would open the page (`askState`). A level head, a member limited to some
 *    teams, an owner's page and a role-decided page meet no button that can never be answered (ruling 6).
 *  - The server decides it again (the route calls the same predicate), keeps the seven-day rule, caps a day's asks, never tells
 *    the asker, and tells the owners and the people who manage members only (rulings 1-3; the 12-19 member-access ruling).
 *  - Giving the access answers the ask for everyone and tells the member; Leave it is quiet (ruling 4).
 *  - Removal and account close take the ask and the notices naming the person with them (legal MUST 11).
 *  - A treasurer who opens a tournament by link meets the wall, never a tournament frame (ruling 13).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, functionBody } from './_source-code.ts';
import { ASKABLE_ACCESS, PAGE_ASKS, askState, accessAskHref, ACCESS_ASK_WORDS } from '../../lib/access-asks.ts';
import { TOURNAMENT_CONTROL_KEYS, isTournamentPagePath, tournamentWalled } from '../../lib/tournament-wall.ts';
import { NOT_YOURS_PAGES, notYoursText } from '../../lib/not-yours-words.ts';
import { roleWithArticle } from '../../lib/board-people.ts';
import { NOTIFICATION_CATEGORY } from '../../lib/notification-labels.ts';
import { PHONE_ALERT_TITLE as PHONE_ALERT_WORDS } from '../../lib/phone-alert-words.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgRole } from '../../lib/types.ts';

const ORG = (planId: string, enabledAddons: string[] = []) =>
  ({ planId, subscriptionStatus: 'active', enabledAddons }) as unknown as EntitlementOrg;
const CLUB = ORG('club');
const who = (role: OrgRole, capabilities: Record<string, boolean> | null = null, limited = false) => ({ role, capabilities, limited });

describe('Club seats Stage 4A · what can be asked for', () => {
  it('the code list of askable access is the migration’s check list, word for word', () => {
    const sql = readCode('supabase/migrations/675_a_member_asks_for_access.sql');
    const inCheck = sql.match(/org_access_asks_access_check[\s\S]*?\(([\s\S]*?)\)\s*\)/)?.[1] ?? '';
    const keys = [...inCheck.matchAll(/'([a-z_]+)'/g)].map(m => m[1]);
    assert.deepEqual([...keys].sort(), [...ASKABLE_ACCESS].sort());
  });

  it('every page with an ask names an askable key; Calendar and Organization have none (no single switch opens them)', () => {
    for (const [page, access] of Object.entries(PAGE_ASKS)) {
      assert.ok((ASKABLE_ACCESS as readonly string[]).includes(access!), `${page}: ${access}`);
      assert.equal(NOT_YOURS_PAGES[page as keyof typeof NOT_YOURS_PAGES].who === 'wholeClub', false, `${page}: a whole-club page never asks`);
    }
    for (const page of ['calendar', 'organization', 'settings', 'billing', 'auditLog', 'pdfSettings', 'seasonEmails'] as const) {
      assert.equal(PAGE_ASKS[page], undefined, `${page}: no ask`);
    }
    for (const page of ['familiesLimited', 'accountingLimited', 'membersLimited', 'sponsorshipsLimited', 'peopleLimited', 'schedulesLimited'] as const) {
      assert.equal(PAGE_ASKS[page], undefined, `${page}: closed on purpose, no ask`);
    }
  });

  it('the tournament controls the wall reads are the ones Manage member gives', () => {
    const dialog = readCode('components/admin/kit/club/ManageMemberDialog.tsx');
    const block = dialog.match(/const TOURNAMENT_CONTROLS[\s\S]*?\];/)?.[0] ?? '';
    const caps = [...block.matchAll(/cap: '([a-z_]+)'/g)].map(m => m[1]);
    assert.deepEqual(caps, [...TOURNAMENT_CONTROL_KEYS]);
  });
});

describe('Club seats Stage 4A · askState (the button shows only where it can be answered)', () => {
  it('an owner holds everything, and a coach never asks', () => {
    for (const a of ASKABLE_ACCESS) assert.equal(askState(who('owner'), CLUB, a), 'held', a);
    for (const a of ASKABLE_ACCESS) assert.equal(askState(who('coach'), CLUB, a), 'closed', a);
  });

  // Families is an explicit grant, never a role default (CLUB_FAMILIES_BOOK_PLAN §1.2): an admin without it can ask.
  it('an admin without Families can ask for it; given it, holds it', () => {
    assert.equal(askState(who('admin', { module_families: false }), CLUB, 'module_families'), 'askable');
    assert.equal(askState(who('admin'), CLUB, 'module_families'), 'askable');
    assert.equal(askState(who('admin', { module_families: true }), CLUB, 'module_families'), 'held');
  });

  it('a treasurer can ask for the tournaments (one switch opens them)', () => {
    assert.equal(askState(who('treasurer'), CLUB, 'module_tournaments'), 'askable');
  });

  it('a member limited to some teams meets no ask for a page that is never given to them', () => {
    for (const a of ['module_families', 'module_accounting', 'module_members', 'module_sponsorships', 'fields_permits'] as const) {
      assert.equal(askState(who('staff', null, true), CLUB, a), 'closed', `${a}: closed on purpose`);
    }
  });

  it('a role that can never hold a switch is closed (a league admin and Fields and permits)', () => {
    assert.equal(askState(who('league_admin'), CLUB, 'fields_permits'), 'closed');
  });

  it('a page the plan doesn’t carry is closed, whatever the switch says', () => {
    assert.equal(askState(who('staff'), ORG('tournament'), 'module_families'), 'closed');
  });
});

describe('Club seats Stage 4A · the ask on the server', () => {
  const server = readCode('lib/access-asks-server.ts');
  const ask = functionBody(server, 'askForAccess');
  const route = readCode('app/api/admin/access-asks/route.ts');

  it('the route takes only an askable key and asks the same predicate again', () => {
    assert.match(route, /isAskableAccess\(/);
    assert.match(ask, /askState\(/);
    assert.match(ask, /if \(state === 'held'\) return \{ ok: false, status: 409/);
    assert.match(ask, /if \(state !== 'askable'\) return \{ ok: false, status: 403, code: 'not_askable' \}/);
  });

  it('keeps the seven-day rule (an insert, else an update only of an ask at least seven days old) and a day’s cap', () => {
    assert.match(ask, /\.insert\(\{ org_id: org\.id, asked_by: asker\.userId, access, asked_at: askedAt \}\)/);
    assert.match(ask, /insErr\.code !== '23505'/);
    assert.match(ask, /\.lte\('asked_at', cutoff\)/);
    assert.match(ask, /ASK_AGAIN_DAYS \* DAY_MS/);
    // One limit across every kind of ask since 4B (lib/ask-cap-server.ts).
    assert.match(ask, /if \(await atTodaysAskLimit\([^)]*\)\) return \{ ok: false, status: 429, code: 'too_many' \}/);
    assert.match(readCode('lib/ask-cap-server.ts'), />= ASKS_PER_DAY/);
  });

  it('tells the owners and the people who manage members, never the asker, and never an empty list', () => {
    assert.match(ask, /orgOwnerUserIds\(org\.id\)/);
    assert.match(ask, /members\.filter\(managesMembers\)/);
    assert.match(ask, /\.filter\(id => id !== asker\.userId\)/);
    assert.match(ask, /excludeUserIds: \[asker\.userId\]/);
    assert.match(ask, /if \(told\.length && me && name\)/);
  });

  it('only the people who answer asks read the open ones, and only they leave one', () => {
    assert.match(route, /answersAsks\(/);
    assert.match(functionBody(server, 'answersAsks'), /managesMembers\(viewer\)/);
    assert.match(server, /m\.role === 'owner' \|\| hasCapability\(m\.role, m\.limited \? capabilitiesForLimited\(m\.capabilities\) : m\.capabilities, 'manage_members'\)/);
    assert.match(functionBody(server, 'leaveAsk'), /m\.user_id === viewerUserId\) return false/);
  });

  it('Leave it is quiet: it files the ask and deletes the notices, and tells no one', () => {
    const leave = functionBody(server, 'leaveAsk');
    assert.doesNotMatch(leave, /notify\(/);
    assert.match(leave, /deleteNotices\(/);
    assert.match(leave, /\.is\('left_at', null\)/);
  });

  it('a change to the member answers their asks: given → the member is told (by no name); no longer askable → it ends', () => {
    const answer = functionBody(server, 'answerAsksFor');
    assert.match(answer, /if \(state === 'askable'\) continue;/);
    assert.match(answer, /await endAsk\(/);
    assert.match(answer, /if \(state === 'held' && !r\.left_at && member\)/);
    assert.match(answer, /eventType: ACCESS_GIVEN, userIds: \[userId\]/);
    const patch = readCode('app/api/admin/members/[memberId]/route.ts');
    assert.match(patch, /if \(roleChanging \|\| hasCapabilitiesUpdate \|\| hasStatusUpdate \|\| scopeWrite \|\| runsWrite !== undefined\) await answerAsksFor\(org, target\.user_id\)/);
    assert.match(patch, /if \(scopeWrite \|\| runsWrite !== undefined\) await answerAsksFor\(org, target\.user_id\);\n    return NextResponse\.json\(\{ ok: true \}\)/, 'a limit-only save answers too');
  });

  it('a clean-up that ENDS asks never reads a failed level read as limited (it throws, and nothing is ended)', () => {
    assert.match(functionBody(server, 'readOpenAsks'), /\{ strict: true \}/);
    assert.match(functionBody(server, 'answerAsksFor'), /\{ strict: true \}/);
    assert.match(server, /if \(sErr\) \{ if \(opts\.strict\) throw sErr; scopesFailed = true; \}/);
  });

  it('removal and account close take the asks and the notices naming the person with them', () => {
    assert.match(readCode('lib/member-removal-server.ts'), /await deleteAsksOf\(org\.id, userId\)/);
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'), /await deleteAsksOf\(org\.id, target\.user_id\)/);
    assert.match(readCode('lib/account-close-server.ts'), /await deleteAskNoticesNaming\(userId\)/);
    assert.match(readCode('lib/account-close-plan.ts'), /'org_access_asks\.asked_by': 'delete-at-close'/);
  });

  it('the table is server-only: row security on, nothing granted to a browser role', () => {
    const sql = readCode('supabase/migrations/675_a_member_asks_for_access.sql');
    assert.match(sql, /alter table public\.org_access_asks enable row level security/i);
    assert.match(sql, /revoke all on (table )?public\.org_access_asks from anon, authenticated/i);
    assert.match(sql, /on delete cascade/i);
  });

  it('the door opens Manage on the member, marked with the ask', () => {
    assert.equal(accessAskHref('/uat-rep-club/admin', 'm1', 'module_families'), '/uat-rep-club/admin/org/members?manage=m1&ask=module_families');
  });
});

describe('Club seats Stage 4A · the notices', () => {
  it('the ask is a Needs-attention kind with a way to end; giving access is a plain notice', () => {
    assert.equal(NOTIFICATION_CATEGORY.access_asked, 'act');
    assert.equal(NOTIFICATION_CATEGORY.access_given, 'know');
    assert.match(readCode('lib/needs-attention.ts'), /access_asked: accessAsked/);
  });

  it('a phone alert never shows the asker’s name on a lock screen', () => {
    assert.equal(typeof PHONE_ALERT_WORDS.access_asked, 'string');
    assert.doesNotMatch(String(PHONE_ALERT_WORDS.access_asked), /\{|\$/);
  });

  it('the access-given notice never names who gave it (legal MUST 6)', () => {
    const t = `${ACCESS_ASK_WORDS.given.title('Families')} ${ACCESS_ASK_WORDS.given.body('Families')}`;
    assert.doesNotMatch(t, /Morgan|owner|by /i);
  });
});

describe('Club seats Stage 4A · the wall words', () => {
  it('a page someone can be given names the owner, then anyone who manages members', () => {
    assert.equal(
      notYoursText('families', 'Morgan Ellis', 'admin'),
      `${NOT_YOURS_PAGES.families.what} Morgan Ellis (owner), or anyone who manages members, can give an admin access.`,
    );
  });

  it('Schedules says who holds it, including Fields and permits', () => {
    assert.match(notYoursText('schedules', 'Morgan Ellis', 'treasurer'), /Morgan Ellis \(owner\), the club’s admins and the people who hold Fields and permits open it\./);
    assert.match(notYoursText('schedules', null, 'treasurer'), /The club’s owner, its admins and the people who hold Fields and permits open it\./);
  });

  it('a wall closed on purpose says what to do instead, and names nobody but the owner', () => {
    for (const page of ['familiesLimited', 'accountingLimited', 'membersLimited', 'sponsorshipsLimited', 'schedulesLimited'] as const) {
      const w = NOT_YOURS_PAGES[page];
      assert.ok(w.instead, `${page}: has an instead sentence`);
      const text = notYoursText(page, 'Morgan Ellis', 'head_coach');
      assert.doesNotMatch(text.replace('Morgan Ellis (owner)', ''), /Morgan|Ellis/, `${page}: the owner is named only once, as the owner`);
      assert.doesNotMatch(text, /can give a head coach access/, `${page}: no grant sentence on a closed wall`);
    }
  });

  it('a staff member is "a staff member" (the missing word)', () => {
    assert.equal(roleWithArticle('staff'), 'a staff member');
  });

  it('the tournament wall says nothing of the tournament itself (legal MUST 9)', () => {
    assert.doesNotMatch(NOT_YOURS_PAGES.tournaments.what, /\{|\$/);
    assert.equal(PAGE_ASKS.tournaments, 'module_tournaments');
  });
});

describe('Club seats Stage 4A · the tournament wall', () => {
  it('a treasurer gets the wall; one control, the switch or an owner keeps the frame', () => {
    assert.equal(tournamentWalled(who('treasurer'), CLUB), true);
    assert.equal(tournamentWalled(who('treasurer', { submit_scores: true }), CLUB), false);
    assert.equal(tournamentWalled(who('treasurer', { module_tournaments: true }), CLUB), false);
    assert.equal(tournamentWalled(who('owner'), CLUB), false);
  });

  it('a tournament-only workspace never walls its own tournaments', () => {
    assert.equal(tournamentWalled(who('treasurer'), ORG('tournament')), false);
  });

  it('the wall is decided on the server, by the tournaments layout, for every tournament page', () => {
    const layout = readCode('app/[orgSlug]/admin/tournaments/layout.tsx');
    assert.match(layout, /tournamentWalled\(/);
    assert.match(layout, /return <NotYoursScreen \{\.\.\.await notYoursScreenProps\(ctx, 'tournaments'\)\} \/>/);
  });

  it('the organization\'s own screens under the segment are not wall pages (their redirects to the club\'s pages keep working)', () => {
    const B = '/club/admin';
    assert.equal(isTournamentPagePath(`${B}/tournaments/schedule`, B), true);
    assert.equal(isTournamentPagePath(`${B}/tournaments`, B), true);
    assert.equal(isTournamentPagePath(`${B}/tournaments/settings/members`, B), false);
    assert.equal(isTournamentPagePath(`${B}/tournaments/sponsors`, B), false);
    assert.equal(isTournamentPagePath(`${B}/families`, B), false);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/layout.tsx'), /if \(onWallPage && tournamentWalled\(/);
  });

  it('a layout is not a data guard: the preview pages\' server read asks the wall too', () => {
    assert.match(readCode('lib/tournament-preview.ts'), /if \(tournamentWalled\(\{ role: ctx\.role, capabilities: ctx\.capabilities \}, ctx\.org\)\) notFound\(\);/);
    assert.match(readCode('app/[orgSlug]/admin/layout.tsx'), /onTournamentPage && !tournamentWalled\(/);
  });

  it('the frame collapses for a walled member: no event header, no tournament nav, no tournament name in the title', () => {
    assert.match(readCode('app/[orgSlug]/admin/AdminChrome.tsx'), /suspended=\{suspended \|\| tournamentWall\}/);
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'), /tournamentWalled\(/);
    assert.match(readCode('app/[orgSlug]/admin/AdminTitleManager.tsx'), /tournamentWalled\(/);
    assert.match(readCode('components/admin/AdminTopStrip.tsx'), /onTournaments: !walled && isTournamentEventShell\(/);
  });
});
