import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { readEventNames } from '@/lib/club-events-server';
import { getUserPersonName } from '@/lib/user-display';
import { keptNameFor, recordPersonName, shownEmail } from '@/lib/kept-names';
import { CLEAR_DETAILS_WORDS } from '@/lib/registration-words';
import { membersLabel } from '@/lib/member-access';
import {
  auditChangeSentence, AUDIT_LOG_ACTIONS, isFormAuditAction, isTournamentTeamAuditAction, isTeamStructureAuditAction, teamStructureAuditTarget,
  isClubTeamAuditAction, clubTeamAuditTarget, isPeopleAuditAction, isCampAuditAction, campStaffAuditTarget,
} from '@/lib/member-audit';

const PAGE_SIZE = 25;

/** A row whose target id is a level, age group, label or team: never looked up or shown as a person. */
const notAPerson = (action: string): boolean => isTeamStructureAuditAction(action) || isClubTeamAuditAction(action) || isPeopleAuditAction(action) || isCampAuditAction(action);

// ⚠ TODAY'S PAGE ONLY — `actionLabel` / `details` are what the legacy audit page renders. The kit's log
// reads `sentence` (`auditChangeSentence`, one wording per change). These two go with the legacy page
// in the Admin Design Continuity release slice; until then a new audit action needs both.
const ACTION_LABELS: Record<string, string> = {
  member_invited:       'Invited',
  member_removed:       'Removed',
  role_changed:         'Role changed',
  capabilities_changed: 'Capabilities updated',
  member_suspended:     'Suspended',
  member_reinstated:    'Reinstated',
  two_step_reset:           'Two-step sign-in reset',
  two_step_requirement_on:  'Two-step sign-in required',
  two_step_requirement_off: 'Two-step sign-in no longer required',
  pay_link_emailed:  'Pay link emailed',
  pay_link_replaced: 'Pay link replaced',
  pay_link_stopped:  'Pay link stopped',
  team_details_cleared: CLEAR_DETAILS_WORDS.auditLabel,
  club_form_file_opened:     'Family file opened',
  club_form_health_exported: 'Health answers exported',
  people_file_opened:  'Document file opened',
  camp_health_opened:  'Camp health answers opened',
  camp_guardian_phone_opened: 'Camp guardian phone shown',
  camp_staff_added:    'Put on a camp',
  camp_staff_removed:  'Taken off a camp',
  camp_staff_sessions_changed: 'Camp sessions changed',
  camp_signup_approve:   'Camp child accepted',
  camp_signup_decline:   'Camp child declined',
  camp_signup_decline_all: 'Camp sign-up declined',
  camp_photo_recorded:   'Camp photo answer recorded',
  camp_signup_waitlist:  'Camp child waitlisted',
  camp_signup_offer:     'Camp spot offered',
  camp_signup_more_time: 'Camp offer given more time',
  camp_signup_take_back: 'Camp offer taken back',
  camp_signup_take_off:  'Camp child taken off',
  camp_signup_move:      'Camp child moved',
  camp_signup_add:       'Camp sign-up added',
  camp_signup_send_link: 'Camp sign-up link sent',
  camp_session_cancel:   'Camp session cancelled',
  camp_session_put_back: 'Camp session put back',
  camp_payment_received: 'Camp payment received',
  camp_rest_reminder_sent: 'Camp fee reminder sent',
  camp_payment_undone:   'Camp payment undone',
  camp_withdraw_yes:     'Camp request to withdraw: yes',
  camp_refund:           'Camp refund made',
  camp_withdraw_no:      'Camp request to withdraw: no',
  camp_refund_marked:    'Camp refund marked sent',
  people_file_added:   'Document file saved',
  people_file_deleted: 'Document file deleted',
  people_deleted:      'Person deleted',
  people_exported:     'Missing documents exported',
  people_joined:       'People joined',
  people_join_undone:  'Join undone',
  people_not_same:     'Not the same person',
  privacy_policy_link_changed: 'Privacy policy link',
  club_time_open_on:    'Club time setting',
  club_time_open_off:   'Club time setting',
  rep_level_created:      'Level added',
  rep_level_changed:      'Level changed',
  rep_level_deleted:      'Level deleted',
  rep_levels_reordered:   'Levels reordered',
  rep_age_group_created:  'Age group added',
  rep_age_group_changed:  'Age group changed',
  rep_age_group_deleted:  'Age group deleted',
  rep_age_groups_checked: 'Age groups checked',
  rep_label_created:      'Label added',
  rep_label_renamed:      'Label renamed',
  rep_label_deleted:      'Label deleted',
  rep_labels_reordered:   'Labels reordered',
  rep_group_scope_changed: 'Member’s levels changed',
  // Team Structure Stage 2a (ruling z): every club-side team change.
  club_team_added:              'Team added',
  club_team_details_changed:    'Team details changed',
  club_team_archived:           'Team archived',
  club_team_restored:           'Team brought back',
  club_team_season_started:     'Season started',
  club_team_season_changed:     'Season changed',
  club_team_season_closed:      'Season closed',
  club_team_season_reopened:    'Season reopened',
  club_team_coach_invited:      'Coach invited',
  club_team_coach_removed:      'Coach removed',
  club_team_invite_resent:      'Coach invitation sent again',
  club_team_invite_withdrawn:   'Coach invitation cancelled',
  club_team_assistant_approved: 'Assistant coach approved',
  club_team_assistant_declined: 'Assistant coach declined',
  club_team_tryout_added:       'Tryout sign-up added',
  club_team_tryout_changed:     'Tryout sign-up changed',
  club_team_tryout_contact_changed: 'Tryout contact changed',
  club_team_document_added:     'Player document added',
  club_team_document_removed:   'Player document removed',
  club_team_template_added:     'Document template added',
  club_team_template_changed:   'Document template changed',
  club_team_template_removed:   'Document template removed',
  club_team_tournament_linked:   'Tournament entry linked',
  club_team_tournament_unlinked: 'Tournament entry unlinked',
};

function summarizePayload(action: string, payload: Record<string, unknown> | null): string {
  if (!payload) return '';
  switch (action) {
    case 'member_invited':       return `Invited as ${payload.role}`;
    case 'member_removed':       return `Removed (was ${payload.role})`;
    case 'role_changed':         return `${payload.before} → ${payload.after}`;
    case 'capabilities_changed': return 'Capability overrides updated';
    default:                     return '';
  }
}

/**
 * GET /api/admin/members/audit — who changed what about the board. Owner-only.
 *
 * ── Added by Club Tier Stage 1's screens session (2026-09-26), additively — today's screen reads the
 * same fields it always has:
 *   ?scope=members — what the owner's log lists: the MEMBER changes (invited, removed, role changed,
 *                    access changed, suspended, reinstated, Rep Teams groups changed, two-step) and,
 *                    since P8c, a team's pay link emailed, replaced or stopped. The same table also holds
 *                    billing and family events; the log deliberately shows none of those. Filtered HERE,
 *                    so the page count and the "1–25 of 41" are the log's own.
 *   actorName / targetName — the name a person goes by here (the org's display name, else the
 *                    account's name), so the log reads "Dana Whitfield", not an email.
 *   sentence — "Role changed: Staff → Admin", "Access changed: Families turned on" (lib/member-audit.ts).
 *
 * ── Board Ready P8c (owner ruling 2026-11-19, "Owner only, as recommended"): the scoped read also lists a team's
 * pay link emailed, replaced or stopped (`AUDIT_LOG_ACTIONS`). Those rows have no target person; their `targetName`
 * is "{team}, {tournament}", read here at read time from the ids the row holds, inside this organization only.
 * The team's address is never read or returned. Who may read the log does not change (owner only, above).
 */
export const GET = withObservability(async (req: Request) => {
  const { searchParams } = new URL(req.url);
  const orgSlug = searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner') return forbidden();
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const membersOnly = searchParams.get('scope') === 'members';

  let query = supabaseAdmin
    .from('org_audit_log')
    .select('id, actor_id, target_id, action, payload, created_at', { count: 'exact' })
    .eq('org_id', ctx.org.id);
  if (membersOnly) query = query.in('action', [...AUDIT_LOG_ACTIONS]);
  const { data: rows, count, error } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Resolve unique actor/target IDs to emails in parallel.
  // getUserById returns null for deleted auth users — shown as 'Deleted user'.
  const uniqueIds = [
    ...new Set(
      (rows ?? [])
        // A team-structure row's target is a level, age group or label id, and a club team row's a team id (Stage 2a), never a
        // person: not looked up as a user.
        .flatMap(r => [r.actor_id, notAPerson(r.action) ? null : r.target_id])
        .filter((id): id is string => !!id)
    ),
  ];

  const emailMap: Record<string, string> = {};
  const userMap: Record<string, User> = {};
  await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const { data: { user } } = await supabaseAdmin.auth.admin.getUserById(id);
        // A wiped closed account's placeholder address is never shown (Close my account §6.4).
        emailMap[id] = user ? (shownEmail(user.email) ?? 'Closed account') : 'Deleted user';
        if (user) userMap[id] = user;
      } catch {
        emailMap[id] = 'Deleted user';
      }
    })
  );

  // The name each person goes by HERE: the org's display name first (one read for the page), then
  // the account's own name. An email stands in only when neither exists.
  const displayNames: Record<string, string> = {};
  const memberIds = new Set<string>();
  if (membersOnly && uniqueIds.length > 0) {
    const { data: memberRows } = await supabaseAdmin
      .from('organization_members')
      .select('user_id, display_name')
      .eq('organization_id', ctx.org.id)
      .in('user_id', uniqueIds);
    for (const m of memberRows ?? []) {
      memberIds.add(m.user_id as string);
      const given = (m.display_name as string | null)?.trim();
      if (given) displayNames[m.user_id as string] = given;
    }
  }
  const nameOf = (id: string | null): string | null => {
    if (!id) return null;
    if (displayNames[id]) return displayNames[id];
    const user = userMap[id];
    if (!user) return null;
    // Someone no longer in the club: the name the club last knew them by, else their own, never the address (§6.4).
    if (membersOnly && !memberIds.has(id)) {
      return recordPersonName({ isMember: false, clubName: null, keptName: keptNameFor(user.app_metadata, ctx.org.id), accountName: getUserPersonName(user) });
    }
    return getUserPersonName(user) || shownEmail(user.email);
  };

  // P8c: a pay-link row's "To" is the team and its tournament. Names only (never `teams.email` / `coach_email`), and
  // only tournaments of THIS organization — a row's ids were written by our own route, but the read never trusts that.
  const [teamNames, formNames, peopleNames, campNames] = membersOnly
    ? await Promise.all([nameTournamentTeams(ctx.org.id, rows ?? []), nameFormRows(ctx.org.id, rows ?? []), namePeopleRows(ctx.org.id, rows ?? []),
      // A camp's staff lines name the camp (this organization's events only; "Deleted event" once it's gone).
      readEventNames(ctx.org.id, (rows ?? []).filter(r => isCampAuditAction(r.action)).map(r => idOf((r.payload as Record<string, unknown> | null)?.eventId)).filter((id): id is string => !!id))])
    : [null, null, null, null];

  const result = (rows ?? []).map(r => {
    const payload = r.payload as Record<string, unknown> | null;
    // A row with no target person names what it was about: a team (pay links) or a child and season (Stage 4 forms).
    const namedTarget = teamNames && isTournamentTeamAuditAction(r.action) ? teamNames(payload)
      : formNames && isFormAuditAction(r.action) ? formNames(payload)
      : peopleNames && isPeopleAuditAction(r.action) ? peopleNames(r.target_id as string | null)
      : isTeamStructureAuditAction(r.action) ? teamStructureAuditTarget(r.action)
      : isClubTeamAuditAction(r.action) ? clubTeamAuditTarget(payload)
      : campNames && isCampAuditAction(r.action) ? campStaffAuditTarget(r.action, payload, campNames.get(idOf(payload?.eventId) ?? '')?.name ?? null) : null;
    // member_removed stores email in payload because the auth user is deleted by then.
    const targetEmail =
      r.action === 'member_removed' && payload?.email
        ? String(payload.email)
        : r.target_id && !notAPerson(r.action) ? (emailMap[r.target_id] ?? '—') : '—';

    return {
      id: r.id,
      action: r.action,
      actionLabel: ACTION_LABELS[r.action] ?? r.action,
      actorEmail: r.actor_id ? (emailMap[r.actor_id] ?? 'Deleted user') : 'System',
      targetEmail,
      details: summarizePayload(r.action, payload),
      createdAt: r.created_at,
      ...(membersOnly ? {
        actorName: r.actor_id ? nameOf(r.actor_id) : null,
        // A removal row names the person by the club's own name for them, kept at the removal (§6.4), before any address.
        targetName: namedTarget ?? nameOf(r.target_id),
        sentence: auditChangeSentence(r.action, payload, membersLabel(ctx.org)),
      } : {}),
    };
  });

  return NextResponse.json({
    rows: result,
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  });
}, { route: '/api/admin/members/audit' });

/**
 * "{child}, {season}" for a family file opened, "{season}" for a health export (Board Ready Stage 4 Part 3), from two
 * reads for the page, inside this organization only. A registration or season deleted since reads "Deleted registration"
 * / "Deleted season". Never a file's name.
 */
async function nameFormRows(
  orgId: string,
  rows: { action: string; payload: unknown }[],
): Promise<(payload: Record<string, unknown> | null) => string> {
  const payloads = rows.filter(r => isFormAuditAction(r.action)).map(r => (r.payload ?? {}) as Record<string, unknown>);
  const regIds = [...new Set(payloads.map(p => idOf(p.registrationId)).filter((id): id is string => !!id))];
  const regs = new Map<string, { name: string; seasonId: string }>();
  if (regIds.length > 0) {
    const { data, error } = await supabaseAdmin.from('league_registrations')
      .select('id, player_first_name, player_last_name, season_id').in('id', regIds);
    if (error) throw error;
    for (const r of data ?? []) {
      regs.set(r.id as string, { name: `${r.player_first_name ?? ''} ${r.player_last_name ?? ''}`.trim() || 'Unnamed child', seasonId: r.season_id as string });
    }
  }
  // Board Ready Stage 5 Part 3 Session 3B: an event's health export names the event ("Deleted event" once it's gone).
  const eventIds = payloads.map(p => idOf(p.eventId)).filter((id): id is string => !!id);
  const eventName = await readEventNames(orgId, eventIds);
  const childIds = [...new Set(payloads.map(p => idOf(p.campChildId)).filter((id): id is string => !!id))];
  const campChildName = new Map<string, string>();
  if (childIds.length > 0) {
    const { data, error } = await supabaseAdmin.from('club_camp_children').select('id, first_name, last_name').eq('org_id', orgId).in('id', childIds);
    if (error) throw error;
    for (const c of data ?? []) campChildName.set(c.id as string, `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() || 'Unnamed child');
  }
  const signupIds = [...new Set(payloads.filter(p => !idOf(p.campChildId)).map(p => idOf(p.signupId)).filter((id): id is string => !!id))];
  const campSignupNames = new Map<string, string>();
  if (signupIds.length > 0) {
    const { data, error } = await supabaseAdmin.from('club_camp_children').select('signup_id, first_name, last_name')
      .eq('org_id', orgId).in('signup_id', signupIds).order('position');
    if (error) throw error;
    for (const c of data ?? []) {
      const name = `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() || 'Unnamed child';
      const before = campSignupNames.get(c.signup_id as string);
      campSignupNames.set(c.signup_id as string, before ? `${before} and ${name}` : name);
    }
  }
  const seasonIds = [...new Set([...payloads.map(p => idOf(p.seasonId)), ...[...regs.values()].map(r => r.seasonId)].filter((id): id is string => !!id))];
  const seasonName = new Map<string, string>();
  if (seasonIds.length > 0) {
    const { data, error } = await supabaseAdmin.from('league_seasons').select('id, name').eq('org_id', orgId).in('id', seasonIds);
    if (error) throw error;
    for (const s of data ?? []) seasonName.set(s.id as string, (s.name as string | null)?.trim() || 'Untitled season');
  }
  return (payload) => {
    const p = payload ?? {};
    const regId = idOf(p.registrationId);
    if (regId) {
      const r = regs.get(regId);
      // A registration is named only under a season of THIS organization.
      return r && seasonName.has(r.seasonId) ? `${r.name}, ${seasonName.get(r.seasonId)}` : 'Deleted registration';
    }
    const eventId = idOf(p.eventId);
    if (eventId) {
      // A camp family file names its child too, "{child}, {camp}", as a registration's does; one attached once for the
      // whole sign-up names the sign-up's children.
      const child = campChildName.get(idOf(p.campChildId) ?? '') ?? campSignupNames.get(idOf(p.signupId) ?? '');
      const event = eventName.get(eventId)?.name ?? 'Deleted event';
      if (child) return `${child}, ${event}`;
      // A file whose family the camp clean-up has removed, as a registration's reads "Deleted registration".
      return idOf(p.signupId) ? `Deleted sign-up, ${event}` : event;
    }
    return seasonName.get(idOf(p.seasonId) ?? '') ?? 'Deleted season';
  };
}

// Only a real id is looked up (the writer validates them; a malformed one must never fail the whole page's read).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idOf = (v: unknown): string | null => (typeof v === 'string' && UUID.test(v) ? v : null);

/**
 * "{team}, {tournament}" for each tournament-team row on this page (pay links, details cleared), from two reads for the page. A team or tournament
 * deleted since reads "Deleted team" / "Deleted tournament" (as a deleted person reads "Deleted user"); a team whose
 * tournament is not this organization's is never named.
 */
async function nameTournamentTeams(
  orgId: string,
  rows: { action: string; payload: unknown }[],
): Promise<(payload: Record<string, unknown> | null) => string> {
  const payloads = rows.filter(r => isTournamentTeamAuditAction(r.action)).map(r => (r.payload ?? {}) as Record<string, unknown>);
  const tournamentIds = [...new Set(payloads.map(p => idOf(p.tournamentId)).filter((id): id is string => !!id))];
  const teamIds = [...new Set(payloads.map(p => idOf(p.teamId)).filter((id): id is string => !!id))];

  const tournamentName = new Map<string, string>();
  const teamName = new Map<string, string>();
  if (tournamentIds.length > 0) {
    const { data, error } = await supabaseAdmin.from('tournaments').select('id, name').eq('org_id', orgId).in('id', tournamentIds);
    // A failed read must not print "Deleted tournament" into an audit record: the log fails honestly instead.
    if (error) throw error;
    for (const t of data ?? []) tournamentName.set(t.id as string, (t.name as string | null)?.trim() || 'Untitled tournament');
  }
  const ownTournaments = [...tournamentName.keys()];
  const teamTournament = new Map<string, string>();
  if (teamIds.length > 0 && ownTournaments.length > 0) {
    const { data, error } = await supabaseAdmin.from('teams').select('id, name, tournament_id').in('id', teamIds).in('tournament_id', ownTournaments);
    if (error) throw error;
    for (const t of data ?? []) {
      teamName.set(t.id as string, (t.name as string | null)?.trim() || 'Unnamed team');
      teamTournament.set(t.id as string, t.tournament_id as string);
    }
  }

  return (payload) => {
    const p = payload ?? {};
    const tournamentId = idOf(p.tournamentId) ?? '';
    const teamId = idOf(p.teamId) ?? '';
    // The team is named only under ITS OWN tournament (the writer guarantees the pair; the read doesn't assume it).
    const team = teamTournament.get(teamId) === tournamentId ? (teamName.get(teamId) ?? 'Deleted team') : 'Deleted team';
    const tournament = tournamentName.get(tournamentId) ?? 'Deleted tournament';
    return `${team}, ${tournament}`;
  };
}

/**
 * The person a People row was about (Board Ready Stage 3), by the name the club holds them under, from one read for the page,
 * inside this organization only. The row holds the person's id and nothing else; once the person is deleted it reads
 * "Deleted person" (a log cannot name someone the club has erased); a row about no one person names no one. Never an email
 * address or a document's name.
 */
async function namePeopleRows(
  orgId: string,
  rows: { action: string; target_id: string | null }[],
): Promise<(targetId: string | null) => string | null> {
  const ids = [...new Set(rows.filter(r => isPeopleAuditAction(r.action)).map(r => r.target_id).filter((id): id is string => !!id))];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data, error } = await supabaseAdmin.from('club_helpers').select('id, first_name, last_name').eq('org_id', orgId).in('id', ids);
    if (error) throw error;
    for (const h of data ?? []) {
      const whole = `${(h.first_name as string) ?? ''} ${(h.last_name as string) ?? ''}`.trim();
      names.set(h.id as string, whole || 'A person with no name yet');
    }
  }
  // A row with no person at all (the missing-documents export is about the club's list, not one person) names no one.
  return targetId => (targetId ? names.get(targetId) ?? 'Deleted person' : null);
}
