import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { whatTheyCanOpen } from '../../lib/member-access.ts';
import {
  AUDIT_LOG_ACTIONS, auditChangeSentence, describeOverrideChange, isPayLinkAuditAction, isTeamStructureAuditAction, MEMBER_AUDIT_ACTIONS,
  PAY_LINK_AUDIT_ACTIONS, TEAM_STRUCTURE_AUDIT_ACTIONS, teamStructureAuditTarget, CLUB_TEAM_AUDIT_ACTIONS,
  PEOPLE_AUDIT_ACTIONS,
} from '../../lib/member-audit.ts';
import {
  accessSummary, accessShort, overrideChips, consequence, roleGuideCell, roleGuideAreas,
} from '../../components/admin/kit/club/member-summary.ts';
import { boardOrder, memberFirstName, type KitMember } from '../../components/admin/kit/club/members-types.ts';
import type { OrgRole } from '../../lib/types.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE MEMBERS SCREEN'S WORDS (Club Tier Stage 1, specimen 5) and THE AUDIT LOG'S SENTENCES
 * (specimen 11) — every word about access comes from the one access computation, so the screen
 * cannot tell an owner something the gates do not do.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const club = { planId: 'club' as const, subscriptionStatus: 'active' as const, enabledAddons: [] };
const tournamentPlan = { planId: 'tournament' as const, subscriptionStatus: 'active' as const, enabledAddons: [] };
const access = (role: OrgRole, capabilities: Record<string, boolean> | null = null, org: Parameters<typeof whatTheyCanOpen>[1] = club) =>
  whatTheyCanOpen({ role, capabilities }, org);

describe('"What they can open" (J10-024) — read from the role, the plan and any changes', () => {
  it('the drawn rows (specimen 5)', () => {
    assert.equal(accessSummary('owner', access('owner')), 'Everything, including plan & billing');
    assert.equal(accessSummary('admin', access('admin')), 'Every program on the plan');
    assert.equal(accessSummary('treasurer', access('treasurer')), 'Accounting · the team names it allocates to');
    assert.equal(accessSummary('staff', access('staff')), 'Tournaments on game day');
  });

  it('a change from the role\'s default is a chip, never folded into the sentence', () => {
    const sam = access('admin', { module_families: true, module_accounting: false });
    assert.equal(accessSummary('admin', sam), 'Every program on the plan', 'the sentence is the ROLE; the chips are the changes');
    assert.deepEqual(overrideChips(sam).map(c => c.text), ['– Accounting', '+ Families']);
  });

  it('an override that restates the default is not a change', () => {
    assert.deepEqual(overrideChips(access('admin', { module_accounting: true })), []);
  });

  it('on a Tournament plan an admin still opens "every program on the plan"', () => {
    assert.equal(accessSummary('admin', access('admin', null, tournamentPlan)), 'Every program on the plan');
  });

  it('the phone line says the same thing in fewer words', () => {
    assert.equal(accessShort('owner', access('owner')), 'everything');
    assert.equal(accessShort('treasurer', access('treasurer')), 'Accounting');
    assert.equal(accessShort('staff', access('staff')), 'game day');
  });
});

describe('Manage — the consequence sentence (J10-023)', () => {
  it('says what closing a program takes away, in the drawn words', () => {
    assert.equal(
      consequence('module_accounting', true, false, 'Sam', 'club'),
      'Sam will no longer see the club’s ledgers, budget or allocations.',
    );
  });

  it('opening Families names the personal information it opens', () => {
    assert.match(consequence('module_families', false, true, 'Sam', 'club') ?? '', /contact details, consent and balances/);
  });

  it('a change that alters nothing they can open says nothing', () => {
    assert.equal(consequence('module_accounting', true, true, 'Sam', 'club'), null);
  });
});

describe('the Role Guide (J10-004 / A13) — from the role defaults', () => {
  it('matches the drawn matrix', () => {
    assert.equal(roleGuideCell('admin', 'rep-teams'), '✓');
    assert.equal(roleGuideCell('treasurer', 'rep-teams'), 'team names only', 'Ask 1: no Rep Teams door for a treasurer');
    assert.equal(roleGuideCell('treasurer', 'accounting'), '✓');
    assert.equal(roleGuideCell('staff', 'league-tournaments'), 'game day');
    assert.equal(roleGuideCell('official', 'league-tournaments'), 'scores & gate');
    assert.equal(roleGuideCell('admin', 'families'), 'if you turn it on');
    assert.equal(roleGuideCell('treasurer', 'members'), 'view');
    assert.equal(roleGuideCell('admin', 'members'), '✓');
    assert.equal(roleGuideCell('coach', 'rep-teams'), 'their team, in the portal');
  });

  it('plan & billing, settings and the audit log are the owner\'s, and only the owner\'s', () => {
    for (const role of ['admin', 'treasurer', 'staff', 'official', 'league_admin', 'league_registrar', 'coach'] as const) {
      assert.equal(roleGuideCell(role, 'owner-only'), '—', `${role} must not read as holding an owner-only power`);
    }
    assert.equal(roleGuideCell('owner', 'owner-only'), '✓');
  });

  it('never tells an owner Families is on by default for anyone (Families plan §5.3)', () => {
    for (const role of ['admin', 'treasurer', 'staff', 'official', 'league_admin', 'league_registrar', 'coach'] as const) {
      assert.notEqual(roleGuideCell(role, 'families'), '✓', `${role} would read as opening Families by default`);
    }
  });

  it('sorts one role for the phone list: opens (with any limit), can be turned on, and closed', () => {
    const rows = [
      { key: 'league-tournaments' as const }, { key: 'events' as const }, { key: 'accounting' as const },
      { key: 'settings' as const },
    ];
    const volunteer = roleGuideAreas('official', rows);
    assert.deepEqual(volunteer.opens, [{ key: 'league-tournaments', words: 'scores & gate' }]);
    assert.deepEqual(volunteer.onRequest.map(r => r.key), ['events']);
    assert.deepEqual(volunteer.closed.map(r => r.key), ['accounting', 'settings']);
    assert.deepEqual(roleGuideAreas('admin', rows).opens.map(r => r.words), ['', '', ''], 'full access carries no words');
  });
});

describe('the board order — defined (the old list had none, ADC slice 0)', () => {
  const m = (id: string, role: OrgRole, status: KitMember['status'], displayName: string | null): KitMember => ({
    id, userId: id, email: `${id}@example.com`, displayName, title: null, role, status, capabilities: null,
    invitedAt: '2026-09-01T00:00:00Z', acceptedAt: null, lastSignIn: null, assignedTournamentIds: [], repGroupIds: [],
    section: 'board', access: [],
  });

  it('owner, then the roles that run the club, then helpers; an unanswered invitation last', () => {
    const rows = [
      m('j', 'admin', 'invited', 'Jordan Lee'),
      m('l', 'staff', 'active', 'Luis Ortega'),
      m('p', 'treasurer', 'active', 'Priya Nair'),
      m('d', 'owner', 'active', 'Dana Whitfield'),
      m('s', 'admin', 'active', 'Sam Okafor'),
    ];
    assert.deepEqual([...rows].sort(boardOrder).map(r => r.id), ['d', 's', 'p', 'l', 'j'], 'specimen 5\'s order');
    assert.deepEqual([...rows].reverse().sort(boardOrder).map(r => r.id), ['d', 's', 'p', 'l', 'j'], 'stable whatever the read order');
  });

  it('a sentence about someone uses their first name, or "They"', () => {
    assert.equal(memberFirstName({ displayName: 'Sam Okafor' }), 'Sam');
    assert.equal(memberFirstName({ displayName: null }), 'They');
  });
});

describe('the audit log reads as sentences (specimen 11)', () => {
  it('the drawn rows', () => {
    assert.equal(auditChangeSentence('member_invited', { role: 'admin' }), 'Invited as Admin');
    assert.equal(auditChangeSentence('role_changed', { before: 'staff', after: 'admin' }), 'Role changed: Staff → Admin');
    assert.equal(
      auditChangeSentence('capabilities_changed', { before: null, after: { module_families: true } }),
      'Access changed: Families turned on',
    );
    assert.equal(auditChangeSentence('member_suspended', {}), 'Suspended');
    assert.equal(auditChangeSentence('member_reinstated', {}), 'Reinstated');
    assert.equal(auditChangeSentence('member_removed', { email: 'r.gill@example.com', role: 'staff' }), 'Removed');
  });

  it('a removed override says it went back to the role\'s default; tournament verbs are one phrase', () => {
    assert.deepEqual(
      describeOverrideChange({ module_accounting: false, submit_scores: true }, { update_schedule: false }),
      ['Accounting back to the role’s default', 'tournament controls changed'],
    );
  });

  it('a change to managing members is named, never lumped in with tournament controls (/review 2026-09-26)', () => {
    assert.deepEqual(describeOverrideChange(null, { manage_members: true }), ['Managing members turned on']);
  });

  it('a volunteer reads in Helping with’s words — the invite’s job and a job change (Stage 6, 2026-10-08)', () => {
    assert.equal(
      auditChangeSentence('member_invited', { role: 'official', purpose: 'gate' }),
      'Invited as Volunteer — Helping with: The gate',
    );
    // Both → The gate: the job is the override that takes scoring away.
    assert.equal(
      auditChangeSentence('capabilities_changed', { before: null, after: { submit_scores: false }, role: 'official' }),
      'Helping with: Both → The gate',
    );
    assert.equal(
      auditChangeSentence('capabilities_changed', { before: { check_in_teams: false }, after: null, role: 'official' }),
      'Helping with: Scoring → Both',
    );
  });

  it('only a volunteer’s two job keys read as Helping with — anything else keeps the program sentence', () => {
    // A staff member's scoring switch is a tournament control, as Manage shows it.
    assert.equal(
      auditChangeSentence('capabilities_changed', { before: null, after: { submit_scores: false }, role: 'staff' }),
      'Access changed: Tournament controls changed',
    );
    // A volunteer given a program as well as a job change: the program is named, never hidden.
    assert.equal(
      auditChangeSentence('capabilities_changed', {
        before: null, after: { submit_scores: false, module_families: true }, role: 'official',
      }),
      'Access changed: Families turned on, tournament controls changed',
    );
    // A row from before `role` was written (none reached a log, but the shape is honoured).
    assert.equal(
      auditChangeSentence('capabilities_changed', { before: null, after: { submit_scores: false } }),
      'Access changed: Tournament controls changed',
    );
    // An invite whose purpose is not a job (any role but a volunteer) says the role alone.
    assert.equal(auditChangeSentence('member_invited', { role: 'staff', purpose: 'nonsense' }), 'Invited as Staff');
  });

  it('the board\'s log is member changes only — no billing events', () => {
    assert.ok(!MEMBER_AUDIT_ACTIONS.some(a => a.startsWith('plan_') || a.includes('cancel') || a.includes('billing')));
  });

  // Board Ready P8c (owner 2026-11-19): the owner's log also lists a team's pay link emailed, replaced or stopped.
  it('the owner\'s log lists the member changes, the three pay-link actions, the two form actions, the privacy link and the GST/HST registration, nothing else', () => {
    // Board Ready Stage 4 Part 3 (rulings 6 and 13): a family's file opened, and the export that carries health answers.
    // Board Ready 4.P (owner 2026-11-21, "Show it on the log"): the club's privacy-policy link added, changed or removed.
    // Board Ready Stage 5 Part 4 walk §603 call 2 (owner 2026-11-30): a GST/HST registration change, from either door.
    // Team Structure Stage 1 walk §623 call 4 (owner 2026-12-04, "add now"): the club's levels, age groups and labels.
    // Scheduling simplicity pass Session A (/review 2026-12-07): the club's switch for booking club time it hasn't given.
    // Online payments Stage 3 Session B2 (P2, ruled 2026-12-12): a tournament team's personal details cleared.
    assert.deepEqual([...AUDIT_LOG_ACTIONS], [...MEMBER_AUDIT_ACTIONS, 'pay_link_emailed', 'pay_link_replaced', 'pay_link_stopped', 'club_form_file_opened', 'club_form_health_exported', 'privacy_policy_link_changed', 'gst_hst_registration_changed', 'club_time_open_on', 'club_time_open_off', ...TEAM_STRUCTURE_AUDIT_ACTIONS, ...CLUB_TEAM_AUDIT_ACTIONS, ...PEOPLE_AUDIT_ACTIONS, 'team_details_cleared',
      // Board Ready Stage 7 Session 5 (C12c, C24): a camp's health openings, guardian phone taps and staff changes.
      'camp_health_opened', 'camp_guardian_phone_opened', 'camp_staff_added', 'camp_staff_removed']);
    assert.equal(auditChangeSentence('club_time_open_off', {}), 'Stopped coaches and house league from booking club time not given to them');
    assert.equal(auditChangeSentence('rep_level_created', { name: 'Rep' }), 'Added level Rep');
    assert.equal(auditChangeSentence('rep_level_changed', { before: { name: 'Rep' }, after: { name: 'Premier' } }), 'Renamed level Rep → Premier');
    assert.equal(auditChangeSentence('rep_level_changed', { before: { name: 'Rep', displayOrder: 1 }, after: { name: 'Rep', displayOrder: 3 } }), 'Moved level Rep in the order');
    assert.equal(auditChangeSentence('rep_age_group_created', { name: 'U9', youngestAge: 8, oldestAge: 9 }), 'Added age group U9 (ages 8–9)');
    assert.equal(
      auditChangeSentence('rep_age_group_changed', { before: { name: 'U11', youngestAge: 10, oldestAge: 11 }, after: { name: 'U11', youngestAge: 10, oldestAge: 12 } }),
      'Age group U11: ages 10–11 → ages 10–12',
    );
    assert.equal(auditChangeSentence('rep_age_groups_checked', { ageGroups: [{}, {}, {}] }), 'Checked the club’s age groups (3)');
    assert.equal(auditChangeSentence('rep_label_renamed', { from: 'Purple', to: 'Violet' }), 'Renamed label Purple → Violet');
    assert.equal(auditChangeSentence('rep_labels_reordered', { order: ['White', 'Purple'] }), 'Labels reordered: White, Purple');
    assert.ok(TEAM_STRUCTURE_AUDIT_ACTIONS.every(a => isTeamStructureAuditAction(a) && teamStructureAuditTarget(a) !== ''));
    assert.equal(teamStructureAuditTarget('rep_age_group_deleted'), 'Age groups');
    assert.ok(!isTeamStructureAuditAction('member_invited'));
    assert.equal(auditChangeSentence('gst_hst_registration_changed', { change: 'registered' }), 'Registered for GST/HST');
    assert.equal(auditChangeSentence('gst_hst_registration_changed', { change: 'unregistered' }), 'No longer registered for GST/HST');
    assert.deepEqual([...PAY_LINK_AUDIT_ACTIONS], ['pay_link_emailed', 'pay_link_replaced', 'pay_link_stopped']);
    assert.ok(!AUDIT_LOG_ACTIONS.some(a => a.startsWith('plan_') || a.includes('cancel') || a.includes('billing') || a.startsWith('family_')));
    assert.ok(isPayLinkAuditAction('pay_link_stopped'));
    assert.ok(!isPayLinkAuditAction('member_invited'));
  });

  it('says each pay-link action in the log\'s words, and a link that never worked says so', () => {
    const t = 'aaaaaaaa-0000-0000-0000-000000000000';
    assert.equal(auditChangeSentence('pay_link_emailed', { tournamentId: t, teamId: t, linkWorks: true }), 'Emailed the pay link');
    assert.equal(auditChangeSentence('pay_link_emailed', { tournamentId: t, teamId: t, linkWorks: false }),
      'Emailed the pay link (stopped at the same moment, so it doesn’t work)');
    assert.equal(auditChangeSentence('pay_link_replaced', { tournamentId: t, teamId: t, linkWorks: true }), 'Sent a new pay link (the old one stopped)');
    assert.equal(auditChangeSentence('pay_link_replaced', { tournamentId: t, teamId: t, linkWorks: false }),
      'Sent a new pay link (stopped at the same moment, so it doesn’t work)');
    assert.equal(auditChangeSentence('pay_link_stopped', { tournamentId: t, teamId: t, asked: 'stop' }), 'Stopped the pay link');
    assert.equal(auditChangeSentence('pay_link_stopped', { tournamentId: t, teamId: t, asked: 'send' }), 'Stopped the pay link (the new one didn’t go out)');
    // A row missing its flag reads as the plain action, never as a failure it can't prove.
    assert.equal(auditChangeSentence('pay_link_emailed', null), 'Emailed the pay link');
    assert.equal(auditChangeSentence('pay_link_stopped', {}), 'Stopped the pay link');
    // Never an address: no sentence carries an @.
    for (const a of ['pay_link_emailed', 'pay_link_replaced', 'pay_link_stopped']) {
      assert.ok(!auditChangeSentence(a, { email: 'coach@example.com', sentTo: 'coach@example.com' }).includes('@'));
    }
  });
});
