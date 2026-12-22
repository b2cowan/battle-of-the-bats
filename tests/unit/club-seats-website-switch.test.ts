/**
 * CLUB SEATS STAGE 3, SESSION 3A — THE WEBSITE AND ANNOUNCEMENTS SWITCH, AND "RUNS EVERY LEVEL" AT THE EMAIL DOORS
 * (rulings 3, 4 and 11, owner 2026-12-21; /legal CLUB_SEATS_STAGE3_SEATS_REVIEW.md).
 *
 *   · whoever holds the switch writes the Public site (pages, look, notice, trophy case) by ONE rule (`mayWriteSite` →
 *     `looksAfterWebsite`), on the routes and on every screen that offers a write; the web address, the club's own address, the site's
 *     on/off switch, the listing and the club's name stay the owner's;
 *   · the switch ALONE sends the every-family email (Public site off does not take it; Communications off does), as counts and with no
 *     family named, to "Every family" and nothing else; the Families book is not asked and its lists stay refused;
 *   · whoever runs every level writes to every level's families and coaches as a level lead writes to their own;
 *   · Staff otherwise still never open Communications, and a member limited to some levels never gets club-wide People email.
 *
 * The pure rules are run; the routes and readers (server-only) are pinned by their source, as the repo's other route guards do.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { readCode } from './_source-code.ts';
import { mayWriteSite } from '../../lib/public-site-rules.ts';
import { mayKeepTrophyCase } from '../../lib/club-trophies-rules.ts';
import { looksAfterWebsite } from '../../lib/club-switches.ts';
import {
  canFinish, canReadSend, chooseCoaches, familyKindAllowed, groupOffered, isLevelLead, offeredLevels, seatMayEmailLevel, seatOf,
  type SeatFacts,
} from '../../lib/club-group-email-rules.ts';
import {
  clubWindowKinds, familyDoor, familyReader, memberPlaceFacts, opensCommunications, websiteDoorOpen,
} from '../../lib/club-communications-place.ts';
import { audienceChoices, type AudiencePerson } from '../../lib/families-audience.ts';
import { RECORD, WINDOW } from '../../lib/club-group-email-words.ts';
import { whatTheyCanOpen, writesWithoutASeat } from '../../lib/member-access.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgRole } from '../../lib/types.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const CLUB_ORG = { planId: 'club', subscriptionStatus: 'active', enabledAddons: [] } as unknown as EntitlementOrg;
// A plan with a club side but no Families (a tournament plan with the house league added on).
const NO_FAMILIES = { planId: 'tournament_plus', subscriptionStatus: 'active', enabledAddons: ['module_house_league'] } as unknown as EntitlementOrg;
const LEVEL_A = '11111111-1111-4111-8111-111111111111';
const LEVEL_B = '22222222-2222-4222-8222-222222222222';

const SITE = { website_announcements: true };
const asMember = (role: OrgRole, capabilities: Record<string, boolean> | null, o: { levels?: string[] | null; runs?: boolean } = {}) =>
  ({ role, capabilities, repGroupIds: o.levels ?? null, runsRepGroups: !!o.runs });

// ── 1 · the Public site's write rule ─────────────────────────────────────────────────────────────────────────────────────────

describe('the site writer: owner, admin, or a Website and announcements holder — never a coach, never a limited member', () => {
  it('owner and admin write by role, whatever a stored override says', () => {
    assert.equal(mayWriteSite({ role: 'owner', capabilities: null }), true);
    assert.equal(mayWriteSite({ role: 'admin', capabilities: null }), true);
    assert.equal(mayWriteSite({ role: 'admin', capabilities: { website_announcements: false } }), true);
  });
  it('anyone else writes only with the switch on', () => {
    for (const role of ['staff', 'treasurer', 'league_admin', 'league_registrar'] as const) {
      assert.equal(mayWriteSite({ role, capabilities: SITE }), true, `${role} with the switch`);
      assert.equal(mayWriteSite({ role, capabilities: null }), false, `${role} without it`);
      assert.equal(mayWriteSite({ role, capabilities: { website_announcements: false } }), false, `${role} switched off`);
    }
  });
  it('never a volunteer: their access is their job, and a grant carried over from an earlier role stays inert (/review 2026-12-21)', () => {
    assert.equal(mayWriteSite({ role: 'official', capabilities: SITE }), false);
  });
  it('never a coach, never a member limited to some levels, never a role the product does not know', () => {
    assert.equal(mayWriteSite({ role: 'coach', capabilities: SITE }), false);
    assert.equal(mayWriteSite({ role: 'staff', capabilities: SITE, limited: true }), false);
    assert.equal(mayWriteSite({ role: 'manager', capabilities: SITE }), false);
    assert.equal(mayWriteSite({ role: null, capabilities: SITE }), false);
  });
  it('is the one rule: `looksAfterWebsite` answers the same for every role', () => {
    for (const role of ['owner', 'admin', 'staff', 'official', 'treasurer', 'league_admin', 'league_registrar', 'coach'] as const) {
      for (const capabilities of [null, SITE, { website_announcements: false }]) {
        for (const limited of [false, true]) {
          assert.equal(mayWriteSite({ role, capabilities, limited }), looksAfterWebsite({ role, capabilities, limited }), `${role} ${JSON.stringify(capabilities)} ${limited}`);
        }
      }
    }
  });
  it('the trophy case follows it, and still needs the site on the plan', () => {
    assert.equal(mayKeepTrophyCase({ role: 'staff', capabilities: SITE, opensSite: true }), true);
    assert.equal(mayKeepTrophyCase({ role: 'staff', capabilities: SITE, opensSite: false }), false);
    assert.equal(mayKeepTrophyCase({ role: 'staff', capabilities: null, opensSite: true }), false);
    assert.equal(mayKeepTrophyCase({ role: 'staff', capabilities: SITE, limited: true, opensSite: true }), false);
    assert.equal(mayKeepTrophyCase({ role: 'owner', opensSite: true }), true);
  });
});

describe('every door of the Public site asks that rule — and the owner-only parts stay the owner’s', () => {
  const access = readCode('lib/public-site-access.ts');
  it('the look editor and the words editor use `mayWriteSite` with the member', () => {
    assert.match(access, /if \(ctx\.role === 'owner'\) return \{ ctx \};\s*if \(!mayWriteSite\(\{ role: ctx\.role, capabilities: ctx\.capabilities, limited: !!ctx\.repGroupIds \}\) \|\| !mayOpenSiteEditor\(ctx\)\) return \{ error: forbidden\(\) \};/);
    assert.match(access, /write && !mayWriteSite\(\{ role: ctx\.role, capabilities: ctx\.capabilities, limited: !!ctx\.repGroupIds \}\)/);
    assert.doesNotMatch(access, /ctx\.role !== 'admin'/);
  });
  it('the editor page, the preview, the branding page and the trophy doors ask the same rule, never a role list', () => {
    assert.match(read('app/[orgSlug]/admin/public-site/page.tsx'), /const canWrite = mayWriteSite\(\{ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups \}\);/);
    assert.doesNotMatch(read('app/[orgSlug]/admin/public-site/page.tsx'), /const canWrite = userRole === 'owner'/);
    assert.match(read('app/[orgSlug]/admin/public-site/preview/page.tsx'), /mayWriteSite\(\{ role: ctx\.role, capabilities: ctx\.capabilities, limited: !!ctx\.repGroupIds \}\)/);
    assert.match(read('app/[orgSlug]/admin/tournaments/branding/page.tsx'), /mayWriteSite\(\{ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups \}\)/);
    for (const rel of ['app/[orgSlug]/admin/public-site/trophy-case/page.tsx', 'app/[orgSlug]/admin/tournaments/registrations/page.tsx', 'components/admin/AdminBarPlace.tsx']) {
      assert.match(read(rel), /mayKeepTrophyCase\(\{ role: userRole, capabilities: userCapabilities, limited: (limitedToTeamGroups), opensSite: canOpen\('module_public_site'\) \}\)/, rel);
    }
  });
  it('the owner-only panels of the editor stay the owner’s', () => {
    const page = read('app/[orgSlug]/admin/public-site/page.tsx');
    assert.match(page, /const isOwner = userRole === 'owner';/);
    for (const panel of ['CoachNamesPanel', 'OwnAddressPanel', 'VisibilityPanel']) assert.match(page, new RegExp(`<${panel}[^>]*isOwner=\\{isOwner\\}`), panel);
  });
  it('a non-owner never changes anything but the club’s look through org-settings (the switch, the listing, the name, the address stay the owner’s)', () => {
    const route = read('app/api/admin/org-settings/route.ts');
    assert.match(route, /if \(role !== 'owner' && Object\.keys\(body\)\.some\(k => !CLUB_LOOK_FIELDS\.includes\(k\)\)\) \{\s*return NextResponse\.json\(\{ error: 'Only the owner can change this\.' \}, \{ status: 403 \}\);/);
    const builder = read('lib/public-site-builder.ts');
    const fields = /export const CLUB_LOOK_FIELDS[^=]*=\s*\[([^\]]*)\]/.exec(builder)?.[1] ?? '';
    for (const owned of ['isPublic', 'isDiscoverable', 'name', 'slug', 'customDomain', 'domain']) assert.doesNotMatch(fields, new RegExp(`'${owned}'`), owned);
  });
  it('the club’s own address is the owner’s alone, whatever the website switch says', () => {
    for (const rel of ['app/api/admin/public-site/own-address/route.ts', 'app/api/admin/public-site/own-address/retry/route.ts']) {
      assert.match(read(rel), /role !== 'owner'\) return NextResponse\.json\(\{ error: W\.ownerOnly \}, \{ status: 403 \}\)/, rel);
    }
    const route = read('app/api/admin/public-site/own-address/route.ts');
    assert.equal((route.match(/role !== 'owner'\) return NextResponse\.json\(\{ error: W\.ownerOnly \}/g) ?? []).length, 2, 'the save and the removal');
    assert.match(read('app/api/admin/public-site/own-address/check/route.ts'), /canEdit: r\.ctx\.role === 'owner'/);
  });
});

// ── 2 · the every-family email ───────────────────────────────────────────────────────────────────────────────────────────────

describe('the switch alone opens the club’s window for "Every family" — Public site off does not take it, Communications off does', () => {
  const holder = (over: Record<string, boolean> = {}, org = CLUB_ORG, role: OrgRole = 'staff') =>
    memberPlaceFacts(asMember(role, { website_announcements: true, module_communications: true, ...over }), org);

  it('a holder with the Public site OFF still has the door and the reader', () => {
    const f = holder({ module_public_site: false });
    assert.equal(familyDoor(f), 'club');
    assert.equal(websiteDoorOpen(f), true);
    assert.equal(clubWindowKinds(f), 'every');
    assert.deepEqual(familyReader(f), { scope: 'website' });
    assert.equal(opensCommunications(f), true);
  });
  it('Communications off takes it (no group email from any screen), and so does a plan with no Families', () => {
    const off = holder({ module_communications: false });
    assert.equal(familyDoor(off), null);
    assert.equal(websiteDoorOpen(off), false);
    assert.equal(familyReader(off), null);
    assert.equal(opensCommunications(off), false);
    assert.equal(websiteDoorOpen(holder({}, NO_FAMILIES)), false);
  });
  it('without the switch there is no door (staff otherwise never open Communications)', () => {
    const f = memberPlaceFacts(asMember('staff', { module_communications: true }), CLUB_ORG);
    assert.equal(familyDoor(f), null);
    assert.equal(opensCommunications(f), false);
    assert.equal(f.seat.any, false);
  });
  it('a member limited to some levels never holds it (the server reads the grant as off; the door is shut either way)', () => {
    const f = memberPlaceFacts(asMember('staff', { website_announcements: true, module_communications: true }, { levels: [LEVEL_A] }), CLUB_ORG);
    assert.equal(websiteDoorOpen(f), false);
    assert.equal(f.seat.website, undefined);
  });
  it('the owner and admins keep every audience; a holder is offered "Every family" only; a lead keeps their level', () => {
    assert.equal(clubWindowKinds(memberPlaceFacts(asMember('owner', null), CLUB_ORG)), 'all');
    assert.equal(clubWindowKinds(memberPlaceFacts(asMember('admin', { module_communications: true }), CLUB_ORG)), 'all');
    const seat = (role: OrgRole) => memberPlaceFacts(asMember(role, { website_announcements: true, module_communications: true }), CLUB_ORG).seat;
    const holderSeat = seat('treasurer');
    for (const kind of ['teams', 'season', 'list', 'level', 'season_divisions']) assert.equal(familyKindAllowed(holderSeat, 'every', kind), false, kind);
    assert.equal(familyKindAllowed(holderSeat, 'every', 'every'), true);
    assert.equal(familyKindAllowed(seat('owner'), 'all', 'list'), true);
    const lead = memberPlaceFacts(asMember('staff', { module_communications: true, module_rep_teams: true }, { levels: [LEVEL_A], runs: true }), CLUB_ORG).seat;
    assert.equal(familyKindAllowed(lead, null, 'level'), true);
    assert.equal(familyKindAllowed(lead, null, 'every'), false);
  });
  it('a league seat that runs the house league keeps its season door and reaches "Every family" through the switch', () => {
    const f = holder({ module_house_league: true }, CLUB_ORG, 'league_admin');
    assert.equal(familyDoor(f), 'season', 'the season door is theirs first');
    assert.equal(clubWindowKinds(f), 'every');
    assert.deepEqual(familyReader(f), { scope: 'league' }, 'the league reader already reads every-family emails as counts');
  });
  it('the Families list button is the owner’s and admins’ (a holder’s window is "Every family" only)', () => {
    assert.match(readCode('components/admin/kit/useCommunicationsFacts.ts'), /return !!f && clubWindowKinds\(f\) === 'all';/);
  });
  it('Manage offers the holder the Communications row it needs', () => {
    const rows = whatTheyCanOpen({ role: 'staff', capabilities: SITE }, CLUB_ORG, { limited: false });
    assert.ok(rows.some(r => r.module === 'module_communications'));
    assert.equal(writesWithoutASeat({ role: 'staff', capabilities: SITE }, false), true);
  });
});

describe('the route: the switch is not a new door — the same gate, the same send, held to "Every family"', () => {
  const route = readCode('app/api/admin/families/email/route.ts');
  const send = readCode('lib/families-email.ts');
  const auth = readCode('lib/club-communications-auth.ts');
  it('the gate admits the holder and nothing in it reads the Public site', () => {
    assert.match(auth, /door !== 'club' && door !== 'level' && !websiteDoorOpen\(facts\)/);
    const place = readCode('lib/club-communications-place.ts');
    assert.doesNotMatch(place, /module_public_site/);
    assert.doesNotMatch(auth, /module_public_site/);
  });
  it('every other audience is refused at the preview and the send (one rule), and "Families from a list" without the book too', () => {
    assert.match(route, /if \(!familyKindAllowed\(facts\.seat, kinds, scope\.kind\)\) return notOffered\(\);/);
    assert.match(route, /if \(body\.kind === 'list' && !facts\.holdsBook\) return notOffered\(\);/);
    assert.match(send, /if \(opts\.seat && !familyKindAllowed\(opts\.seat, opts\.kinds, asked\.kind\)\) return refuse\(403, CW\.notOffered, 'not_offered'\);/);
    assert.match(route, /sendFamilyEmailToClub\(ctx, body, \{ seat: facts\.seat, kinds: clubWindowKinds\(facts\) \}\)/);
  });
  it('the preview and the send tell a holder counts, never names, and read no Families list or club-wide Last sent', () => {
    assert.match(send, /const site = opts\.kinds === 'every';\s*const counts = lead \|\| site;/);
    assert.match(send, /\{ lists: opts\.holdsBook && !counts \}\), counts \? null : lastFamilyEmail/);
    assert.match(send, /optedOutNamed: counts \? null :/);
    assert.match(send, /\.\.\.\(lead \|\| site \? \{ missedNamed: null \} : \{\}\)/);
    assert.match(send, /holdsBook: opts\.holdsBook && !counts/);
  });
  it('the shared three in 24 hours and the unsubscribe list are the send’s own: a holder uses `deliverFamilyEmail` and `loadFamilyAudience` as every sender', () => {
    assert.match(send, /await deliverFamilyEmail\(\{/);
    assert.match(send, /loadFamilyAudience\(ctx\.org\.id, ctx\.org\.slug, \{ attach: true, lists: scope\.kind === 'list' \}\)/);
    assert.doesNotMatch(route, /emailAllowance|suppress/);
  });
  it('a holder chooses where replies go (a lead’s are the club’s), and the window says BEFORE Send that their own address is seen', () => {
    assert.match(send, /const asLead = lead && asked\.kind === 'level';/);
    assert.match(send, /asLead \? await familyReplyChoice\(ctx, \{ \.\.\.body, replyTo: 'club' \}\) : await familyReplyChoice\(ctx, body\)/);
    const win = readCode('components/admin/kit/club/families/EmailFamiliesWindow.tsx');
    assert.match(win, /const site = !!preview\?\.site;/);
    assert.match(win, /state=\{reply\} offerCopy meSeen=\{site\} \/>/);
    assert.match(readCode('components/admin/kit/club/communications/ReplyParts.tsx'), /sub=\{meSeen \? WINDOW\.replyMeSeen\(replies\.me!\.address\) : replies\.me!\.address\}/);
    assert.equal(WINDOW.replyMeSeen('riley.chen@example.com'), 'riley.chen@example.com, your own address, goes to every family who replies.');
  });
  it('the "who can read this" line gains the holders, under the existing one', () => {
    assert.match(readCode('components/admin/kit/club/families/EmailFamiliesWindow.tsx'), /<p className=\{ck\.hint\}>\{CW\.readers\}<\/p>\s*(?:\{\s*\}\s*)?\{!season && !lead && kind === 'every' && <p className=\{ck\.hint\}>\{CW\.readersEvery\}<\/p>\}/);
    assert.match(WINDOW.readersEvery, /Website and announcements can read an every-family email there too, and sees how many families it reached, not who\.$/);
  });
  it('a holder finishes an "Every family" email and no other, and is told how many it missed', () => {
    assert.match(route, /const everyOnly = clubWindowKinds\(facts\) === 'every';/);
    assert.match(route, /const lead = everyOnly \? null : await levelLogReaderFor/);
    assert.match(send, /\(opts\.everyOnly \? q\.eq\('audience_kind', 'every'\)\.is\('season_id', null\)/);
    assert.match(send, /missedNamed: stillMissed\.length && !opts\.lead && !opts\.everyOnly \?/);
    assert.match(readCode('lib/club-communications-log.ts'), /if \(clubWindowKinds\(g\.facts\) === 'every'\) \{\s*return row\.audienceKind === 'every' && !row\.seasonId \? \{ door: 'club' \}/);
  });
});

describe('the sent record: a holder reads the club’s every-family emails as counts — no family named, no one-family message, no coach or board email', () => {
  const log = read('lib/families-emails-log.ts');
  const body = (name: string) => new RegExp(`export function ${name}\\([^)]*\\)[^{]*\\{([\\s\\S]*?)\\n\\}`).exec(log)![1];
  const readable = new Function('reader', 'row', body('familySendReadable')) as (r: unknown, row: unknown) => boolean;
  const shown = new Function('reader', 'row', body('familyNamesShown')) as (r: unknown, row: unknown) => boolean;
  const site = { scope: 'website' };
  it('the rule reads only "Every family" without a season', () => {
    assert.equal(readable(site, { season_id: null, audience_kind: 'every' }), true);
    for (const audience_kind of ['teams', 'season', 'list', 'season_divisions']) assert.equal(readable(site, { season_id: null, audience_kind }), false, audience_kind);
    assert.equal(readable(site, { season_id: 'x', audience_kind: 'every' }), false);
  });
  it('names are never shown to a holder, and the other readers are as before', () => {
    assert.equal(shown(site, { season_id: null }), false);
    assert.equal(shown({ scope: 'all', oneFamily: false }, { season_id: null }), true);
    assert.equal(shown({ scope: 'league' }, { season_id: null }), false);
    assert.equal(shown({ scope: 'league' }, { season_id: 's' }), true);
    assert.equal(shown({ scope: 'level', teamIds: [], viewerId: 'v' }, { season_id: null }), false);
  });
  it('the list reads only those rows, never a one-family message or a season, and the record reads through the same rule', () => {
    assert.match(log, /reader\.scope === 'website' \? q\.eq\('audience_kind', 'every'\)\.is\('season_id', null\)/);
    assert.match(log, /const readsMessages = reader\.scope === 'league' \|\| \(reader\.scope === 'all' && reader\.oneFamily\);/);
    assert.match(log, /before \|\| reader\.scope === 'level' \|\| reader\.scope === 'website'/);
    assert.match(log, /if \(!familySendReadable\(reader, data as any\)\) return null;/);
  });
  it('a holder is no colleague reader: the coach and board log is its own seat, which a holder does not have', () => {
    const seat = memberPlaceFacts(asMember('treasurer', { website_announcements: true, module_communications: true }), CLUB_ORG).seat;
    assert.equal(seat.website, true);
    // a treasurer's board seat is the treasurer's own; the switch adds no coach group and no board read
    assert.equal(seat.coaches, null);
    const staff = memberPlaceFacts(asMember('staff', { website_announcements: true, module_communications: true }), CLUB_ORG).seat;
    assert.equal(staff.any, false);
    assert.equal(staff.board, false);
    assert.equal(staff.coaches, null);
    assert.equal(canReadSend(staff, 'v', { kind: 'board', groupKind: 'board_all', reachesRep: false, sentBy: 'x' }, true), false);
    assert.equal(canReadSend(staff, 'v', { kind: 'coaches', groupKind: 'rep_staff', reachesRep: true, sentBy: 'x' }, false), false);
  });
  it('the record words for a reader without names are the drawing’s', () => {
    assert.equal(RECORD.didntReach, 'Didn’t reach');
    assert.equal(RECORD.didntReachCount(7), '7 families');
    assert.equal(RECORD.didntReachCount(1), '1 family');
    assert.equal(RECORD.didntReachWhy, 'Their address bounced or was refused.');
    assert.equal(RECORD.adminCanSee, 'An Admin can see who it missed and fix their addresses.');
    assert.match(readCode('components/admin/kit/club/families/EmailLog.tsx'), /const countsOnly = !!detail && detail\.missedNamed === undefined;/);
  });
  it('the choices a holder is counted over are "Every family" alone', () => {
    const people = [{ personId: 'p', email: 'a@x.test', lists: [], roster: [{ teamId: 't', teamName: 'T', current: true }], league: [], coGuardians: [], seasonRows: [] }] as unknown as AudiencePerson[];
    const c = audienceChoices(people, new Set(), 'sender@x.test', [], { everyOnly: true });
    assert.deepEqual({ teams: c.teams, seasons: c.seasons, lists: c.lists, levels: c.levels }, { teams: [], seasons: [], lists: [], levels: [] });
    assert.ok(c.every >= 0);
  });
});

// ── 3 · whoever runs every level ───────────────────────────────────────────────────────────────────────────────────────────

describe('whoever runs every level writes to every level’s families and coaches, as a level lead does', () => {
  const facts = (role: OrgRole, over: Partial<SeatFacts> = {}): SeatFacts =>
    ({ role, switchOn: true, teamLimited: false, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: true, planFamilies: true, repModule: true, ...over });
  const every = seatOf(facts('staff', { runsEveryLevel: true }));

  it('an unlimited member who runs every level is a lead of every level', () => {
    assert.ok(isLevelLead(every));
    assert.equal(every.any, true);
    assert.equal(seatMayEmailLevel(every, LEVEL_A), true);
    assert.equal(seatMayEmailLevel(every, LEVEL_B), true);
    assert.equal(seatMayEmailLevel(every, ''), false);
    assert.equal(groupOffered(every, 'level_coaches'), true);
    assert.deepEqual(offeredLevels(every, [{ id: LEVEL_A }, { id: LEVEL_B }], () => false).map(l => l.id), [LEVEL_A, LEVEL_B], 'an empty level stays, as a lead’s does');
  });
  it('with the lead’s limits: no coach group, no board, no other kind of family email', () => {
    assert.equal(every.coaches, null);
    assert.equal(every.board, false);
    for (const g of ['coaches_all', 'rep_staff', 'rep_head', 'league_season', 'league_division', 'coaches_picked', 'board_all', 'board_picked'] as const) {
      assert.equal(groupOffered(every, g), false, g);
    }
    assert.equal(familyKindAllowed(every, null, 'level'), true);
    for (const kind of ['every', 'teams', 'list', 'season']) assert.equal(familyKindAllowed(every, null, kind), false, kind);
  });
  it('they read and finish a level’s coach email, and no board email', () => {
    const row = { kind: 'coaches' as const, groupKind: 'level_coaches', reachesRep: true, sentBy: 'o', levelId: LEVEL_B };
    assert.equal(canReadSend(every, 'v', row, false), true);
    assert.equal(canFinish(every, 'v', row), true);
    assert.equal(canReadSend(every, 'v', { kind: 'board', groupKind: 'board_all', reachesRep: false, sentBy: 'o' }, true), false);
    const people = [{ key: 'u:a', aliases: ['u:a'], userId: 'a', leagueCoachId: null, name: 'A', email: 'a@x.test', rep: [{ userId: 'a', teamId: 't', teamName: 'T', word: 'Head', head: true, name: 'A', email: 'a@x.test', levelId: LEVEL_B }], league: [] }];
    const r = chooseCoaches(people as never, { kind: 'coaches', group: 'level_coaches', levelId: LEVEL_B }, every, { userId: 'v', email: 'v@x.test' }, []);
    assert.equal(r.ok, true);
  });
  it('their family door and reader are the level lead’s, rechecked on the server', () => {
    const f = memberPlaceFacts(asMember('staff', { module_communications: true, module_rep_teams: true }, { runs: true }), CLUB_ORG);
    assert.equal(f.seat.levels && f.seat.levels !== 'any' && f.seat.levels.every, true);
    assert.equal(familyDoor(f), 'level');
    assert.deepEqual(familyReader(f), { scope: 'level' });
    assert.equal(opensCommunications(f), true);
  });
  it('Staff otherwise still never open Communications: no Run under Every level, no switch, no Rep teams, no plan, no role with a seat', () => {
    assert.equal(seatOf(facts('staff')).any, false, 'unlimited Staff with neither');
    assert.equal(seatOf(facts('official')).any, false);
    assert.equal(seatOf(facts('staff', { runsEveryLevel: true, switchOn: false })).any, false, 'Communications off');
    assert.equal(seatOf(facts('staff', { runsEveryLevel: true, repModule: false })).any, false, 'Rep teams off');
    assert.equal(seatOf(facts('staff', { runsEveryLevel: true, planRep: false })).any, false, 'the plan has no rep teams');
    assert.equal(seatOf(facts('staff', { runsEveryLevel: true, planFamilies: false })).any, false, 'the plan has no families');
    assert.equal(seatOf(facts('staff', { runsEveryLevel: true, tournamentOnly: true })).any, false);
    assert.equal(seatOf(facts('coach', { runsEveryLevel: true })).any, false, 'a coach never');
    assert.equal(seatOf(facts('treasurer', { runsEveryLevel: true })).levels, null, 'a treasurer’s seat is the board’s');
    assert.equal(seatOf(facts('league_admin', { runsEveryLevel: true })).levels, null, 'a league seat keeps its own seat');
  });
  it('a member limited to some levels is still the lead of their own levels, and gets no every-level reach from the fact', () => {
    const limited = seatOf(facts('staff', { teamLimited: true, runsLevel: true, ledLevelIds: [LEVEL_A], runsEveryLevel: true }));
    assert.equal(seatMayEmailLevel(limited, LEVEL_A), true);
    assert.equal(seatMayEmailLevel(limited, LEVEL_B), false);
  });
  it('the reads: every level’s teams for the lead’s log, every rep team’s staff for their coach window', () => {
    assert.match(readCode('lib/families-emails-log.ts'), /read = seat\.levels\.every \? read\.not\('group_id', 'is', null\) : read\.in\('group_id', \[\.\.\.seat\.levels\.own\]\);/);
    assert.match(readCode('lib/club-group-email.ts'), /\.\.\.\(isLevelLead\(seat\) && !seat\.levels\.every \? \{ levelIds: seat\.levels\.own \} : \{\}\)/);
    assert.match(readCode('lib/club-group-email.ts'), /runsEveryLevel: runsEveryLevel\(ctx\),/);
    assert.match(readCode('lib/club-communications-place.ts'), /runsLevel: runsSomeLevel\(member\), runsEvery: runsEveryLevel\(member\)/);
  });
});

describe('a member limited to some levels who holds People never gets club-wide People email', () => {
  const base: SeatFacts = { role: 'staff', switchOn: true, teamLimited: true, tournamentOnly: false, planRep: true, planLeague: true, leagueModule: false,
    runsLevel: true, planFamilies: true, repModule: true, ledLevelIds: [LEVEL_A], opensPeople: true };
  it('their seat holds no People read (they read their own sends, as before)', () => {
    const lead = seatOf(base);
    assert.ok(!lead.people);
    const other = { kind: 'people' as const, groupKind: 'people', reachesRep: false, sentBy: 'someone-else' };
    assert.equal(canReadSend(lead, 'me', other, false), false);
    assert.equal(canReadSend(lead, 'me', { ...other, sentBy: 'me' }, false), true, 'their own People email is theirs to read');
  });
  it('an unlimited member who opens People reads them, as before', () => {
    const open = seatOf({ ...base, teamLimited: false, runsLevel: false, role: 'admin', opensPeople: true });
    assert.equal(open.people, true);
  });
  it('the seat builder carries the line, so no future facts widen it', () => {
    assert.match(readCode('lib/club-group-email-rules.ts'), /people: !!f\.opensPeople && !f\.teamLimited/);
  });
});

describe('the words: nothing a customer reads says "seat"', () => {
  it('the new strings', () => {
    for (const w of [WINDOW.readersEvery, WINDOW.replyMeSeen('a@b.test'), RECORD.didntReach, RECORD.didntReachWhy, RECORD.adminCanSee]) {
      assert.doesNotMatch(w, /\bseats?\b/i, w);
    }
  });
});
