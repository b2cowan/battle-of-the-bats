import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canChangePermits, canReadVenueLibrary, canSaveVenueLibrary } from '../../lib/venue-library.ts';
import { canClosePlace, mayCloseEveryPlace, seesEveryProgram } from '../../lib/place-closure-window.ts';
import { canOpenClubSchedules, holderHandsTime, isScheduleBuilder } from '../../lib/club-schedule-gate.ts';
import { canOpenCalendar, kitCalendarLink, kitSchedulesLink } from '../../lib/admin-kit-nav.ts';
import { houseLeagueAccess } from '../../lib/house-league-access.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import { functionBody, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB SEATS STAGE 3, SESSION 3A — THE FIELDS AND PERMITS SWITCH OPENS ITS DOORS (rulings 9 and 13, owner 2026-12-21).
 *
 * The switch ADDS its holder to: changing permits; changing venues; Close a place (every place, every program); Schedules
 * (reads included); handing out time; the "asked for time" bell and the Overview's Today card; the Calendar. It TAKES
 * NOTHING AWAY (the league admin keeps venues and Close a place; "Run tournaments" keeps venues; owner and admin keep all).
 * Never a league admin or registrar (a permit limits where they place games — ruling 10), never a coach, never a member
 * limited to some levels. Every door is decided on the SERVER; each client button asks the same rule.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
const ON = { fields_permits: true };
const org = (planId: string) => ({ planId, subscriptionStatus: 'active', enabledAddons: [] }) as unknown as EntitlementOrg;
const CLUB = org('club');

/** The members the matrices run: [name, role, capabilities, limited, holds the switch]. */
const MEMBERS: readonly [string, string, Record<string, boolean> | null, boolean, boolean][] = [
  ['owner', 'owner', null, false, true],
  ['admin', 'admin', null, false, true],
  ['admin whose stored override is off', 'admin', { fields_permits: false }, false, true],
  ['staff without the key', 'staff', null, false, false],
  ['staff with the key', 'staff', ON, false, true],
  ['staff with the key, limited to some levels (inert grant)', 'staff', ON, true, false],
  ['treasurer with the key', 'treasurer', ON, false, true],
  ['league admin with the key (never offered)', 'league_admin', ON, false, false],
  ['league registrar with the key (never offered)', 'league_registrar', ON, false, false],
  ['coach with the key', 'coach', ON, false, false],
];

describe('the Fields and permits holders, door by door', () => {
  it('who changes permits: the owner, an admin and the holder — never a league admin or registrar, a coach or a limited member', () => {
    for (const [name, role, capabilities, limited, holds] of MEMBERS) {
      assert.equal(canChangePermits({ role, capabilities, limited }), holds, name);
    }
    assert.equal(canChangePermits({ role: null, capabilities: ON }), false);
  });

  it('who saves venues: the holder is ADDED; the league admin and "Run tournaments" keep it', () => {
    assert.equal(canSaveVenueLibrary('owner', null), true);
    assert.equal(canSaveVenueLibrary('admin', null), true);
    assert.equal(canSaveVenueLibrary('staff', null), false);
    assert.equal(canSaveVenueLibrary('staff', ON), true, 'the switch');
    assert.equal(canSaveVenueLibrary('staff', ON, true), false, 'limited: the stored grant is inert');
    assert.equal(canSaveVenueLibrary('treasurer', ON), true);
    assert.equal(canSaveVenueLibrary('league_admin', null), true, 'takes nothing away: venues stay the league admin’s');
    assert.equal(canSaveVenueLibrary('league_admin', ON), true);
    assert.equal(canSaveVenueLibrary('staff', { create_tournaments: true }), true, 'tournament organizers keep venues');
    assert.equal(canSaveVenueLibrary('coach', ON), false);
    assert.equal(canSaveVenueLibrary('league_registrar', null), false);
  });

  it('who READS the library follows: the holder reads permits and opens their files', () => {
    assert.equal(canReadVenueLibrary({ role: 'staff', capabilities: null }, CLUB), false);
    assert.equal(canReadVenueLibrary({ role: 'staff', capabilities: ON }, CLUB), true);
    assert.equal(canReadVenueLibrary({ role: 'staff', capabilities: ON, limited: true }, CLUB), false);
    assert.equal(canReadVenueLibrary({ role: 'coach', capabilities: ON }, CLUB), false);
  });

  it('Close a place: the holder closes EVERY place and sees every program; the league admin keeps the door and its limits', () => {
    for (const [name, role, capabilities, limited, holds] of MEMBERS) {
      const m = { role, capabilities, limited };
      assert.equal(seesEveryProgram(m), holds, `${name}: sees every program`);
      assert.equal(mayCloseEveryPlace(m, { noPlaces: false, fromSeason: false }), holds, `${name}: every place`);
      // The door itself: the holder, plus the league admin by ROLE whatever the switch says.
      assert.equal(canClosePlace(m), holds || role === 'league_admin', `${name}: Close a place`);
    }
    // The league admin's T1 rule (a club with no places, from a season) is unchanged.
    assert.equal(mayCloseEveryPlace({ role: 'league_admin' }, { noPlaces: true, fromSeason: true }), true);
    assert.equal(mayCloseEveryPlace({ role: 'league_admin' }, { noPlaces: false, fromSeason: true }), false);
    assert.equal(mayCloseEveryPlace({ role: 'staff', capabilities: ON }, { noPlaces: false, fromSeason: false }), true);
    assert.equal(canClosePlace({ role: 'league_registrar' }), false);
  });

  it('Schedules: the builders are the owner, an admin and the holder — and the plan carries the scheduler', () => {
    for (const [name, role, capabilities, limited, holds] of MEMBERS) {
      assert.equal(isScheduleBuilder({ role, capabilities, limited }), holds, name);
      assert.equal(canOpenClubSchedules({ planId: 'club', role, capabilities, limited }), holds, `${name} on Club`);
      assert.equal(canOpenClubSchedules({ planId: 'tournament_plus', role, capabilities, limited }), false, `${name} without the scheduler`);
    }
    assert.equal(canOpenClubSchedules({ planId: 'club', role: 'staff' }), false, 'no capabilities at all');
    assert.equal(canOpenClubSchedules({ planId: null, role: 'owner' }), false);
  });

  it('house league: a holder who opens it gives time rather than asks for it; a league admin still asks', () => {
    const season = { status: 'active' };
    const holder = houseLeagueAccess({ role: 'staff', capabilities: { fields_permits: true, module_house_league: true } }, CLUB, season);
    assert.equal(holder.giveTime, true);
    assert.equal(holder.askForTime, false, 'a holder is no league runner, so nothing to ask');
    const limitedHolder = houseLeagueAccess({ role: 'staff', capabilities: { fields_permits: true, module_house_league: true }, limited: true }, CLUB, season);
    assert.equal(limitedHolder.giveTime, false, 'inert grant');
    const leagueAdmin = houseLeagueAccess({ role: 'league_admin', capabilities: ON }, CLUB, season);
    assert.equal(leagueAdmin.giveTime, false);
    assert.equal(leagueAdmin.askForTime, true);
    assert.equal(houseLeagueAccess({ role: 'admin', capabilities: null }, CLUB, season).giveTime, true);
  });

  it('the Calendar: the switch opens it with no program key of the holder’s own, never on a Tournament plan', () => {
    const none = () => false;
    assert.equal(canOpenCalendar({ canUse: none, tournamentTier: false }), false, 'a member with no program');
    assert.equal(canOpenCalendar({ canUse: none, tournamentTier: false, fieldsHolder: true }), true, 'the holder');
    assert.equal(canOpenCalendar({ canUse: none, tournamentTier: true, fieldsHolder: true }), false, 'no club side on a Tournament plan');
    assert.equal(canOpenCalendar({ canUse: c => c === 'module_rep_teams', tournamentTier: false }), true, 'unchanged for a program holder');
    assert.equal(kitCalendarLink({ base: '/c/admin', canUse: none, isCanceled: false, tournamentTier: false, fieldsHolder: true })?.href, '/c/admin/calendar');
    assert.equal(kitCalendarLink({ base: '/c/admin', canUse: none, isCanceled: true, tournamentTier: false, fieldsHolder: true }), null);
  });

  it('the Schedules row: the holder sees it with no program key where the plan carries a program to hand time to', () => {
    const none = () => false;
    const row = (over: Partial<Parameters<typeof kitSchedulesLink>[0]> = {}) =>
      kitSchedulesLink({ base: '/c/admin', canUse: none, isCanceled: false, role: 'staff', capabilities: ON, planId: 'club', holderHandsTime: true, ...over });
    assert.equal(row()?.href, '/c/admin/schedules');
    assert.equal(row({ holderHandsTime: false }), null, 'nothing to hand time to');
    assert.equal(row({ capabilities: null }), null, 'staff without the switch');
    assert.equal(row({ limited: true }), null, 'a limited member’s grant is inert');
    assert.equal(row({ role: 'league_admin' }), null, 'a league admin never builds');
    assert.equal(row({ planId: 'tournament_plus' }), null);
    assert.equal(holderHandsTime({ role: 'staff', capabilities: ON }, CLUB), true);
    assert.equal(holderHandsTime({ role: 'staff', capabilities: null }, CLUB), false);
    assert.equal(holderHandsTime({ role: 'admin', capabilities: null }, CLUB), false, 'owner and admin are decided by their own keys, as before');
    assert.equal(holderHandsTime({ role: 'staff', capabilities: ON, limited: true }, CLUB), false);
  });
});

describe('every door is decided on the SERVER, with the member (never the bare role)', () => {
  it('the permits routes: the read and every write ask the member', () => {
    const route = readCode('app/api/admin/org/permits/route.ts');
    assert.match(route, /const me = await fieldsMember\(ctx\);/, 'the scope read carries stored capabilities: the limit is read');
    assert.match(route, /const canSave = canChangePermits\(me\);/);
    assert.match(route, /if \(!canChangePermits\(ctx\)\) \{/, 'POST (the role read, capabilities already barred)');
    assert.match(route, /isScheduleBuilder\(me\)/);
    assert.doesNotMatch(route, /canChangePermits\(ctx\.role\)/);
    const doc = readCode('app/api/admin/org/permits/document/route.ts');
    assert.match(doc, /if \(!canChangePermits\(g\.ctx\)\) \{/);
    assert.doesNotMatch(doc, /canChangePermits\(g\.ctx\.role\)/);
  });

  it('the venue library route: the save rule reads the holder, GET and POST', () => {
    const route = readCode('app/api/admin/org/venues/route.ts');
    assert.match(route, /canSaveVenueLibrary\(ctx\.role, ctx\.capabilities, me\.limited\)/);
    assert.match(route, /canSaveVenueLibrary\(ctx\.role, ctx\.capabilities, \(await fieldsMember\(ctx\)\)\.limited\)/);
  });

  it('Close a place: the gate hands the routes the MEMBER, and no route reads `ctx.role` for a closure rule', () => {
    const gate = readCode('lib/place-closure-route.ts');
    assert.match(gate, /const member = await fieldsMember\(ctx\);\s*if \(!canClosePlace\(member\)\) return \{ refused: forbidden\(\) \} as const;\s*return \{ ctx, member \} as const;/);
    for (const file of ['app/api/admin/org/place-closures/route.ts', 'app/api/admin/org/place-closures/reopen/route.ts']) {
      const code = readCode(file);
      assert.doesNotMatch(code, /seesEveryProgram\(ctx\.role\)|mayCloseEveryPlaceHere\(ctx\.org, ctx\.role|closeFrame\(ctx\.org, ctx\.role|closeSource\(ctx\.org, ctx\.role|reopenPreview\(g\.ctx\.org, g\.ctx\.role/, file);
    }
    assert.match(readCode('app/api/admin/org/place-closures/reopen/route.ts'), /reopenPreview\(g\.ctx\.org, g\.member, ids\)/);
    const server = readCode('lib/place-closure-window-server.ts');
    for (const fn of ['closeFrame', 'closeSource', 'mayCloseEveryPlaceHere', 'reopenPreview']) {
      assert.match(server, new RegExp(`export async function ${fn}\\(org: Org, member: ClosureMember`), fn);
    }
  });

  it('the client buttons ask the same rule with the stored capabilities AND the level limit', () => {
    const asks = /canClosePlace\(\{ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups \}\)/;
    for (const file of ['app/[orgSlug]/admin/calendar/page.tsx', 'app/[orgSlug]/admin/permits/venues/page.tsx',
      'app/[orgSlug]/admin/permits/venues/[venueId]/page.tsx', 'components/admin/kit/club/ClubHubKit.tsx']) {
      assert.match(readCode(file), asks, file);
    }
    // The Permits screens take their buttons from the server's answer, never a role of their own.
    assert.doesNotMatch(readCode('app/[orgSlug]/admin/permits/page.tsx'), /canChangePermits/);
  });

  it('every Schedules route is gated by resolveScheduler, which asks the member; a holder opens rep teams with the plan', () => {
    const gate = functionBody(readCode('lib/club-schedule-server.ts'), 'resolveScheduler');
    assert.match(gate, /if \(!isScheduleBuilder\(ctx\)\) return \{ error: refusal\(403, 'not_a_builder', R\.who\) \};/);
    assert.match(gate, /handsTeamsTime\(ctx, ctx\.org\)/);
    assert.match(readCode('lib/club-schedule-gate.ts'), /canOpenModule\(m, org, 'module_rep_teams'\) \|\| holdsFieldsByGrant\(m\)/);
    assert.match(readCode('lib/club-schedule-gate.ts'), /export const isScheduleBuilder = \(m: ScheduleMember\)/);
  });

  it('the schedule builders\' bell reads the holders too, and drops a limited member’s inert grant', () => {
    const body = functionBody(readCode('lib/club-schedule-send.ts'), 'tellBuilders');
    assert.match(body, /\.or\('role\.in\.\(owner,admin\),capabilities->>fields_permits\.eq\.true'\)/);
    assert.doesNotMatch(body, /\.in\('role', \['owner', 'admin'\]\)/);
    assert.match(body, /const holders = await fieldsHolderUserIds\(p\.orgId, \(members \?\? \[\]\) as Member\[\]\);/);
    assert.match(body, /holders\.has\(m\.user_id\) && isScheduleBuilder\(m\)/);
    const handBack = readCode('lib/club-hand-back.ts');
    assert.match(handBack, /const holders = await fieldsHolderUserIds\(p\.org\.id, rows\);/);
    assert.match(handBack, /holders\.has\(m\.user_id\) && canOpenClubSchedules\(\{ planId: p\.org\.planId, role: m\.role, capabilities: m\.capabilities \}\)/);
  });

  it('"asked for time": the bell goes to the owners and the holders by grant — never the admins — and the Today card follows the rule', () => {
    const handoff = readCode('lib/league-time-handoff-server.ts');
    assert.match(handoff, /fieldsGrantHolderUserIds\(p\.orgId\)/);
    assert.match(handoff, /userIds: told, excludeUserIds: \[p\.actorId\]/);
    assert.doesNotMatch(handoff.slice(handoff.indexOf('house_league_time_asked') - 700, handoff.indexOf('house_league_time_asked') + 400), /admins|role/i);
    const fields = readCode('lib/club-fields-server.ts');
    assert.match(fields, /\.not\('role', 'in', '\(owner,admin\)'\)\.eq\('capabilities->>fields_permits', 'true'\)/);
    assert.match(fields, /isLimitedToLevels\(/, 'a limited member’s stored grant is inert here too');
    assert.match(readCode('lib/club-brief.ts'), /canOpenClubSchedules\(\{ planId: org\.planId, role: ctx\.role, capabilities: ctx\.capabilities \}\)/);
  });

  it('the Calendar: the server learns the holder — every program the plan carries — and so does the door', () => {
    const lib = functionBody(readCode('lib/club-calendar.ts'), 'calendarPrograms');
    assert.match(lib, /const own = calendarKeyPrograms\(member, org\);\s*if \(!holdsFieldsByGrant\(/);
    assert.match(lib, /own\.includes\('rep'\) \|\| hasModuleEntitlement\(org, 'module_rep_teams'\)/);
    assert.match(lib, /own\.includes\('event'\) \|\| \(!isTournamentOnlyWorkspace\(org\) && hasModuleEntitlement\(org, 'module_events'\)\)/);
    // …but "no door into a program the reader can't open" (/review 2026-12-21): doors and head coaches follow their own keys.
    const cal = readCode('lib/club-calendar.ts');
    assert.match(cal, /const canOpenRep = keyPrograms\.includes\('rep'\);/);
    assert.match(cal, /: !canOpenRep \? null/);
    for (const p of ['league', 'event', 'tournament']) assert.match(cal, new RegExp(`door: keyPrograms\\.includes\\('${p}'\\) \\? \\{`));
    assert.match(readCode('app/api/admin/club-calendar/route.ts'), /limited: \(await fieldsMember\(ctx\)\)\.limited/);
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'), /kitCalendarLink\(\{ base, canUse, isCanceled, tournamentTier: isTournamentTier\(currentOrg\?\.planId\), fieldsHolder \}\)/);
    assert.match(readCode('components/admin/AdminBarPlace.tsx'), /fieldsHolder: holdsFieldsByGrant\(/);
  });

  it('what stays the owner’s and an admin’s: the club-time switch (a club setting) and its pointer', () => {
    const route = readCode('app/api/admin/org-settings/club-time/route.ts');
    assert.doesNotMatch(route, /isScheduleBuilder/);
    assert.match(route, /ctx\.role !== 'owner' && ctx\.role !== 'admin'/);
    assert.match(functionBody(readCode('lib/club-time-server.ts'), 'firstPermitPointer'), /role !== 'owner' && role !== 'admin'/);
    assert.match(readCode('lib/place-setup.ts'), /\(p\.role === 'owner' \|\| p\.role === 'admin'\) && hasOrgVenueLibrary\(p\.planId\)/);
  });
});
