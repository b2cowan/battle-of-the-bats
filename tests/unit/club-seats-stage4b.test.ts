/**
 * Club seats Stage 4, Session 4B (owner rulings 7 to 9 of 2026-12-23, and 14 as re-ruled 2026-12-25): who refunds, the one
 * who-owes list, and "Ask for this time". Plan: docs/projects/active/CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 4 and §11.
 *
 * What these pin, and why:
 *  - The list's total IS the tile's figure, to the cent, and the list is gated as the tile is (rulings 8, 9): two figures of one
 *    name that disagree, or a page wider than the tile that opens it, is the defect.
 *  - The list names no player and no family (legal MUST 10).
 *  - The refund line is for the reader who can't open Registrations, and names the owner only (ruling 7).
 *  - Who may ask for field time is decided on the server: can add to that team's schedule AND can't give time (legal MUST A1).
 *  - The ask keeps ids, times and a count; ended, it keeps only the team and the date; the club sending ANY time answers it
 *    (legal MUSTs A2 to A8).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource, functionBody } from './_source-code.ts';
import { buildOwedList, owedListExport, owedListHref, owedRowHref, OWED_LIST_WORDS } from '../../lib/club-owed-list.ts';
import { owedToTheClub } from '../../lib/club-band-view.ts';
import { MONEY_PAGE_WORDS } from '../../lib/house-league-money-words.ts';
import { clubPlaceAt } from '../../lib/admin-kit-nav.ts';
import { TEAM_TIME_ASK_WORDS as W, askedPlace, askedWhat, type AskedTime } from '../../lib/team-time-asks.ts';
import { canOpenClubSchedules, handsTeamsTime } from '../../lib/club-schedule-gate.ts';
import { NOT_YOURS_PAGES, notYoursText } from '../../lib/not-yours-words.ts';
import { NOTIFICATION_CATEGORY } from '../../lib/notification-labels.ts';
import { PHONE_ALERT_TITLE } from '../../lib/phone-alert-words.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';

const team = (teamId: string, teamName: string, outstanding: number, overdue = 0) => ({ teamId, teamName, outstanding, overdue: { amount: overdue } });
const LEAGUE = { amount: 310.4, players: 3, seasons: [{ id: 's1', name: 'Fall 2026', owing: 210.4, players: 2 }, { id: 's2', name: 'Winter 2027', owing: 100, players: 1 }, { id: 's3', name: 'Paid up', owing: 0, players: 0 }] };

describe('Owed to the club · the list behind the tile (rulings 8 and 9)', () => {
  const list = buildOwedList({ teams: [team('t1', '15U AAA', 1200.1, 400), team('t2', '13U AA', 0), team('t3', '11U A', 75.25)], league: LEAGUE });

  it('its total is the tile’s own sum, to the cent, and the rows add up to it', () => {
    assert.equal(list.total, owedToTheClub({ teams: { amount: 1275.35, overdue: 400 }, league: { amount: 310.4, players: 3 } }).total);
    assert.equal(Math.round(list.rows.reduce((n, r) => n + r.owed, 0) * 100), Math.round(list.total * 100));
  });

  it('largest first, only what owes: a team at nothing and a season paid up are no row', () => {
    assert.deepEqual(list.rows.map(r => r.name), ['15U AAA', 'Fall 2026', 'Winter 2027', '11U A']);
    assert.equal(list.teams?.overdue, 400);
  });

  it('a team opens its account; a season opens its Money page on Still owing', () => {
    assert.equal(owedRowHref('/club/admin', list.rows[0]), '/club/admin/accounting/teams/t1');
    assert.equal(owedRowHref('/club/admin', list.rows[1]), '/club/admin/house-league/seasons/s1/money?tab=owing');
  });

  it('counts players, never names one (legal MUST 10): on the page and in its file', () => {
    assert.equal(OWED_LIST_WORDS.detail(list.rows[1]), '2 players');
    const file = owedListExport(list);
    assert.deepEqual(file.headers, ['Who owes', 'Program', 'Detail', 'Owed']);
    assert.deepEqual(file.rows.at(-1), ['Total', '', '', list.total]);
    assert.doesNotMatch(readCode('app/api/admin/accounting/owed/route.ts') + readCode('lib/club-owed-list.ts'), /first_name|last_name|playerName|guardian|payer/);
  });

  it('half a read still answers: the teams’ rows stand and the page is told house league’s part is missing', () => {
    const half = buildOwedList({ teams: [team('t1', '15U AAA', 10)], league: null, leagueFailed: true });
    assert.equal(half.leagueFailed, true);
    assert.equal(half.total, 10);
    assert.deepEqual(buildOwedList({ teams: null, league: null }).rows, []);
  });

  it('is gated on the server as the tile is: the books, then each half by its own rule', () => {
    const route = readCode('app/api/admin/accounting/owed/route.ts');
    assert.match(route, /resolveClubMoney\(req, \{ scope: 'books', write: false \}\)/);
    assert.match(route, /if \('error' in gate\) return gate\.error;/);
    assert.match(route, /canOpenRepMoney\(ctx, ctx\.org\)\s*\?/);
    assert.match(route, /houseLeagueAccess\(ctx, ctx\.org\)\.readMoney\s*\?/);
  });

  it('both tiles of that name open it, as a real link', () => {
    assert.match(readCode('app/[orgSlug]/admin/accounting/page.tsx'), /href: owedListHref\(/);
    assert.match(readCode('components/admin/kit/club/ClubBand.tsx'), /owedListHref\(/);
    assert.match(readCode('components/coaches/MoneySummaryBand.tsx'), /<Link/);
    assert.equal(owedListHref('/club/admin'), '/club/admin/accounting/owed');
  });
});

describe('who refunds (ruling 7)', () => {
  it('names the owner and then the roles whose desk refunds, never another person', () => {
    assert.equal(MONEY_PAGE_WORDS.refundsBy('Priya Shah'), 'Refunds are made from the child’s registration by the registration desk: Priya Shah (owner), the club’s admins, league admins and league registrars.');
    assert.match(MONEY_PAGE_WORDS.refundsBy(null), /: the club’s owner, /);
  });
  it('is sent only to a reader who can’t open Registrations; the desk keeps its own line', () => {
    assert.match(readCode('app/api/admin/house-league/seasons/[seasonId]/ledger/route.ts'), /canHouseLeague\(ctx!, ctx!\.org, 'read'\) \? \{\} : \{ refundsBy:/);
    assert.match(readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/money/page.tsx'), /opensRegistrations \? W\.registrations : W\.refundsBy\(/);
  });
});

const ONE: AskedTime = { place: 'Field 1 at Riverside Park', startsAt: '2027-01-12T23:00:00.000Z', endsAt: '2027-01-13T00:30:00.000Z', dates: 1 };
const WEEKLY: AskedTime = { ...ONE, dates: 8 };

describe('Ask for this time · the words', () => {
  it('says the place, the day and the clock; a weekly ask its dates', () => {
    assert.equal(askedPlace('Riverside Park', 'Field 1'), 'Field 1 at Riverside Park');
    assert.equal(askedPlace('Riverside Park', null), 'Riverside Park');
    assert.equal(askedWhat(ONE), 'Field 1 at Riverside Park on Jan 12, 6:00–7:30 p.m.');
    assert.equal(askedWhat(WEEKLY), 'Field 1 at Riverside Park at 6:00–7:30 p.m. on 8 dates from Jan 12');
  });
  it('the bell promises what the rule does (any time sent answers it), and never prints an email for a name', () => {
    assert.equal(W.bell.body('Sam Lee', '15U AAA', ONE), 'Sam Lee asked for Field 1 at Riverside Park on Jan 12, 6:00–7:30 p.m. for 15U AAA. It waits on your Overview until the club sends the team time or someone leaves it.');
    assert.match(W.bell.body(null, '15U AAA', WEEKLY), /^Someone on 15U AAA asked for Field 1/);
    // A line that ends in a clock time takes no second period.
    assert.match(W.bell.body(null, '15U AAA', ONE), /7:30 p\.m\. It waits/);
    assert.equal(W.list.line({ ...ONE, teamId: 't', team: '15U AAA', askedBy: 'Sam Lee', askedAt: '2026-12-30T17:00:00.000Z' }).endsWith('–7:30 p.m.'), true);
    assert.equal(W.bell.title(null, '15U AAA'), '15U AAA asks for field time');
    assert.match(readCode('lib/team-time-asks-server.ts'), /displayName\?\.trim\(\) \|\| null/);
    assert.doesNotMatch(readCode('lib/team-time-asks-server.ts'), /\.email\b/);
  });
  it('waits on someone, and its phone alert names no one', () => {
    assert.equal(NOTIFICATION_CATEGORY.team_time_asked, 'act');
    assert.equal(PHONE_ALERT_TITLE.team_time_asked, 'Someone asked for field time for a team');
  });
  it('the Schedules wall says who can ask, not "your team’s page" (legal MUST A7)', () => {
    assert.ok('schedulesLimited' in NOT_YOURS_PAGES);
    const wall = notYoursText('schedulesLimited', 'Priya Shah', 'admin');
    assert.match(wall, / A team’s coaches can ask for field time: they add the practice on the team’s page, and ask there if the club hasn’t given the team that time\.$/);
    assert.doesNotMatch(wall, /your team/);
  });
});

describe('Ask for this time · who, once, and who sees it', () => {
  const server = readCode('lib/team-time-asks-server.ts');
  const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/time-ask/route.ts');
  const check = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts');

  it('the ask and the button ask one rule: adds to the team’s schedule, can’t give time, on a plan that hands time out (MUST A1)', () => {
    assert.match(functionBody(server.replace('export const mayAskForTime = (p: { planId: OrgPlan | null | undefined; capabilities: CoachCapabilities; givesTime: boolean }): boolean =>', 'function mayAskForTime(p) {') .replace("clubSchedulerOn(p.planId);", "clubSchedulerOn(p.planId); }"), 'mayAskForTime'),
      /!p\.givesTime && canManageSchedule\(p\.capabilities\) && clubSchedulerOn\(p\.planId\)/);
    for (const src of [route, check]) assert.match(src, /mayAskForTime\(\{ planId: ctx\.org\.planId, capabilities: assignment\.capabilities, givesTime: /);
  });

  it('only this team’s own coach, in this club; a closed season answers as every coach route does', () => {
    assert.match(route, /team\.orgId !== ctx\.org\.id/);
    assert.match(route, /find\(a => a\.teamId === teamId\)/);
    assert.match(route, /refuseWithoutLiveSeat\(/);
    assert.ok(route.indexOf('mayAskForTime(') < route.indexOf('req.json()'), 'refused before the body is read');
  });

  it('what is stored is decided on the server: the club’s place, dates still to come, and only time the team wasn’t given', () => {
    assert.match(route, /resolveClubVenueSelection\(/);
    assert.match(route, /b\.startMs > now/);
    assert.match(route, /kind === 'not_given'/);
    assert.doesNotMatch(route, /body\.(place|label|note|team|dates|name)\b/);
  });

  it('once in 7 days per team (insert, else update only where the last ask is old), inside one day’s limit across every ask', () => {
    const ask = functionBody(server, 'askForTeamTime');
    assert.match(ask, /canAskAgain\(standing\.askedAt, now\)/);
    assert.match(ask, /\.insert\(\{ team_id: p\.team\.id, org_id: p\.org\.id, \.\.\.row \}\)/);
    assert.match(ask, /\.lte\('asked_at', cutoffIso\(now\)\)/);
    assert.match(ask, /atTodaysAskLimit\(p\.userId, now\)/);
    assert.match(readCode('lib/access-asks-server.ts'), /atTodaysAskLimit\(asker\.userId, now\)/);
    const cap = readCode('lib/ask-cap-server.ts');
    assert.match(cap, /from\('org_access_asks'\)/);
    assert.match(cap, /from\('rep_team_time_asks'\)/);
  });

  it('tells the owners and the Fields and permits holders, never the asker, never an empty list', () => {
    const ask = functionBody(server, 'askForTeamTime');
    assert.match(ask, /\[\.\.\.new Set\(\[\.\.\.owners, \.\.\.holders\]\)\]\.filter\(id => id !== p\.userId\)/);
    assert.match(ask, /if \(told\.length\)/);
  });

  it('the coach reads the date only: no name, no place (MUST A2)', () => {
    const own = functionBody(server, 'readTeamAsk');
    assert.match(own, /select\('asked_at, left_at, last_ends_at'\)/);
    assert.match(own, /return \{ askedAt: data\.asked_at, waiting: /);
    assert.match(readCode('components/venue/useClashCheck.ts'), /ask: j\?\.ask \?\? null/, 'an answer without it offers no button');
  });

  it('the card and the list go only to the people who hand rep teams time; never a member limited to some teams (MUST A2)', () => {
    const CLUB = { planId: 'club', subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg;
    const opens = (role: 'owner' | 'admin' | 'treasurer' | 'league_admin' | 'coach', capabilities: Record<string, boolean> | null = null, limited = false) =>
      canOpenClubSchedules({ planId: 'club', role, capabilities, limited }) && handsTeamsTime({ role, capabilities }, CLUB);
    assert.equal(opens('owner'), true);
    assert.equal(opens('admin'), true);
    assert.equal(opens('treasurer', { fields_permits: true }), true, 'a Fields and permits holder');
    assert.equal(opens('treasurer'), false);
    assert.equal(opens('league_admin'), false);
    assert.equal(opens('coach'), false);
    assert.equal(opens('treasurer', { fields_permits: true }, true), false, 'limited to some teams');
    assert.match(readCode('lib/club-brief.ts'), /if \(handsTeamsTime\(ctx, org\)\) reads\.push/);
    assert.match(readCode('app/api/admin/schedules/route.ts'), /r\.repTeams \? readTeamTimeAsks\(orgId\)/);
    const leave = readCode('app/api/admin/schedules/time-asks/route.ts');
    assert.match(leave, /resolveScheduler\(req\)/);
    assert.match(leave, /if \(!r\.repTeams\) return/);
  });
});

describe('Ask for this time · how it ends', () => {
  const server = readCode('lib/team-time-asks-server.ts');
  const sql = readSource('supabase/migrations/681_a_team_asks_for_field_time.sql');

  it('any time the club sends the team answers it, and only what landed; a review or a bill gives no time', () => {
    const send = functionBody(readCode('lib/club-schedule-send.ts'), 'sendSchedule');
    const at = send.indexOf('answerTeamTimeAsks(');
    assert.ok(at > send.indexOf('stepFor('), 'after the send’s steps');
    const call = send.slice(at, at + 420);
    assert.match(call, /landed\.flatMap/);
    assert.match(call, /l\.kind === 'final'/);
    assert.match(call, /c\.kind === 'gains' \|\| c\.kind === 'moved'/, 'a practice moved to a new time or place is time sent too');
  });

  it('Leave it, and a last date that has passed, clear the asker and what was asked and delete the notices (MUSTs A3, A4)', () => {
    const end = functionBody(server, 'endAsk');
    assert.match(end, /\.\.\.NOTHING_ASKED, left_at:/);
    assert.match(end, /deleteNotices\(/);
    const cleared = server.match(/const NOTHING_ASKED = \{([\s\S]*?)\}/)![1];
    for (const c of ['asked_by', 'org_venue_id', 'facility_id', 'starts_at', 'ends_at', 'dates', 'last_ends_at']) {
      assert.match(cleared, new RegExp(`${c}: null`));
      assert.match(sql.slice(sql.indexOf('or (left_at is not null')), new RegExp(`${c} is null`), `the database holds ${c} empty too`);
    }
  });

  it('a removed member, a closed account and a coach who left the team leave no ask behind (MUST A8)', () => {
    assert.match(readCode('lib/member-removal-server.ts'), /deleteTeamTimeAsksOf\(org\.id, userId\)/);
    // A removal that deletes the whole account never reaches that step: the notices naming them go before the account does.
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'), /await deleteTeamTimeAsksOf\(org\.id, target\.user_id\);\s*const \{ error: authError \} = await supabaseAdmin\.auth\.admin\.deleteUser/);
    assert.match(readCode('lib/account-close-server.ts'), /deleteTeamTimeAskNoticesNaming\(userId\)/);
    assert.match(readCode('lib/account-close-plan.ts'), /'rep_team_time_asks\.asked_by': 'delete-at-close'/);
    assert.match(functionBody(server, 'readTeamTimeAsks'), /listActiveStaffForTeams\(/);
  });

  it('the table is the server’s alone, one row a team, and holds no typed text (MUST 1 as amended)', () => {
    assert.match(sql, /alter table public\.rep_team_time_asks enable row level security/);
    assert.match(sql, /revoke all on public\.rep_team_time_asks from anon, authenticated/);
    assert.match(sql, /primary key \(team_id\)/);
    const table = sql.slice(sql.indexOf('create table'), sql.indexOf('create index'));
    assert.doesNotMatch(table, /\b(text|varchar|jsonb?)\b/);
  });
});

describe('the ways back', () => {
  const place = (path: string, seasonAccess: { read: boolean; readMoney: boolean; email: boolean }) => clubPlaceAt(path, '/o/admin', {
    canUse: c => c === 'module_accounting', seasonAccess, orgTabs: [], runsRepTeams: true, hasPayouts: false, opensFamilies: false,
  });
  const moneyOnly = { read: false, readMoney: true, email: false };
  it('Owed to the club goes back to Accounting, and draws no tab row', () => {
    const at = place('/o/admin/accounting/owed', moneyOnly);
    assert.equal(at?.title, 'Owed to the club');
    assert.deepEqual(at?.back, { href: '/o/admin/accounting', label: 'Accounting' });
    assert.deepEqual(at?.tabs ?? [], []);
  });
  it('someone who reads only a season’s Money goes back to Accounting, never to a wall; everyone else to House league', () => {
    assert.equal(place('/o/admin/house-league/seasons/s1/money', moneyOnly)?.back?.href, '/o/admin/accounting');
    assert.equal(place('/o/admin/house-league/seasons/s1/money', { read: true, readMoney: true, email: true })?.back?.label, 'House league');
  });
});
