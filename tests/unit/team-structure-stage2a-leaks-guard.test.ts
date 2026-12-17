import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TEAM STRUCTURE STAGE 2a — THE LEAKS (build prompt item 6) AND THE SILENT COUNT REQUEST (item 10)
 * (owner ruling 2026-12-04: a member limited to some levels sees ONLY those levels' teams, everywhere).
 *
 * Source guards read CODE (comments stripped): each pins one place a limited member's level limit has to be
 * carried, so a later edit that quietly drops it fails here with the reason.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const CALENDAR = 'lib/club-calendar.ts';

describe('the Calendar shows a limited member only their levels\' teams', () => {
  const code = readCode(CALENDAR);

  it('the reader carries the member\'s rep team scope, and an absent one reads as every team', () => {
    assert.match(between(code, 'export interface CalendarReader', '\n}\n'), /repTeamIds\?: ReadonlySet<string> \| null;/);
    assert.match(code, /const repScope = reader\.repTeamIds \?\? null;/);
    assert.match(code, /const teamShown = \(teamId: string\) => !repScope \|\| repScope\.has\(teamId\);/);
  });

  it('the shown rep events and tryouts are filtered by it, before the shared-slot merge', () => {
    const shown = between(code, 'const bookings: CalendarBooking[] = [];', "if (programs.includes('league'))", 'the shown rep loops');
    const loops = shown.split('for (const r of tryoutRows)');
    assert.equal(loops.length, 2, 'one loop for events, one for tryouts');
    for (const loop of loops) assert.match(loop, /if \(!teamShown\(r\.team_id\)\) continue;/);
    // …and the merge that could name a hidden team as a "shared with" side runs on the filtered list.
    assert.match(code, /bookings: oneBookingPerSharedSlot\(bookings\)/);
  });

  it('the clash pool still reads the WHOLE club (a clash is real whoever can see the other side)', () => {
    const pool = between(code, 'const pool: ClubBooking[] = [];', 'const headOf = ', 'the clash pool');
    assert.doesNotMatch(pool, /teamShown|repScope|repTeamIds/);
    assert.match(pool, /for \(const r of repRows\) \{\n\s+if \(r\.source_tournament_game_id \|\| !r\.org_venue_id\) continue;/);
    assert.match(pool, /for \(const r of tryoutRows\) \{\n\s+if \(!r\.org_venue_id\) continue;/);
    // …and the reads feeding it are not narrowed by level either.
    const reads = between(code, 'const [repRows, tryoutRows', 'const games = await', 'the reads');
    assert.doesNotMatch(reads, /group_id|repTeamIds|repScope/);
  });

  it('a clash with another level\'s team is still marked, but names neither the team nor its head coach', () => {
    const note = between(code, 'const note = (self: ClubBooking', 'for (const { a, b, kind } of findClashPairs(pool))', 'note()');
    assert.match(note, /const hidden = !!otherTeam && !teamShown\(otherTeam\);/);
    assert.match(note, /label: clashOtherName\(hidden \? \{ \.\.\.other, ownerName: 'A team' \} : other\)/);
    assert.match(note, /contact: other\.program === 'rep' && !hidden \? headOf\(otherTeam\) : null/);
  });
});

describe('every road into the Calendar read passes the scope', () => {
  it('the route asks for the member\'s level limit and hands it to both reads (the range and "Next:")', () => {
    const route = readCode('app/api/admin/club-calendar/route.ts');
    assert.match(route, /if \(!GROUP_UNSCOPED_ROLES\.includes\(ctx\.role\)\) \{/, 'asked only for a role it can narrow');
    assert.match(route, /getAuthContextWithRole\(\{ orgSlug, requireOrgSlug: true \}\)/);
    assert.match(route, /repTeamIds = await teamIdsInScope\(limited\);/);
    assert.match(route, /if \(!limited\) return forbidden\(\);/, 'no answer is a refusal, never every team');
    assert.match(route, /const reader = \{[^}]*repTeamIds \}/);
    // One reader, built once, serves `?next=` (readComingBookings) and the range (readClubCalendar).
    assert.equal(route.match(/const reader = /g)?.length, 1);
    assert.match(route, /readComingBookings\(reader, /);
    assert.match(route, /readClubCalendar\(reader, /);
  });

  it('the Overview\'s This week reads the same scope', () => {
    const band = readCode('lib/club-band-read.ts');
    assert.match(band, /repTeamIds: await teamIdsInScope\(ctx\) \}, today/);
  });

  it('Filters and Export run in the browser on the one payload, so they follow it', () => {
    const view = readCode('lib/club-calendar-view.ts');
    assert.doesNotMatch(view, /fetch\(|supabase/, 'the filter/export module reads nothing of its own');
    assert.match(view, /export function matchesFilters/);
  });
});

describe('the attention summary counts only a limited member\'s levels\' tryouts', () => {
  it('the team list the tryout count starts from is narrowed by repGroupIds', () => {
    // lifted to lib/attention-summary.ts unchanged (One app R1, 2026-12-17)
    const route = readCode('lib/attention-summary.ts');
    const count = between(route, 'if (!canSeeRepTeams) return 0;', '.from(\'rep_tryout_registrations\')', 'the tryout count');
    assert.match(count, /if \(ctx\.repGroupIds\) teamsQ = teamsQ\.in\('group_id', ctx\.repGroupIds\);/);
    assert.match(count, /\.from\('rep_teams'\)/);
  });
});

describe('the levels GET returns only the member\'s levels', () => {
  it('filters the list by repGroupIds, and leaves the write handlers\' gate alone', () => {
    const route = readCode('app/api/admin/rep-teams/groups/route.ts');
    const get = between(route, 'export const GET', 'export const POST', 'GET');
    assert.match(get, /ctx!\.repGroupIds \? new Set\(ctx!\.repGroupIds\) : null/);
    assert.match(get, /\.filter\(g => !limit \|\| limit\.has\(g\.id\)\)/);
    assert.match(route, /if \(ctx!\.role !== 'owner' && ctx!\.role !== 'admin'\) return forbidden\(\);/, 'POST stays owner/admin');
  });

  it('the labels are club-wide words and are NOT narrowed (owner ruled: return them, they name no team)', () => {
    assert.doesNotMatch(readCode('app/api/admin/rep-teams/labels/route.ts'), /repGroupIds/);
  });
});

describe('the silent "outside the permit" request (item 10)', () => {
  it('the provider asks only for the owner, or an admin no tournament ticks limit', () => {
    const provider = readCode('components/admin/kit/club/ClubBriefProvider.tsx');
    assert.match(provider, /const \{ currentOrg, userRole, userCapabilities, opensEveryTournament \} = useOrg\(\);/);
    assert.match(provider, /\(userRole === 'owner' \|\| \(userRole === 'admin' && opensEveryTournament\)\)/);
    assert.match(provider, /&outside=1/);
  });

  it('the route that would refuse a limited admin is the one rule the provider mirrors', () => {
    assert.match(readCode('app/api/admin/org/permits/route.ts'),
      /\(ctx\.role !== 'owner' && ctx\.role !== 'admin'\) \|\| ctx\.assignedTournamentIds !== null\) return forbidden\(\)/);
  });

  it('the layout reads the fact for a club organization\'s admin too (an owner needs no read)', () => {
    const layout = readCode('app/[orgSlug]/admin/layout.tsx');
    assert.match(layout, /\(isTournamentOnlyWorkspace\(authCtx\.org\) \? hasCapability\(authCtx\.role, authCtx\.capabilities, 'manage_branding'\) : authCtx\.role === 'admin'\)/);
    assert.match(layout, /opensEveryTournament=\{everyTournament\}/);
  });

  it('widening that read changes nothing for a club: the Sponsors-page rule is false there whatever the flag says', () => {
    const rule = between(readCode('lib/club-sponsorships-place.ts'), 'export function opensTournamentSponsorList(', '\n}\n', 'opensTournamentSponsorList');
    assert.match(rule, /isTournamentOnlyWorkspace\(org\)/);
  });
});
