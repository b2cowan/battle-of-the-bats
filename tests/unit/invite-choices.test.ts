/**
 * CLUB SEATS STAGE 3 · SESSION 3B — invite by what they will do (owner rulings 3, 4, 10 and 12, 2026-12-21; plan
 * CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 3; drawing CLUB_SEATS_STAGE3_DRAWING.html, tabs Invite and Role guide).
 *
 * The ten choices are ONE table (lib/invite-choices.ts) read by the invite window, the invite route and the role guide.
 * These tests hold three promises:
 *   1. every starting set is one the Manage save and the gates accept (no barred switch with a level, no Fields and permits on
 *      a league role, Run every level only without a limit), and none opens the Families book, Plan & billing, the club's
 *      settings or a family's photo answer (ruling 3, /legal [6]);
 *   2. the role guide's cells for the new choices say what the gates themselves do for that starting set;
 *   3. the Opens lines are true at send time (/legal [5]): the level named, the empty-season line before a first season, a
 *      held place never named; and the route takes a CHOICE, never a hand-built set of switches.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INVITE_CHOICES, COACH_GUIDE, GUIDE_ON_REQUEST, choiceForRole, choiceOnPlan, choiceReach, choiceTitle, inviteChoice,
  INVITE_CHOICE_WORDS, type InviteChoice, type InviteChoiceKey,
} from '../../lib/invite-choices.ts';
import { hasCapability, ALL_CAPABILITY_KEYS } from '../../lib/roles.ts';
import {
  GROUP_UNSCOPED_ROLES, LIMIT_BARRED_CAPS, canOpenModule, memberOpensSentence, roleLabel,
} from '../../lib/member-access.ts';
import { FIELDS_SWITCH_BARRED_ROLES, looksAfterFields, looksAfterWebsite } from '../../lib/club-switches.ts';
import { opensPeople, opensPeopleFiles } from '../../lib/club-people-access.ts';
import { opensSponsorships } from '../../lib/club-sponsorships-place.ts';
import { opensClubPhotos, recordsPhotoAnswers } from '../../lib/club-photos-access.ts';
import { seatOf } from '../../lib/club-group-email-rules.ts';
import { canOpenClubSchedules } from '../../lib/club-schedule-gate.ts';
import { auditChangeSentence } from '../../lib/member-audit.ts';
import type { EntitlementOrg } from '../../lib/module-entitlements.ts';
import type { OrgPlan } from '../../lib/types.ts';
import { readCode } from './_source-code.ts';

const org = (planId: OrgPlan): EntitlementOrg => ({ planId, subscriptionStatus: 'active', enabledAddons: [] } as EntitlementOrg);
const CLUB = org('club');
const member = (c: InviteChoice) => ({ role: c.role, capabilities: c.capabilities, limited: !!c.level });
const NEW_FOUR: InviteChoiceKey[] = ['head_rep', 'head_level', 'fields', 'website'];

describe('the ten choices, in five groups (ruling 10)', () => {
  it('lists the drawn names, hints and groups, in order', () => {
    assert.deepEqual(INVITE_CHOICES.map(c => [c.group, c.name, c.hint]), [
      ['runs_the_club', 'Admin', 'every program'],
      ['runs_the_club', 'Treasurer', 'the money'],
      ['runs_the_club', 'Staff', 'game-day help'],
      ['rep_teams', 'Head of rep teams', 'every rep team'],
      ['rep_teams', 'Head of a level', 'one level, such as Select'],
      ['house_league', 'League admin', 'runs the house league'],
      ['house_league', 'League registrar', 'league sign-ups'],
      ['fields_website', 'Fields and permits', 'permits, venues and field time'],
      ['fields_website', 'Website and announcements', 'the site, news and every family'],
      ['volunteers', 'Volunteer', 'scores or the gate'],
    ]);
  });

  it('the six role choices are the role on its own; the four new ones ride Staff (counted as Staff, /billing)', () => {
    for (const c of INVITE_CHOICES) {
      if (NEW_FOUR.includes(c.key)) {
        assert.equal(c.role, 'staff', c.key);
        assert.ok(c.isNew, c.key);
      } else {
        assert.equal(c.capabilities, null, `${c.key}: a role choice starts on the role's defaults`);
        assert.equal(choiceForRole(c.role), c.key);
      }
    }
  });

  it('the window says the question, never "Role" and never "seat"', () => {
    assert.equal(INVITE_CHOICE_WORDS.question('club'), 'What will they do for the club?');
    assert.equal(INVITE_CHOICE_WORDS.title, 'Title on the board');
    assert.equal(INVITE_CHOICE_WORDS.titleHint, 'Shown under their name on the board. It doesn’t change what they can open.');
    const dialog = readCode('components/admin/kit/club/InviteMemberDialog.tsx');
    assert.doesNotMatch(between(dialog, 'export default function InviteMemberDialog', '\n}\n'), /label="Role"|Choose a role/);
    for (const words of [JSON.stringify(INVITE_CHOICES), JSON.stringify(INVITE_CHOICE_WORDS)]) assert.doesNotMatch(words, /\bseat\b/i);
  });
});

describe('every starting set is one the server accepts (ruling 3)', () => {
  it('only known switch keys, and never an owner-only power', () => {
    for (const c of INVITE_CHOICES) {
      for (const key of Object.keys(c.capabilities ?? {})) {
        assert.ok((ALL_CAPABILITY_KEYS as string[]).includes(key), `${c.key}: unknown key ${key}`);
        assert.ok(key !== 'billing' && key !== 'org_settings', `${c.key}: ${key} is the owner's`);
      }
    }
  });

  it('a level choice holds nothing barred for a member limited to some levels, and is never a role a limit can’t narrow', () => {
    for (const c of INVITE_CHOICES.filter(x => x.level)) {
      assert.ok(!GROUP_UNSCOPED_ROLES.includes(c.role), c.key);
      for (const cap of LIMIT_BARRED_CAPS) assert.equal(hasCapability(c.role, c.capabilities, cap), false, `${c.key}: ${cap}`);
      assert.notEqual(c.capabilities?.runs_every_level, true, `${c.key}: Run every level means no limit`);
    }
  });

  it('Fields and permits is never set on a league role; Run every level only without a limit', () => {
    for (const c of INVITE_CHOICES) {
      if ((FIELDS_SWITCH_BARRED_ROLES as readonly string[]).includes(c.role)) assert.notEqual(c.capabilities?.fields_permits, true, c.key);
      if (c.capabilities?.runs_every_level) assert.ok(!c.level && c.role === 'staff', c.key);
    }
  });

  it('no choice opens the Families book, Plan & billing, the club’s settings or records a photo answer', () => {
    for (const c of INVITE_CHOICES) {
      const m = member(c);
      assert.equal(canOpenModule(m, CLUB, 'module_families'), false, c.key);
      assert.equal(hasCapability(c.role, c.capabilities, 'billing'), false, c.key);
      assert.equal(hasCapability(c.role, c.capabilities, 'org_settings'), false, c.key);
      if (c.role !== 'admin') assert.equal(recordsPhotoAnswers(m, CLUB), false, c.key);
    }
  });

  it('every new choice starts with Tournaments off', () => {
    for (const key of NEW_FOUR) assert.equal(inviteChoice(key)?.capabilities?.module_tournaments, false, key);
  });
});

describe('what each new choice opens, by the gates themselves (rulings 3, 4, 9, 11 and 13)', () => {
  const pick = (k: InviteChoiceKey) => inviteChoice(k)!;
  const seat = (c: InviteChoice) => seatOf({
    role: c.role, switchOn: hasCapability(c.role, c.capabilities, 'module_communications'), teamLimited: !!c.level,
    tournamentOnly: false, planRep: true, planLeague: true, planFamilies: true,
    leagueModule: hasCapability(c.role, c.capabilities, 'module_house_league'),
    runsLevel: !!c.level, repModule: hasCapability(c.role, c.capabilities, 'module_rep_teams'),
    runsEveryLevel: c.capabilities?.runs_every_level === true, websiteHolder: looksAfterWebsite(member(c)),
    opensPeople: opensPeople(member(c), CLUB),
  });

  it('Head of rep teams: rep teams at every level, People without files, rep families, fields and schedules', () => {
    const c = pick('head_rep'), m = member(c);
    assert.ok(looksAfterFields(m) && canOpenClubSchedules({ planId: 'club', ...m }));
    assert.ok(opensPeople(m, CLUB) && !opensPeopleFiles(m, CLUB));
    assert.ok(!looksAfterWebsite(m) && !opensSponsorships(m, CLUB) && !canOpenModule(m, CLUB, 'module_accounting'));
    assert.deepEqual(seat(c).levels, { own: [], every: true }, 'ruling 11: writes to every level');
  });

  it('Head of a level: their level, People without files, their level’s families; no fields or website', () => {
    const c = pick('head_level'), m = member(c);
    assert.ok(!looksAfterFields(m) && !looksAfterWebsite(m));
    assert.ok(opensPeople(m, CLUB) && !opensPeopleFiles(m, CLUB));
    assert.deepEqual(seat(c).levels, { own: [] }, 'a level lead');
    assert.deepEqual(c.level, { runs: true });
  });

  it('Fields and permits: fields and schedules only', () => {
    const c = pick('fields'), m = member(c);
    assert.ok(looksAfterFields(m) && canOpenClubSchedules({ planId: 'club', ...m }));
    assert.ok(!opensPeople(m, CLUB) && !seat(c).any && !seat(c).website);
  });

  it('Website and announcements: the site, News and photos with the families’ answers (never recording one), every family, Sponsorships', () => {
    const c = pick('website'), m = member(c);
    assert.ok(looksAfterWebsite(m) && !looksAfterFields(m));
    assert.ok(opensClubPhotos(m, CLUB) && !recordsPhotoAnswers(m, CLUB));
    assert.ok(opensSponsorships(m, CLUB));
    assert.equal(seat(c).website, true, 'the every-family email');
    assert.ok(!opensPeople(m, CLUB));
  });
});

describe('the role guide’s cells say what the gates do (one table with the invite)', () => {
  it('schedules, permits, people, public site, sponsorships and accounting cells follow the gates for each new choice', () => {
    for (const key of NEW_FOUR) {
      const c = inviteChoice(key)!, m = member(c), g = c.guide;
      assert.equal(g.schedules !== '—', canOpenClubSchedules({ planId: 'club', ...m }), `${key} schedules`);
      assert.equal(g.permits !== '—', looksAfterFields(m), `${key} permits`);
      assert.equal(g.people !== '—', opensPeople(m, CLUB), `${key} people`);
      assert.equal(g['public-site'] !== '—', looksAfterWebsite(m), `${key} public site`);
      assert.equal(g.sponsorships !== '—', opensSponsorships(m, CLUB), `${key} sponsorships`);
      assert.equal(g.accounting !== '—', canOpenModule(m, CLUB, 'module_accounting'), `${key} accounting`);
      assert.equal(g['rep-teams'] !== '—', canOpenModule(m, CLUB, 'module_rep_teams'), `${key} rep teams`);
      assert.equal(g.tournaments, '—', `${key}: Tournaments off`);
    }
  });

  it('no column reads as opening the Families book; only the admin’s can be turned on there', () => {
    for (const c of INVITE_CHOICES) assert.notEqual(c.guide.families, '✓', c.key);
    assert.equal(inviteChoice('admin')!.guide.families, GUIDE_ON_REQUEST);
    assert.equal(COACH_GUIDE.families, '—');
  });

  it('the guide reads the shared table, not a matrix of its own', () => {
    const guide = readCode('components/admin/kit/club/RoleGuide.tsx');
    assert.match(guide, /INVITE_CHOICES\.filter\(c => offered\(c\.key\)\)/);
    assert.doesNotMatch(guide, /roleGuideCell/);
  });
});

describe('the Opens lines are true at send time (/legal [5])', () => {
  const ctx = { org: CLUB, noun: 'club', seasonExists: false };

  it('a level choice names the level, and says nothing until one is picked', () => {
    assert.equal(choiceReach('head_level', ctx), null);
    const r = choiceReach('head_level', { ...ctx, levelName: 'Select' })!;
    assert.match(r.opens, /^Rep teams for Select only\. Communications to Select families and coaches\. People: Select’s coaches/);
    assert.match(choiceReach('head_level', { ...ctx, levelName: 'Seniors' })!.opens, /Seniors’ coaches/);
  });

  it('a house league choice before the first season says the season list stays empty; after it, not', () => {
    assert.match(choiceReach('league_admin', ctx)!.opens, /stays empty until you make the club’s first season/);
    assert.match(choiceReach('league_registrar', ctx)!.opens, /stay empty until you make the club’s first season/);
    assert.doesNotMatch(choiceReach('league_admin', { ...ctx, seasonExists: true })!.opens, /empty/);
  });

  it('the website line names the families’ photo answers (ruling 4) and never the web address as opened', () => {
    const r = choiceReach('website', ctx)!;
    assert.match(r.opens, /every family’s answer about photos of their children/);
    assert.match(r.doesntOpen, /web address and on\/off switch/);
  });

  it('the title is filled with the choice’s name, "Head of Select" for a level (ruling 12)', () => {
    assert.equal(choiceTitle('head_level', 'Select'), 'Head of Select');
    assert.equal(choiceTitle('website'), 'Website and announcements');
    assert.equal(choiceTitle('head_level', null), '');
  });

  it('every new choice is offered on Club; only Admin, Staff and (Plus) Volunteer on a tournament plan', () => {
    for (const key of NEW_FOUR) assert.ok(choiceOnPlan(key, CLUB), key);
    const t = INVITE_CHOICES.filter(c => choiceOnPlan(c.key, org('tournament_plus'))).map(c => c.key);
    assert.deepEqual(t, ['admin', 'staff', 'volunteer']);
    // League Plus: house league and the website, no rep teams.
    assert.ok(choiceOnPlan('league_admin', org('league')) && choiceOnPlan('website', org('league')) && !choiceOnPlan('head_rep', org('league')));
  });
});

describe('the invitation email tells a new choice what it opens, never "game day" (3B)', () => {
  it('Head of rep teams and the website volunteer get their places; plain Staff keeps the role’s sentence', () => {
    assert.match(memberOpensSentence('staff', inviteChoice('head_rep')!.capabilities), /^You'd help run the organization: Schedules and Permits & venues, Rep teams at every level, People and Communications\.$/);
    // A head of a level is told their level where it narrows the place (3B /review), as the invite's Opens box says.
    assert.equal(memberOpensSentence('staff', inviteChoice('head_level')!.capabilities, ['Senior']),
      "You'd help run the organization: Rep teams for Senior, People and Communications to Senior families and coaches.");
    assert.doesNotMatch(memberOpensSentence('staff', inviteChoice('website')!.capabilities), /game day/);
    assert.equal(memberOpensSentence('staff', null), "You'd help on game day: schedules, scores and check-in.");
  });
});

describe('the invite route takes a choice, never a hand-built set of switches', () => {
  const route = readCode('app/api/admin/members/invite/route.ts');
  it('maps the choice from the one table and checks it is offered here', () => {
    assert.match(route, /const choice = inviteChoice\(body\.choice !== undefined \? body\.choice : choiceForRole\(body\.role\)\);/);
    assert.match(route, /!offered\.includes\(choice\.key\) \|\| !\(await isAssignableRole\(\{ \.\.\.org, id: org\.id \}, choice\.role\)\)/);
    assert.match(route, /const capabilities = job \? volunteerCapabilitiesFor\(job\) : choice\.capabilities;/);
    assert.doesNotMatch(route, /body\.capabilities|body\.repGroupIds|body\.runsRepGroups/);
  });
  it('a level is one of this club’s, written with the fact and the Run choice, then its one row (fail closed)', () => {
    assert.match(route, /from\('rep_team_groups'\)\.select\('id, name'\)\.eq\('org_id', org\.id\)\.eq\('id', levelId\)/);
    assert.match(route, /const levelCols = level \? \{ limited_to_levels: true, runs_rep_groups: true \} : \{\};/);
    assert.match(route, /code: 'level_for_coach'/);
  });
  it('the audit line says the choice and the level', () => {
    assert.equal(auditChangeSentence('member_invited', { role: 'staff', choice: 'head_level', levelName: 'Senior' }), 'Invited as Staff — Head of a level: Senior');
    assert.equal(auditChangeSentence('member_invited', { role: 'staff', choice: 'head_rep' }), 'Invited as Staff — Head of rep teams');
    assert.equal(auditChangeSentence('member_invited', { role: 'treasurer', choice: 'treasurer' }), `Invited as ${roleLabel('treasurer')}`);
  });
  it('house league roles are offered whenever the plan carries house league, before a first season', () => {
    const roles = readCode('lib/board-roles.ts');
    assert.match(roles, /if \(planCarriesModule\(org, 'module_house_league'\)\) \{\s*roles\.push\(make\('league_admin'/);
  });
});

function between(src: string, from: string, to: string): string {
  const i = src.indexOf(from);
  const j = src.indexOf(to, i + from.length);
  return i < 0 ? '' : src.slice(i, j < 0 ? undefined : j);
}

describe('the resend, the accept page and Home’s card name a head of a level’s level, as the first email does (3B /review)', () => {
  it('each reads the member’s level names for the sentence', () => {
    assert.match(readCode('lib/invite-links.ts'), /const levelNames = \(await memberLevelNames\(\[memberId\]\)\)\.get\(memberId\);[\s\S]*memberOpensSentence\(role, memberRow\?\.capabilities, levelNames\)/);
    assert.match(readCode('app/api/auth/accept-invite/route.ts'), /memberOpensSentence\(member\.role, member\.capabilities as Record<string, boolean> \| null, levelNames\)/);
    assert.match(readCode('lib/invite-reconciliation.ts'), /memberOpensSentence\(invite\.role, capsByMember\.get\(invite\.memberId\), levelsByMember\.get\(invite\.memberId\)\)/);
  });
});
